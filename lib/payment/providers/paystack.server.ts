import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { AppError } from "@/lib/errors";
import type {
  InitializeInput,
  PaymentProvider,
  VerifyResult,
} from "@/lib/payment/provider.server";

/**
 * Paystack adapter. Written against Paystack's documentation (checked 17 Dec 2026):
 *   initialize  POST https://api.paystack.co/transaction/initialize
 *   verify      GET  https://api.paystack.co/transaction/verify/:reference
 *   webhooks    signed with HMAC SHA512 over the RAW body
 * Amounts go to Paystack in KOBO (the app works in whole naira).
 *
 * Env (server only, never NEXT_PUBLIC_):
 *   PAYSTACK_SECRET_KEY      sk_test_... or sk_live_...        (required)
 *   PAYSTACK_WEBHOOK_SECRET  whsec_... webhook signing secret  (optional, see parseWebhook)
 */

const API = "https://api.paystack.co";
const TIMEOUT_MS = 12_000;

function secretKey(): string {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key || !key.startsWith("sk_")) {
    console.error("[paystack] PAYSTACK_SECRET_KEY is missing or is not a secret key (it should start with sk_).");
    throw new AppError(
      "payment_provider_not_configured",
      501,
      "Payments aren't switched on yet. Please check back soon.",
    );
  }
  return key;
}

async function call(path: string, init: RequestInit): Promise<{ status: number; json: any }> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${secretKey()}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (e) {
    if (e instanceof AppError) throw e;
    console.error("[paystack] request failed:", (e as Error)?.message);
    throw new AppError("payment_provider_unreachable", 502, "We couldn't reach the payment provider. Please try again.");
  }
  let json: any = null;
  try {
    json = await res.json();
  } catch {
    /* non-JSON body: handled by the caller through the status code */
  }
  return { status: res.status, json };
}

/** metadata can come back as an object, a JSON string, or an empty string */
function readMetadata(raw: unknown): { userId?: string; option?: string; system?: string } {
  let m: unknown = raw;
  if (typeof m === "string") {
    try {
      m = m ? JSON.parse(m) : {};
    } catch {
      m = {};
    }
  }
  if (!m || typeof m !== "object") return {};
  const o = m as Record<string, unknown>;
  return {
    userId: typeof o.userId === "string" ? o.userId : undefined,
    option: typeof o.option === "string" ? o.option : undefined,
    ...(typeof o.system === "string" ? { system: o.system } : {}),
  };
}

/** Paystack transaction status -> ours. Only "success" ever means money arrived. */
function mapStatus(s: unknown): VerifyResult["status"] {
  switch (s) {
    case "success":
      return "success";
    case "failed":
    case "abandoned": // the customer left without paying
      return "failed";
    case "reversed": // refunded or charged back
      return "reversed";
    default:
      // ongoing, pending, processing, queued, or anything new: keep waiting, never guess "success"
      return "pending";
  }
}

function safeEqualHex(a: string, b: string) {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length > 0 && x.length === y.length && timingSafeEqual(x, y);
}

const hmac512 = (key: string, data: string) => createHmac("sha512", key).update(data).digest("hex");

export const paystackAdapter: PaymentProvider = {
  name: "paystack",

  async initialize(input: InitializeInput) {
    const { status, json } = await call("/transaction/initialize", {
      method: "POST",
      body: JSON.stringify({
        email: input.email,
        amount: String(input.amount * 100), // kobo, sent as a string as the docs show
        currency: input.currency,
        reference: input.reference,
        callback_url: input.callbackUrl,
        metadata: JSON.stringify(input.metadata),
      }),
    });
    const url = json?.data?.authorization_url;
    if (status < 200 || status >= 300 || json?.status !== true || typeof url !== "string") {
      console.error(`[paystack] initialize failed (${status}):`, json?.message);
      throw new AppError("payment_provider_error", 502, "We couldn't start your payment. Please try again.");
    }
    if (!url.startsWith("https://")) {
      console.error("[paystack] refusing a non-https checkout url");
      throw new AppError("payment_provider_error", 502, "We couldn't start your payment. Please try again.");
    }
    return { checkoutUrl: url };
  },

  async verify(reference: string): Promise<VerifyResult> {
    const { status, json } = await call(`/transaction/verify/${encodeURIComponent(reference)}`, { method: "GET" });
    if (status === 404) {
      // the customer never reached the checkout: nothing to settle yet
      return { status: "pending", amount: 0, currency: "", paidAt: null, metadata: {} };
    }
    if (status < 200 || status >= 300 || json?.status !== true || !json?.data) {
      console.error(`[paystack] verify failed (${status}):`, json?.message);
      throw new AppError("payment_provider_error", 502, "We couldn't confirm your payment yet. Please try again.");
    }
    const d = json.data;
    const kobo = typeof d.amount === "number" ? d.amount : Number(d.amount);
    return {
      status: mapStatus(d.status),
      amount: Number.isFinite(kobo) ? kobo / 100 : 0,
      currency: typeof d.currency === "string" ? d.currency : "",
      paidAt: typeof d.paid_at === "string" ? d.paid_at : null,
      metadata: readMetadata(d.metadata),
    };
  },

  /**
   * Paystack documents two signing schemes; this accepts a request that passes EITHER:
   *  - newer: header `Paystack-Signature: t=<unix>,v1=<keyId>:<sig>[,...]`, where sig is the
   *    HMAC SHA512 of `<t>.<raw body>` keyed with the webhook signing secret (whsec_...).
   *    Needs PAYSTACK_WEBHOOK_SECRET. Rejected if `t` is more than 5 minutes old.
   *  - legacy: header `x-paystack-signature` = HMAC SHA512 of the raw body keyed with the secret key.
   * Only a valid signature is ever accepted. The reference we return is then re-verified
   * with Paystack, so even a valid webhook can't mark anything paid by itself.
   */
  parseWebhook(rawBody: string, headers: Headers) {
    let ok = false;

    const legacy = headers.get("x-paystack-signature");
    if (legacy) {
      try {
        ok = safeEqualHex(hmac512(secretKey(), rawBody), legacy.trim());
      } catch (e) {
        if (e instanceof AppError) throw e;
      }
    }

    const modern = headers.get("paystack-signature");
    const whsec = process.env.PAYSTACK_WEBHOOK_SECRET;
    if (!ok && modern && whsec) {
      const parts = modern.split(",").map((p) => p.trim());
      const t = parts.find((p) => p.startsWith("t="))?.slice(2);
      const sigs = parts
        .filter((p) => p.startsWith("v1="))
        .map((p) => p.slice(3).split(":").pop() ?? "");
      const age = Math.abs(Date.now() / 1000 - Number(t));
      if (t && Number.isFinite(age) && age <= 300) {
        const expected = hmac512(whsec, `${t}.${rawBody}`);
        ok = sigs.some((s) => safeEqualHex(expected, s));
      }
    }

    if (!ok) throw new AppError("invalid_signature", 401, "Invalid signature.");

    let event: any;
    try {
      event = JSON.parse(rawBody);
    } catch {
      return null;
    }
    // charge.success: a payment completed. Refund events can also change a payment's
    // state, so we look at those references too; verify() decides what really happened.
    const type = String(event?.event ?? "");
    const interesting =
      type === "charge.success" || type.startsWith("refund.") || type === "charge.dispute.create";
    const reference = event?.data?.reference ?? event?.data?.transaction_reference;
    if (!interesting || typeof reference !== "string") return null;
    return { reference };
  },
};
