import type { Metadata } from "next";
import { PaymentGate } from "@/components/payment/payment-gate";

export const metadata: Metadata = { title: "Payment | Result Room" };

export default function PaymentPage() {
  return <PaymentGate />;
}
