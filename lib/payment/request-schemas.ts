import { AppError } from "@/lib/errors";
import { PRICING, isPaymentOption, type PaymentOptionId } from "@/lib/payment/config";

function invalid(fields: Record<string, string>): never {
  throw new AppError("validation_error", 400, "The request is not valid.", { fields });
}

function objectWith(raw: unknown, allowed: string[]): Record<string, unknown> {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    invalid({ body: "Send a JSON object." });
  }
  const obj = raw as Record<string, unknown>;
  const extra = Object.keys(obj).filter((k) => !allowed.includes(k));
  if (extra.length) invalid(Object.fromEntries(extra.map((k) => [k, "Unknown field."])));
  return obj;
}

/** POST /api/payment/initiate   { "option": "other", "amount": 9000 } */
export function parseInitiate(raw: unknown): { option: PaymentOptionId; amount: number } {
  const body = objectWith(raw, ["option", "amount"]);
  if (!isPaymentOption(body.option)) invalid({ option: "Choose full, initial or other." });
  if (typeof body.amount !== "number" || !Number.isFinite(body.amount)) {
    invalid({ amount: "Amount must be a number." });
  }
  // shape only. The rules that depend on what the person already paid (balance,
  // minimum, "initial" only once) are applied in the service, which can look that up.
  if (!Number.isInteger(body.amount) || body.amount <= 0 || body.amount > PRICING.total) {
    invalid({ amount: `Amount must be a whole number up to ${PRICING.total}.` });
  }
  return { option: body.option, amount: body.amount };
}

/** POST /api/payment/verify   { "reference": "rr-..." } */
export function parseVerify(raw: unknown): { reference: string } {
  const body = objectWith(raw, ["reference"]);
  if (typeof body.reference !== "string" || !/^rr[-_][A-Za-z0-9_-]{8,64}$/.test(body.reference)) {
    invalid({ reference: "That payment reference isn't valid." });
  }
  return { reference: body.reference };
}
