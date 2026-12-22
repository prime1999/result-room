import { Suspense } from "react";
import type { Metadata } from "next";
import { ResultView } from "@/components/payment/result-view";

export const metadata: Metadata = { title: "Payment status | Result Room" };

export default function PaymentResultPage() {
  // useSearchParams needs a Suspense boundary
  return (
    <Suspense fallback={null}>
      <ResultView />
    </Suspense>
  );
}
