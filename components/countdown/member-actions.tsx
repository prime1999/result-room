"use client";

import Link from "next/link";
import { ArrowRight, MessageCircle, ReceiptText } from "lucide-react";
import { authButtonClasses } from "@/components/auth/ui";
import { usePaymentStatus } from "@/Queries/reactQueries/payment.queries";
import { cn } from "@/lib/utils";

/**
 * Anyone who has made their first payment gets their links (WhatsApp group, receipt).
 * The seat number only appears once the whole fee is paid; before that they are told what is left.
 */
export function MemberActions() {
  const { data, isPending } = usePaymentStatus(); // errors for signed-out visitors
  const member = data?.participant;
  const whatsapp = process.env.NEXT_PUBLIC_RESULT_ROOM_WHATSAPP_URL;

  if (isPending) return <div className="h-12" aria-hidden="true" />;

  if (!member) {
    // /protected sends each visitor to their next step (login, onboarding or payment)
    return (
      <Link href="/protected" className={authButtonClasses.primary}>
        Save your spot
        <ArrowRight className="h-4 w-4" />
      </Link>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      <p className="text-[13px] font-semibold text-auth-tx">
        {member.seatNumber != null
          ? <>You&apos;re in. Seat #{member.seatNumber}</>
          : <>Payment received. Your seat is confirmed once you&apos;ve paid in full.</>}
      </p>
      {whatsapp && (
        <a href={whatsapp} target="_blank" rel="noreferrer" className={authButtonClasses.primary}>
          <MessageCircle className="h-4 w-4" />
          Join the WhatsApp group
        </a>
      )}
      <Link href="/receipt" className={cn(whatsapp ? authButtonClasses.ghost : authButtonClasses.primary)}>
        <ReceiptText className="h-4 w-4" />
        View payment receipt
      </Link>
    </div>
  );
}
