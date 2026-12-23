"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { AuthHeading, authButtonClasses } from "@/components/auth/ui";
import { formatMoney } from "@/lib/payment/config";
import { usePaymentStatus } from "@/Queries/reactQueries/payment.queries";
import { PaymentFlow } from "./payment-flow";

/**
 * Decides what the payment page shows from the person's standing:
 *   loading          -> spinner
 *   error            -> the normal options, with a small "retry" note
 *   fee fully paid   -> "You're all set" (no payment options)
 *   some paid        -> balance banner + options for the balance
 *   nothing paid     -> the normal options
 * The server enforces the same rules, so this only chooses what to show.
 */
export function PaymentGate() {
  const q = usePaymentStatus();
  const router = useRouter();
  const confirmed = q.data?.confirmedReference ?? null;

  // The server found a payment that was paid while the person was away (closed tab, bad signal):
  // take them to the normal success screen for it.
  useEffect(() => {
    if (confirmed) router.replace(`/payment/result?reference=${encodeURIComponent(confirmed)}`);
  }, [confirmed, router]);

  if (q.isPending || confirmed) {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        <Loader2 className="h-7 w-7 animate-spin text-auth-pr" />
        <p className="text-sm text-auth-mu">
          {confirmed ? "We found your payment. Taking you to it..." : "Checking your payments..."}
        </p>
      </div>
    );
  }

  // If the status check fails, keep the normal page instead of replacing it with an error.
  // The server still enforces every rule when the person pays, so this is safe.
  if (q.isError) {
    return (
      <>
        <p className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-amber-500/10 px-3 py-2 text-[12px] text-auth-tx">
          <span>We couldn't load your earlier payments.</span>
          <button type="button" onClick={() => q.refetch()} className="shrink-0 font-semibold text-auth-pr underline">
            Retry
          </button>
        </p>
        <PaymentFlow paid={0} />
      </>
    );
  }

  const s = q.data;

  if (s.balance <= 0) {
    return (
      <div className="text-center">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-emerald-500 text-white">
          <Check className="h-7 w-7" />
        </div>
        <AuthHeading
          title="You're all set"
          subtitle={
            s.participant?.seatNumber != null
              ? `Your programme fee is fully paid. Your seat number is ${s.participant.seatNumber}.`
              : "Your programme fee is fully paid. We're finishing your enrolment."
          }
        />
        <Link href="/goal-planning" className={authButtonClasses.primary}>
          Continue to goal planning
        </Link>
        {process.env.NEXT_PUBLIC_RESULT_ROOM_WHATSAPP_URL && (
          <a
            href={process.env.NEXT_PUBLIC_RESULT_ROOM_WHATSAPP_URL}
            target="_blank"
            rel="noreferrer"
            className={authButtonClasses.ghost + " mt-2"}
          >
            Join the WhatsApp group
          </a>
        )}
      </div>
    );
  }

  return (
    <>
      {s.paid > 0 && (
        <div className="mb-4 rounded-2xl border border-auth-bd/10 bg-auth-sf/70 p-3 text-[13px] backdrop-blur dark:border-white/10 dark:bg-white/[0.06]">
          <div className="flex justify-between">
            <span className="text-auth-mu">Paid so far</span>
            <span className="font-semibold text-auth-tx">{formatMoney(s.paid)}</span>
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-auth-mu">Balance</span>
            <span className="font-semibold text-auth-tx">{formatMoney(s.balance)}</span>
          </div>
        </div>
      )}
      {s.hasOpenCheckout && s.paid === 0 && (
        <p className="mb-4 rounded-xl bg-amber-500/10 px-3 py-2 text-center text-[12px] text-auth-tx">
          You have a payment in progress. If you already paid, wait a minute and refresh. We'll find it, so there is no need to pay again.
        </p>
      )}
      <PaymentFlow paid={s.paid} />
    </>
  );
}
