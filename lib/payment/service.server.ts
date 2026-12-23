import "server-only";
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/errors";
import {
  CURRENCY,
  PRICING,
  fromKobo,
  toKobo,
  validatePayment,
  type PaymentOptionId,
} from "@/lib/payment/config";
import { getProvider, type PaymentProvider } from "@/lib/payment/provider.server";
import { createPaymentRepo, type PaymentRepo } from "@/lib/payment/repository.server";
import {
  sumSuccessfulKobo,
  summarize,
  type ParticipantRow,
  type PaymentRow,
  type PaymentSummary,
} from "@/lib/payment/standing";
import { FORWARDED_HEADER, forwardTarget, forwardWebhook, peekReference, type Forwarder } from "@/lib/payment/webhook-forward.server";
import { getProfileSnapshot } from "@/lib/onboarding/repository.server";
import { grantResultRoomDriveAccess } from "@/lib/google-drive";

/**
 * Payment business rules. The user id always comes from the session (or, for a
 * webhook, from OUR database row for the reference), never from a request body.
 *
 * Money rules in one place:
 *  - every checkout starts as a PENDING row BEFORE the provider is called, so a
 *    webhook can never arrive for a reference we don't know;
 *  - a payment only becomes SUCCESSFUL after the provider itself confirms it, with
 *    the same amount, currency and owner we recorded;
 *  - settling is idempotent: the redirect, the webhook and a page refresh can all
 *    run it, in any order, any number of times, with the same end state.
 */

const MAX_OPEN_CHECKOUTS = 3;
const OPEN_CHECKOUT_WINDOW_MS = 15 * 60 * 1000;
const SEAT_RETRIES = 5;

type Deps = { repo?: PaymentRepo; provider?: PaymentProvider };

/** Marks every checkout this app creates. Result Room 2.0 / the dashboard never set it. */
export const PAYMENT_SYSTEM = "rr3";

/**
 * First successful enrolment unlocks the shared resources. Drive sharing is
 * retryable: the participant flag is written only after Google confirms success.
 * A Drive outage must never turn a confirmed payment into a failed payment.
 */
async function ensureParticipantBenefits(
  db: SupabaseClient,
  repo: PaymentRepo,
  userId: string,
) {
  const participant = await repo.getParticipant(userId);
  if (!participant || participant.drive_access_granted) return;

  const folderId = process.env.RESULT_ROOM_DRIVE_FOLDER_ID;
  if (!folderId) {
    console.error("[payment] RESULT_ROOM_DRIVE_FOLDER_ID is not configured; Drive access remains pending.");
    return;
  }

  const { data, error } = await db.auth.admin.getUserById(userId);
  const email = data?.user?.email;
  if (error || !email) {
    console.error("[payment] could not read participant email for Drive sharing:", error?.message);
    return;
  }

  try {
    await grantResultRoomDriveAccess(folderId, email);
    await repo.markDriveAccessGranted(participant.id);
  } catch (error) {
    console.error("[payment] Google Drive sharing failed; it will be retried:", (error as Error)?.message);
  }
}

/* ---------- read: where does this person stand? ---------- */

/** How many unsettled payments one page visit may ask the provider about, and how far back. */
const RECONCILE_MAX = 3;
const RECONCILE_LOOKBACK_MS = 48 * 60 * 60 * 1000;

/**
 * Where does this person stand? Before answering, it quietly settles payments that may have
 * been paid while the person was away (closed the tab, lost signal, the webhook was late):
 * every recent PENDING payment, and every recent FAILED one (the provider can say "abandoned"
 * while the person is still inside checkout), is re-checked with the provider.
 * `confirmedReference` is set when this call just turned one of them into SUCCESSFUL, so the
 * page can send the person to the success screen. It is null on every later visit.
 * A provider outage never breaks this call: that payment simply stays as it was.
 */
export async function getPaymentStatus(args: { db: SupabaseClient; userId: string } & Deps) {
  const repo = args.repo ?? createPaymentRepo(args.db);
  let [rows, participant] = await Promise.all([
    repo.listForUser(args.userId),
    repo.getParticipant(args.userId),
  ]);
  // Repair: money received but not enrolled yet, or fully paid but no seat yet
  // (e.g. the last step failed after the payment was confirmed).
  if (!participant || participant.seat_number == null) {
    const paidRow = rows.find((r) => r.payment_status === "SUCCESSFUL");
    if (paidRow) {
      try {
        await ensureEnrolled(repo, paidRow);
      } catch (e) {
        console.warn("[payment] enrolment repair failed:", (e as Error)?.message);
      }
    }
  }
  await ensureParticipantBenefits(args.db, repo, args.userId);
  participant = await repo.getParticipant(args.userId);

  const now = Date.now();
  const candidates = rows
    .filter(
      (r) =>
        (r.payment_status === "PENDING" ||
          // a checkout that never opened was closed by us: nothing to find at the provider
          (r.payment_status === "FAILED" && !r.metadata?.initializeError)) &&
        now - Date.parse(r.created_at) < RECONCILE_LOOKBACK_MS,
    )
    .slice(0, RECONCILE_MAX); // rows arrive newest first

  let confirmedReference: string | null = null;
  if (candidates.length > 0) {
    let provider: PaymentProvider | null = null;
    try {
      provider = args.provider ?? getProvider();
    } catch {
      provider = null; // payments not configured: nothing to reconcile
    }
    if (provider) {
      for (const r of candidates) {
        try {
          const v = await settlePayment({
            db: args.db,
            repo,
            provider,
            reference: r.provider_reference,
            userId: args.userId,
          });
          if (v.status === "success" && !confirmedReference) confirmedReference = r.provider_reference;
        } catch (e) {
          console.warn(`[payment] reconcile skipped ${r.provider_reference}:`, (e as Error)?.message);
        }
      }
      [rows, participant] = await Promise.all([
        repo.listForUser(args.userId),
        repo.getParticipant(args.userId),
      ]);
      await ensureParticipantBenefits(args.db, repo, args.userId);
      participant = await repo.getParticipant(args.userId);
    }
  }

  return { ...summarize(rows, participant), confirmedReference };
}

/* ---------- start a checkout ---------- */

export async function initiatePayment(
  args: {
    db: SupabaseClient;
    userId: string;
    option: PaymentOptionId;
    amount: number;
    origin: string;
  } & Deps,
) {
  const { db, userId, option, amount, origin } = args;
  const repo = args.repo ?? createPaymentRepo(db);

  // payment comes after onboarding
  const profile = await getProfileSnapshot(db, userId);
  if (profile.onboarding_status !== "completed") {
    throw new AppError("onboarding_incomplete", 403, "Finish setting up your profile before paying.");
  }

  const rows = await repo.listForUser(userId);
  const paid = fromKobo(sumSuccessfulKobo(rows));
  if (paid >= PRICING.total) {
    throw new AppError("already_paid", 409, "Your programme fee is already fully paid.");
  }

  const problem = validatePayment(option, amount, paid);
  if (problem) throw new AppError("invalid_amount", 422, problem);

  // stop someone opening many checkouts at once (they could end up paying twice)
  const now = Date.now();
  const open = rows.filter(
    (r) => r.payment_status === "PENDING" && now - Date.parse(r.created_at) < OPEN_CHECKOUT_WINDOW_MS,
  );
  if (open.length >= MAX_OPEN_CHECKOUTS) {
    throw new AppError(
      "too_many_open_checkouts",
      429,
      "You have a few payments still open. Finish or wait for them, then try again.",
      { retryAfter: 60 },
    );
  }

  const provider = args.provider ?? getProvider();

  const { data, error } = await db.auth.admin.getUserById(userId);
  const email = data?.user?.email;
  if (error || !email) {
    console.error("[payment] could not read the user's email:", error?.message);
    throw new AppError("account_error", 500, "We couldn't read your account. Please try again.");
  }

  // Paystack allows only letters, digits and - . = in a reference (no underscore)
  const reference = `rr-${randomUUID().replace(/-/g, "")}`;
  await repo.insertPending({
    userId,
    reference,
    amountKobo: toKobo(amount),
    metadata: { option, provider: provider.name, currency: CURRENCY.code, paidBefore: paid },
  });

  try {
    const { checkoutUrl } = await provider.initialize({
      reference,
      amount,
      currency: CURRENCY.code,
      email,
      callbackUrl: `${origin}/payment/result`,
      metadata: { userId, option, system: PAYMENT_SYSTEM },
    });
    return { reference, checkoutUrl };
  } catch (e) {
    // the checkout never opened: close our row so it doesn't look like an open payment
    const row = await repo.findByReference(reference);
    await repo.transition(reference, ["PENDING"], "FAILED", {
      metadata: { ...(row?.metadata ?? {}), initializeError: String((e as Error)?.message ?? e) },
    });
    if (e instanceof AppError) throw e;
    console.error("[payment] provider.initialize failed:", e);
    throw new AppError("payment_provider_error", 502, "We couldn't reach the payment provider. Please try again.");
  }
}

/* ---------- settle: the one function everything funnels into ---------- */

export type SettledView = {
  reference: string;
  /** "review" = the provider's result didn't match our record; a person must look. */
  status: "success" | "failed" | "pending" | "reversed" | "review";
  amount: number;
  currency: string;
  paidAt: string | null;
  option: string | null;
  summary: PaymentSummary;
};

const VIEW_STATUS = {
  SUCCESSFUL: "success",
  FAILED: "failed",
  PENDING: "pending",
  REVERSED: "reversed",
} as const;

/**
 * Brings one payment up to date with the provider. `userId` is set when a signed-in
 * person asks (they may only settle their own); the webhook leaves it out.
 */
export async function settlePayment(
  args: {
    db: SupabaseClient;
    reference: string;
    userId?: string;
    /** webhook only: also ask the provider about an already-SUCCESSFUL payment, to catch reversals */
    recheck?: boolean;
  } & Deps,
): Promise<SettledView> {
  const repo = args.repo ?? createPaymentRepo(args.db);
  let row = await repo.findByReference(args.reference);
  // same answer for "doesn't exist" and "not yours": no probing other people's references
  if (!row || (args.userId && row.user_id !== args.userId)) {
    throw new AppError("payment_not_found", 404, "We couldn't find that payment.");
  }

  let review = false;
  // SUCCESSFUL and REVERSED are settled; everything else is asked about again
  if (row.payment_status === "PENDING" || row.payment_status === "FAILED") {
    const provider = args.provider ?? getProvider();
    const result = await provider.verify(row.provider_reference);

    if (result.status === "success") {
      const matches =
        toKobo(result.amount) === Number(row.amount_kobo) &&
        result.currency === CURRENCY.code &&
        (result.metadata.userId === undefined || result.metadata.userId === row.user_id) &&
        // a payment made by another Result Room system must never settle one of ours
        (result.metadata.system === undefined || result.metadata.system === PAYMENT_SYSTEM);
      if (!matches) {
        // money moved but not what we recorded: don't guess, flag it for a person
        console.error(
          `[payment] MISMATCH for ${row.provider_reference}: recorded ${row.amount_kobo} kobo ${CURRENCY.code}, provider says ${result.amount} ${result.currency}`,
        );
        await repo.mergeMetadata(row.provider_reference, {
          review: true,
          reviewReason: "provider_result_mismatch",
          providerAmount: result.amount,
          providerCurrency: result.currency,
        });
        review = true;
      } else {
        const done = await repo.transition(row.provider_reference, ["PENDING", "FAILED"], "SUCCESSFUL", {
          verifiedAt: result.paidAt ?? new Date().toISOString(),
        });
        if (done) {
          const all = await repo.listForUser(row.user_id);
          if (fromKobo(sumSuccessfulKobo(all)) > PRICING.total) {
            await repo.mergeMetadata(row.provider_reference, { overpaid: true });
          }
        }
      }
    } else if (result.status === "failed") {
      await repo.transition(row.provider_reference, ["PENDING"], "FAILED");
    }
    // "pending": nothing to change yet
    // a webhook may have settled it while we waited: always re-read
    row = (await repo.findByReference(row.provider_reference)) ?? row;
  } else if (row.payment_status === "SUCCESSFUL" && args.recheck) {
    // already paid: ask again only when a webhook arrives (that is how reversals show up),
    // not on every page refresh
    const provider = args.provider ?? getProvider();
    const result = await provider.verify(row.provider_reference).catch(() => null);
    if (result?.status === "reversed") {
      await repo.transition(row.provider_reference, ["SUCCESSFUL"], "REVERSED", {
        metadata: { ...row.metadata, reversedAt: new Date().toISOString() },
      });
      row = (await repo.findByReference(row.provider_reference)) ?? row;
    }
  }

  if (row.payment_status === "SUCCESSFUL") {
    await ensureEnrolled(repo, row);
    await ensureParticipantBenefits(args.db, repo, row.user_id);
  }

  return buildView(repo, row, review || row.metadata?.review === true);
}

async function buildView(repo: PaymentRepo, row: PaymentRow, review: boolean): Promise<SettledView> {
  const [rows, participant] = await Promise.all([
    repo.listForUser(row.user_id),
    repo.getParticipant(row.user_id),
  ]);
  return {
    reference: row.provider_reference,
    status: review && row.payment_status !== "SUCCESSFUL" ? "review" : VIEW_STATUS[row.payment_status],
    amount: fromKobo(Number(row.amount_kobo)),
    currency: CURRENCY.code,
    paidAt: row.verified_at,
    option: typeof row.metadata?.option === "string" ? (row.metadata.option as string) : null,
    summary: summarize(rows, participant),
  };
}

/* ---------- enrol, then seat ---------- */

/**
 * Two separate steps, on purpose:
 *   1. ENROL: once successful payments reach the minimum, the `participants` row is created
 *      WITHOUT a seat. That is what unlocks the Drive folder and the WhatsApp group.
 *   2. SEAT: the seat number is handed out only when the WHOLE fee is paid (`ensureSeat`).
 * Safe to call repeatedly: if the person is already enrolled it does nothing, and if a crash
 * left a SUCCESSFUL payment without a participant, the next call repairs it.
 */
export async function ensureEnrolled(repo: PaymentRepo, payment: PaymentRow) {
  let participant = await repo.getParticipant(payment.user_id);

  if (!participant) {
    const rows = await repo.listForUser(payment.user_id);
    if (fromKobo(sumSuccessfulKobo(rows)) < PRICING.minimum) return null;
    const res = await repo.insertParticipant({ userId: payment.user_id, paymentId: payment.id, seat: null });
    // a parallel request may have enrolled them first (unique violation): read theirs
    participant = "row" in res ? res.row : await repo.getParticipant(payment.user_id);
    if (!participant) {
      console.error(`[payment] could not enrol ${payment.user_id}`);
      throw new AppError("enrolment_pending", 503, "Your payment is confirmed. We're finishing your enrolment, please check again shortly.");
    }
  }

  return ensureSeat(repo, participant);
}

/**
 * Gives the participant the next free seat number, but ONLY when successful payments cover
 * the whole fee. Nobody who still owes a balance ever gets a seat. A seat, once given, is
 * never taken away or changed here (a later reversal is flagged for a person to look at).
 */
export async function ensureSeat(repo: PaymentRepo, participant: ParticipantRow): Promise<ParticipantRow> {
  if (participant.seat_number != null) return participant;

  const rows = await repo.listForUser(participant.user_id);
  if (fromKobo(sumSuccessfulKobo(rows)) < PRICING.total) return participant;

  for (let attempt = 0; attempt < SEAT_RETRIES; attempt++) {
    const res = await repo.claimSeat(participant.id, (await repo.maxSeat()) + 1);
    if ("row" in res) return res.row;
    if ("already" in res) return (await repo.getParticipant(participant.user_id)) ?? participant;
    // conflict: someone else took that number first. Take the next one.
  }
  // fully paid but no seat yet: the payment stays SUCCESSFUL and the next verify / webhook /
  // status check tries again
  console.error(`[payment] could not allocate a seat for ${participant.user_id} after ${SEAT_RETRIES} tries`);
  throw new AppError("enrolment_pending", 503, "Your payment is confirmed. We're finishing your seat, please check again shortly.");
}

/* ---------- webhook ---------- */

/**
 * One Paystack account feeds several apps through ONE webhook URL, so this decides who owns
 * each event:
 *   1. signature checked first (a bad one is a 401 and nothing is forwarded);
 *   2. a reference that exists in OUR payments table -> settled here (re-verified with Paystack);
 *   3. a reference that looks like ours (`rr-`) but is unknown -> acknowledged, nothing touched;
 *   4. anything else (Result Room 2.0, the dashboard, transfers, ...) -> passed on untouched to
 *      RESULT_ROOM_2_WEBHOOK_URL if set, never read or written here.
 * Failures that Paystack should retry (our 5xx, a failed forward) are thrown; unknown or
 * irrelevant events are acknowledged with 200.
 */
export async function handleWebhook(
  args: {
    db: SupabaseClient;
    rawBody: string;
    headers: Headers;
    forward?: Forwarder;
    /** the host this request came to, used to refuse a forward URL that loops back */
    requestHost?: string | null;
  } & Deps,
) {
  const provider = args.provider ?? getProvider();
  const repo = args.repo ?? createPaymentRepo(args.db);
  const event = provider.parseWebhook(args.rawBody, args.headers); // throws 401 on a bad signature

  const reference = event?.reference ?? peekReference(args.rawBody);

  if (event && reference) {
    try {
      // our own payment? the webhook only tells us WHICH reference to look at; settle re-verifies
      if (await repo.findByReference(reference)) {
        await settlePayment({ ...args, repo, provider, reference, recheck: true });
        return { handled: true as const, owner: "result-room-3" as const };
      }
    } catch (e) {
      if (!(e instanceof AppError && e.status === 404)) throw e; // 5xx: let the provider retry later
    }
  }

  if (reference?.startsWith("rr-")) {
    console.warn(`[payment] webhook for unknown rr- reference ${reference}`);
    return { handled: false as const, owner: null }; // ours by name only: acknowledge, touch nothing
  }

  // not ours: hand it on (once; a request that was already forwarded to us is never re-forwarded)
  if (args.headers.get(FORWARDED_HEADER)) return { handled: false as const, owner: null };
  const target = forwardTarget(args.requestHost);
  if (!target) return { handled: false as const, owner: null };
  await (args.forward ?? forwardWebhook)(target, args.rawBody, args.headers);
  return { handled: false as const, owner: "forwarded" as const };
}
