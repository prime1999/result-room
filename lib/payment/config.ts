/**
 * Payment configuration and rules. Pure data and functions, shared by the
 * browser (to validate before review) and the API routes (the real check:
 * the server never trusts an amount sent by the client without re-checking it).
 *
 * Amounts are whole units of the currency (naira): no decimals.
 */

export const CURRENCY = { code: "NGN", symbol: "₦", locale: "en-NG" } as const;

export const PRICING = {
  /** Full programme fee. */
  total: 15_500,
  /** Smallest amount accepted for a payment (also the "initial payment"). */
  minimum: 7_500,
} as const;

export const PAYMENT_OPTION_IDS = ["full", "initial", "other"] as const;
export type PaymentOptionId = (typeof PAYMENT_OPTION_IDS)[number];

export const PAYMENT_OPTIONS: {
  id: PaymentOptionId;
  title: string;
  hint: string;
  /** null = the person chooses */
  amount: number | null;
}[] = [
  { id: "full", title: "Make full payment", hint: "Pay everything in one go", amount: PRICING.total },
  { id: "initial", title: "Initial payment", hint: "Start now, settle the rest later", amount: PRICING.minimum },
  { id: "other", title: "Other amount", hint: `At least ${formatMoney(PRICING.minimum)}`, amount: null },
];

export function isPaymentOption(v: unknown): v is PaymentOptionId {
  return typeof v === "string" && (PAYMENT_OPTION_IDS as readonly string[]).includes(v);
}

export function formatNumber(n: number) {
  return new Intl.NumberFormat(CURRENCY.locale, { maximumFractionDigits: 0 }).format(n);
}

export function formatMoney(n: number) {
  return `${CURRENCY.symbol}${formatNumber(n)}`;
}

export function optionLabel(id: PaymentOptionId) {
  return PAYMENT_OPTIONS.find((o) => o.id === id)?.title ?? id;
}

/** Naira <-> kobo. The database stores kobo (amount_kobo); the app talks in whole naira. */
export const toKobo = (naira: number) => naira * 100;
export const fromKobo = (kobo: number) => kobo / 100;

/**
 * What a person may pay, given what they have already paid (whole naira).
 *  - first payment: at least the minimum, at most the full fee
 *  - later payments: at most the balance; the floor drops to the balance when it is
 *    smaller than the minimum, so the last small instalment is always payable
 */
export function paymentRules(paid = 0) {
  const balance = Math.max(0, PRICING.total - paid);
  const min = paid > 0 ? Math.min(PRICING.minimum, balance) : PRICING.minimum;
  return { balance, min, max: balance };
}

/** The amount a fixed option stands for (undefined for "other"). */
export function fixedAmount(id: PaymentOptionId, paid = 0): number | undefined {
  if (id === "full") return paymentRules(paid).balance;
  if (id === "initial") return PRICING.minimum;
  return undefined;
}

/** Returns a human message when the choice is not allowed, or null when it is. */
export function validatePayment(option: PaymentOptionId, amount: number, paid = 0): string | null {
  const { balance, min } = paymentRules(paid);
  if (balance <= 0) return "Your programme fee is already fully paid.";
  if (!Number.isInteger(amount) || amount <= 0) return "Enter an amount.";
  if (option === "initial" && paid > 0) return "You've already made your initial payment.";
  const fixed = fixedAmount(option, paid);
  if (fixed !== undefined) {
    return amount === fixed ? null : "That amount doesn't match the option you chose.";
  }
  if (amount < min) return `The minimum payment is ${formatMoney(min)}.`;
  if (amount > balance) return `The most you can pay is ${formatMoney(balance)}.`;
  return null;
}
