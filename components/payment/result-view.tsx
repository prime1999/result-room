"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import gsap from "gsap";
import { AlertTriangle, Check, Clock, Loader2, RotateCcw, X } from "lucide-react";
import { AuthHeading, authButtonClasses } from "@/components/auth/ui";
import { flashIsland } from "@/components/auth/dynamic-island";
import { formatMoney, optionLabel, isPaymentOption } from "@/lib/payment/config";
import { WORKSPACE_HREF } from "@/lib/countdown/config";
import { useVerifyPayment } from "@/Queries/reactQueries/payment.queries";
import { ApiRequestError } from "@/Queries/api/onboarding.api";
import { AmountDisplay } from "./amount-display";
import { cn } from "@/lib/utils";

/** Where the provider sends people back to: asks the server how the payment ended. */
export function ResultView() {
  const params = useSearchParams();
  const router = useRouter();
  // Providers add their own query keys; ours is the one we put in callbackUrl or the provider echoes back.
  const reference = params.get("reference") ?? params.get("trxref");
  const q = useVerifyPayment(reference);
  const root = useRef<HTMLDivElement>(null);

  const status = q.data?.status;
  useEffect(() => {
    flashIsland(status === "success" ? "Payment successful" : status === "failed" ? "Payment failed" : "Payment status");
    const el = root.current;
    if (!el || !status || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-badge]", { scale: 0.4, opacity: 0, duration: 0.7, ease: "elastic.out(1, 0.5)" });
      gsap.from("[data-res-in]", { y: 16, opacity: 0, duration: 0.5, stagger: 0.07, ease: "power3.out", delay: 0.1 });
    }, el);
    return () => ctx.revert();
  }, [status]);

  // Once the full programme fee is confirmed, send the participant to the
  // goal-planning route. The short delay leaves the WhatsApp invite visible.
  useEffect(() => {
    if (status !== "success" || !q.data || q.data.summary.balance > 0) return;
    const timer = window.setTimeout(() => router.replace("/goal-planning"), 4000);
    return () => window.clearTimeout(timer);
  }, [status, q.data, router]);

  if (!reference) {
    return (
      <Message
        title="No payment found"
        text="This page opens after checkout. Start a payment to continue."
        action={{ href: "/payment", label: "Choose how to pay" }}
      />
    );
  }

  if (q.isPending) {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        <Loader2 className="h-7 w-7 animate-spin text-auth-pr" />
        <p className="text-sm text-auth-mu">Confirming your payment...</p>
      </div>
    );
  }

  if (q.isError) {
    const e = q.error as ApiRequestError;
    return (
      <Message
        title="We couldn't confirm your payment"
        text={e.message}
        action={{ href: "/payment", label: "Back to payment" }}
        retry={() => q.refetch()}
      />
    );
  }

  const d = q.data;
  const tones = {
    success: { label: "Successful", cls: "bg-emerald-500 text-white", Icon: Check },
    failed: { label: "Not completed", cls: "bg-auth-er text-white", Icon: X },
    pending: { label: "Processing", cls: "bg-amber-500 text-white", Icon: Clock },
    reversed: { label: "Reversed", cls: "bg-auth-er text-white", Icon: RotateCcw },
    review: { label: "Under review", cls: "bg-amber-500 text-white", Icon: AlertTriangle },
  } as const;
  const tone = tones[d.status];
  const titles = {
    success: "Payment received",
    failed: "Payment didn't go through",
    pending: "Almost there",
    reversed: "Payment reversed",
    review: "We're checking your payment",
  } as const;
  const subtitles = {
    success: "Thank you. Your payment has been confirmed.",
    failed: "You haven't been charged for this attempt.",
    pending: "Your bank is still confirming. This page updates by itself.",
    reversed: "This payment was returned to you. Contact support if you didn't expect this.",
    review: "The amount we received needs a quick check by our team. Your money is safe. We'll contact you.",
  } as const;
  const sm = d.summary;

  return (
    <div ref={root} className="text-center">
      <div data-res-in>
        <AuthHeading
          title={titles[d.status]}
          subtitle={subtitles[d.status]}
        />
      </div>
      <div data-res-in className="text-[48px]">
        <AmountDisplay amount={d.amount} />
      </div>
      <div data-badge className={cn("mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold", tone.cls)}>
        <tone.Icon className="h-3.5 w-3.5" />
        {tone.label}
      </div>

      <div data-res-in className="mt-6 rounded-2xl border border-auth-bd/10 bg-auth-sf/70 p-1.5 text-left dark:border-white/10 dark:bg-white/[0.06]">
        {[
          ["Payment type", d.option && isPaymentOption(d.option) ? optionLabel(d.option) : "Payment"],
          ["Amount", formatMoney(d.amount)],
          ["Date", d.paidAt ? new Date(d.paidAt).toLocaleString() : "Waiting"],
          ...(d.status === "success"
            ? [
                ["Total paid", formatMoney(sm.paid)],
                ["Balance left", sm.balance > 0 ? formatMoney(sm.balance) : "Fully paid"],
                ...(sm.participant?.seatNumber != null ? [["Your seat", `#${sm.participant.seatNumber}`]] : []),
              ]
            : []),
          ["Reference", d.reference.slice(0, 14) + "..."],
        ].map(([k, v], i) => (
          <div key={k} className={cn("flex items-center justify-between gap-4 px-3 py-3 text-[13px]", i > 0 && "border-t border-auth-bd/10 dark:border-white/10")}>
            <span className="text-auth-mu">{k}</span>
            <span className="font-medium text-auth-tx">{v}</span>
          </div>
        ))}
      </div>

      <div data-res-in className="mt-6 flex flex-col gap-2.5">
        {d.status === "pending" && (
          <button type="button" onClick={() => q.refetch()} disabled={q.isFetching} className={authButtonClasses.primary}>
            {q.isFetching ? "Checking..." : "Check again"}
          </button>
        )}
        {d.status === "failed" || d.status === "reversed" ? (
          <Link href="/payment" className={authButtonClasses.primary}>Try again</Link>
        ) : d.status === "pending" ? null : d.summary.balance <= 0 ? (
          <Link href="/goal-planning" className={authButtonClasses.primary}>Continue to goal planning</Link>
        ) : (
          <Link href={WORKSPACE_HREF} className={authButtonClasses.primary}>Open workspace</Link>
        )}
        {d.status === "success" && sm.balance > 0 ? (
          <Link href="/payment" className={authButtonClasses.ghost}>Pay the balance</Link>
        ) : d.status !== "success" ? (
          <Link href="/payment" className={authButtonClasses.ghost}>Back to payment</Link>
        ) : null}
      </div>

      {d.status === "success" && sm.participant && (
        <div className="mt-4 rounded-2xl border border-auth-bd/10 bg-auth-sf/60 p-4 text-left dark:border-white/10 dark:bg-white/[0.06]">
          <p className="text-sm font-semibold text-auth-tx">Your Result Room resources</p>
          <p className="mt-1 text-xs text-auth-mu">
            {sm.participant.driveAccessGranted
              ? "Google Drive access has been shared with your payment email."
              : "Your Google Drive access is being prepared. If it does not arrive, contact the team."}
          </p>
          {process.env.NEXT_PUBLIC_RESULT_ROOM_WHATSAPP_URL && (
            <a
              href={process.env.NEXT_PUBLIC_RESULT_ROOM_WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
              className={cn(authButtonClasses.ghost, "mt-3")}
            >
              Join the WhatsApp group
            </a>
          )}
          {sm.balance <= 0 && (
            <p className="mt-3 text-xs text-auth-mu">Taking you to goal planning shortly…</p>
          )}
        </div>
      )}
    </div>
  );
}

function Message({
  title,
  text,
  action,
  retry,
}: {
  title: string;
  text: string;
  action: { href: string; label: string };
  retry?: () => void;
}) {
  return (
    <div className="text-center">
      <AuthHeading title={title} subtitle={text} />
      <div className="flex flex-col gap-2.5">
        {retry && (
          <button type="button" onClick={retry} className={authButtonClasses.primary}>
            Check again
          </button>
        )}
        <Link href={action.href} className={retry ? authButtonClasses.ghost : authButtonClasses.primary}>
          {action.label}
        </Link>
      </div>
    </div>
  );
}
