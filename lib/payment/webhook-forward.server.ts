import "server-only";
import { AppError } from "@/lib/errors";

/**
 * Shared-Paystack-account support.
 *
 * Paystack's dashboard has ONE webhook URL per mode (test / live) and sends it every event of
 * the account, whichever app created the payment. If that URL points at this app (Result Room
 * 3.0), events that belong to Result Room 2.0 (or the Uprix dashboard) arrive here.
 *
 * Rule: this app only ever acts on references that exist in ITS OWN `payments` table.
 * Everything else is handed, untouched, to RESULT_ROOM_2_WEBHOOK_URL (when set) and never read
 * or written here. The forwarded request carries the exact raw body and the original Paystack
 * signature headers, so the receiver verifies it with the same secret exactly as if Paystack
 * had called it. Ownership is decided by OUR DATABASE, never by the reference prefix or by
 * metadata alone.
 *
 * Env (server only):
 *   RESULT_ROOM_2_WEBHOOK_URL  full https URL of Result Room 2.0's webhook endpoint (optional)
 */

export const FORWARDED_HEADER = "x-rr-forwarded-by";
const FORWARD_TIMEOUT_MS = 8_000;
const SELF = "result-room-3";

/** Reads the reference out of an event we've already verified the signature of. */
export function peekReference(rawBody: string): string | null {
  try {
    const e = JSON.parse(rawBody);
    const r = e?.data?.reference ?? e?.data?.transaction_reference;
    return typeof r === "string" && r ? r : null;
  } catch {
    return null;
  }
}

export function forwardTarget(requestHost?: string | null): string | null {
  const raw = process.env.RESULT_ROOM_2_WEBHOOK_URL?.trim();
  if (!raw) return null;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    console.error("[webhook] RESULT_ROOM_2_WEBHOOK_URL is not a valid URL: not forwarding.");
    return null;
  }
  const local = u.hostname === "localhost" || u.hostname === "127.0.0.1";
  if (u.protocol !== "https:" && !(local && process.env.NODE_ENV !== "production")) {
    console.error("[webhook] RESULT_ROOM_2_WEBHOOK_URL must be https: not forwarding.");
    return null;
  }
  if (requestHost && u.host === requestHost && u.pathname.replace(/\/$/, "") === "/api/payment/webhook") {
    console.error("[webhook] RESULT_ROOM_2_WEBHOOK_URL points back at this endpoint: not forwarding.");
    return null;
  }
  return u.toString();
}

export type Forwarder = (url: string, rawBody: string, headers: Headers) => Promise<void>;

/** POSTs the original event to Result Room 2.0. Throws a 502 unless it answers 2xx. */
export const forwardWebhook: Forwarder = async (url, rawBody, headers) => {
  const out: Record<string, string> = {
    "content-type": headers.get("content-type") ?? "application/json",
    [FORWARDED_HEADER]: SELF,
  };
  for (const h of ["x-paystack-signature", "paystack-signature"]) {
    const v = headers.get(h);
    if (v) out[h] = v;
  }
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: out,
      body: rawBody,
      signal: AbortSignal.timeout(FORWARD_TIMEOUT_MS),
      cache: "no-store",
      redirect: "error", // never follow a redirect with a signed body
    });
  } catch (e) {
    console.error("[webhook] forward to Result Room 2.0 failed:", (e as Error)?.message);
    throw new AppError("webhook_forward_failed", 502, "Could not pass the event on.");
  }
  if (!res.ok) {
    console.error(`[webhook] Result Room 2.0 answered ${res.status}`);
    throw new AppError("webhook_forward_failed", 502, "Could not pass the event on.");
  }
};
