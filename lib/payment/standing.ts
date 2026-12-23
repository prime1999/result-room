/**
 * Pure rules that turn database rows into the states the app shows.
 * No database, no framework: the same code runs in the API routes and in tests.
 *
 * Three layers of state, kept separate on purpose:
 *   1. payment status  (one row in `payments`):      PENDING | SUCCESSFUL | FAILED | REVERSED
 *   2. standing        (the person, from all rows):  not_started | processing | partially_paid | paid_in_full | needs_attention
 *   3. enrolment       (row in `participants`):      none | ACTIVE | PAUSED | COMPLETED | REMOVED
 */
import { PRICING, fromKobo } from "@/lib/payment/config";

export type PaymentRowStatus = "PENDING" | "SUCCESSFUL" | "FAILED" | "REVERSED";
export type ParticipantStatus = "ACTIVE" | "PAUSED" | "COMPLETED" | "REMOVED";

export interface PaymentRow {
  id: string;
  user_id: string;
  provider_reference: string;
  amount_kobo: number;
  payment_status: PaymentRowStatus;
  verified_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface ParticipantRow {
  id: string;
  user_id: string;
  enrollment_payment_id: string;
  /** null until the whole fee is paid: only fully paid people get a seat */
  seat_number: number | null;
  participant_status: ParticipantStatus;
  joined_at: string;
  drive_access_granted: boolean;
}

export type Standing =
  | "not_started" // nothing paid, nothing in progress
  | "processing" // a checkout is open and not settled yet
  | "partially_paid" // paid something, balance left
  | "paid_in_full" // paid the whole fee
  | "needs_attention"; // something a person must look at (see flags)

export type Flag =
  | "overpaid" // more money received than the fee: refund the difference by hand
  | "enrolled_below_minimum" // enrolled, but successful payments are now under the minimum (e.g. a reversal)
  | "payment_under_review"; // a provider result did not match our record

/** A checkout that is still PENDING after this long is treated as abandoned. */
export const PENDING_WINDOW_MS = 24 * 60 * 60 * 1000;

export interface PaymentSummary {
  fee: number;
  /** whole naira from SUCCESSFUL payments */
  paid: number;
  balance: number;
  standing: Standing;
  flags: Flag[];
  hasOpenCheckout: boolean;
  enrolled: boolean;
  participant: { seatNumber: number | null; status: ParticipantStatus; joinedAt: string; driveAccessGranted: boolean } | null;
}

export function sumSuccessfulKobo(rows: PaymentRow[]) {
  return rows.reduce((t, r) => (r.payment_status === "SUCCESSFUL" ? t + Number(r.amount_kobo) : t), 0);
}

export function summarize(
  rows: PaymentRow[],
  participant: ParticipantRow | null,
  now = Date.now(),
): PaymentSummary {
  const paid = fromKobo(sumSuccessfulKobo(rows));
  const balance = Math.max(0, PRICING.total - paid);
  const hasOpenCheckout = rows.some(
    (r) => r.payment_status === "PENDING" && now - Date.parse(r.created_at) < PENDING_WINDOW_MS,
  );

  const flags: Flag[] = [];
  if (paid > PRICING.total) flags.push("overpaid");
  if (participant && paid < PRICING.minimum) flags.push("enrolled_below_minimum");
  if (rows.some((r) => r.metadata?.review === true)) flags.push("payment_under_review");

  let standing: Standing;
  if (flags.includes("enrolled_below_minimum") || flags.includes("overpaid")) standing = "needs_attention";
  else if (paid >= PRICING.total) standing = "paid_in_full";
  else if (paid > 0) standing = "partially_paid";
  else if (hasOpenCheckout) standing = "processing";
  else standing = "not_started";

  return {
    fee: PRICING.total,
    paid,
    balance,
    standing,
    flags,
    hasOpenCheckout,
    enrolled: !!participant,
    participant: participant
      ? {
          seatNumber: participant.seat_number,
          status: participant.participant_status,
          joinedAt: participant.joined_at,
          driveAccessGranted: participant.drive_access_granted,
        }
      : null,
  };
}
