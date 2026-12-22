/** Browser wrappers for the payment API routes (app/api/payment/*). */
import { post } from "@/Queries/api/onboarding.api";
import type { PaymentOptionId } from "@/lib/payment/config";
import type { PaymentSummary } from "@/lib/payment/standing";

export interface InitiateResult {
  reference: string;
  checkoutUrl: string;
}

export interface VerifyResultDto {
  reference: string;
  status: "success" | "failed" | "pending" | "reversed" | "review";
  amount: number;
  currency: string;
  paidAt: string | null;
  option: string | null;
  summary: PaymentSummary;
}

export type PaymentStatusDto = PaymentSummary & {
  /** set when this very call found a payment that had been paid while the person was away */
  confirmedReference: string | null;
};

export const initiatePayment = (option: PaymentOptionId, amount: number) =>
  post<InitiateResult>("/api/payment/initiate", { option, amount });

export const verifyPayment = (reference: string) =>
  post<VerifyResultDto>("/api/payment/verify", { reference });

export const getPaymentStatus = () => post<PaymentStatusDto>("/api/payment/status", {});
