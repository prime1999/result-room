"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { getPaymentStatus, initiatePayment, verifyPayment } from "@/Queries/api/payment.api";
import type { PaymentOptionId } from "@/lib/payment/config";

export function useInitiatePayment() {
  return useMutation({
    mutationFn: (v: { option: PaymentOptionId; amount: number }) =>
      initiatePayment(v.option, v.amount),
  });
}

/** Polls while the provider still says "pending" (max ~1 minute). */
export function useVerifyPayment(reference: string | null) {
  return useQuery({
    queryKey: ["payment", "verify", reference],
    queryFn: () => verifyPayment(reference as string),
    enabled: !!reference,
    retry: false,
    refetchInterval: (q) => (q.state.data?.status === "pending" && q.state.dataUpdateCount < 15 ? 4000 : false),
  });
}

/** How much has this person paid, and are they enrolled? Always fresh when the page opens. */
export function usePaymentStatus() {
  return useQuery({
    queryKey: ["payment", "status"],
    queryFn: getPaymentStatus,
    staleTime: 0,
    retry: false,
  });
}
