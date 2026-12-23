import "server-only";
import { AppError } from "@/lib/errors";
import { paystackAdapter } from "@/lib/payment/providers/paystack.server";

/**
 * The seam between Result Room and a payment provider (Paystack, Flutterwave,
 * Stripe...). Nothing in the app talks to a provider directly: it goes through
 * this interface, so wiring one in means writing ONE adapter and returning it
 * from `getProvider()`.
 *
 * Set PAYMENT_PROVIDER=paystack (plus the Paystack keys, see .env.example) to switch on
 * the Paystack adapter. With nothing set, the API answers 501 "payment_provider_not_configured".
 * It never pretends a payment worked.
 */

export interface InitializeInput {
  reference: string;
  /** whole naira */
  amount: number;
  currency: string;
  email: string;
  callbackUrl: string;
  /** Echoed back by verify(). The user id is stored here so a reference can only be confirmed by its owner. */
  metadata: { userId: string; option: string; system: string };
}

export interface VerifyResult {
  status: "success" | "failed" | "pending" | "reversed";
  /** whole naira actually paid */
  amount: number;
  currency: string;
  paidAt: string | null;
  metadata: { userId?: string; option?: string; system?: string };
}

export interface PaymentProvider {
  readonly name: string;
  initialize(input: InitializeInput): Promise<{ checkoutUrl: string }>;
  /** Asks the provider how this reference ended. Always the source of truth: we never trust a webhook body or a redirect. */
  verify(reference: string): Promise<VerifyResult>;
  /**
   * Checks a webhook call really came from the provider (signature over the RAW body)
   * and returns the reference it is about. Throws AppError("invalid_signature", 401)
   * when the signature is wrong; returns null for events we don't care about.
   * The route then calls verify() for that reference, so the webhook body itself is
   * never used to decide whether money arrived.
   */
  parseWebhook(rawBody: string, headers: Headers): { reference: string } | null;
}

export function getProvider(): PaymentProvider {
  if (process.env.PAYMENT_PROVIDER === "paystack") return paystackAdapter;
  throw new AppError(
    "payment_provider_not_configured",
    501,
    "Payments aren't switched on yet. Please check back soon.",
  );
}
