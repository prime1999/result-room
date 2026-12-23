import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { authButtonClasses } from "@/components/auth/ui";
import { PrintButton } from "@/components/countdown/print-button";
import { formatMoney, fromKobo, PRICING } from "@/lib/payment/config";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Payment receipt | Result Room" };

export default function ReceiptPage() {
  return (
    <main className="auth-scope auth-bg flex min-h-svh items-center justify-center px-5 py-10 print:bg-white print:text-black">
      <Suspense fallback={<p role="status" className="text-sm text-auth-mu">Loading your receipt…</p>}>
        <Receipt />
      </Suspense>
    </main>
  );
}

async function Receipt() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/auth/login");

  const admin = createAdminClient();
  const [payments, participant] = await Promise.all([
    admin
      .from("payments")
      .select("provider_reference, amount_kobo, verified_at, created_at")
      .eq("user_id", auth.user.id) // only ever the signed-in person's rows
      .eq("payment_status", "SUCCESSFUL")
      .order("created_at"),
    admin.from("participants").select("seat_number").eq("user_id", auth.user.id).maybeSingle(),
  ]);

  if (payments.error || participant.error) {
    return <p className="text-sm text-auth-mu">We couldn&apos;t load your receipt. Please refresh.</p>;
  }
  if (!payments.data.length) redirect("/payment");

  const paid = fromKobo(payments.data.reduce((t, p) => t + Number(p.amount_kobo), 0));
  const balance = Math.max(0, PRICING.total - paid);
  const date = (iso: string) =>
    new Date(iso).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" });

  return (
    <div className="w-full max-w-md">
      <div className="rounded-2xl border border-auth-bd/15 bg-auth-sf/70 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-auth-mu">Result Room</p>
        <h1 className="mt-1 font-heading text-2xl font-bold">Payment receipt</h1>
        <p className="mt-1 break-all text-xs text-auth-mu">
          {auth.user.email}
          {participant.data?.seat_number != null ? ` · Seat #${participant.data.seat_number}` : ""}
        </p>

        <ul className="mt-4 divide-y divide-auth-bd/10 border-y border-auth-bd/10">
          {payments.data.map((p) => (
            <li key={p.provider_reference} className="py-3 text-[13px]">
              <div className="flex justify-between gap-4 font-semibold">
                <span>{date(p.verified_at ?? p.created_at)}</span>
                <span>{formatMoney(fromKobo(Number(p.amount_kobo)))}</span>
              </div>
              <p className="mt-0.5 break-all text-[11px] text-auth-mu">Ref: {p.provider_reference}</p>
            </li>
          ))}
        </ul>

        <dl className="mt-3 space-y-1 text-[13px]">
          <div className="flex justify-between"><dt>Total paid</dt><dd className="font-bold">{formatMoney(paid)}</dd></div>
          <div className="flex justify-between"><dt>Balance</dt><dd>{balance > 0 ? formatMoney(balance) : "Fully paid"}</dd></div>
        </dl>
      </div>

      <div className="mt-4 flex flex-col gap-2.5 print:hidden">
        <PrintButton />
        {balance > 0 && <Link href="/payment" className={authButtonClasses.ghost}>Pay the balance</Link>}
        <Link href="/countdown" className={authButtonClasses.ghost}>Back to countdown</Link>
      </div>
    </div>
  );
}
