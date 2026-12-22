"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ArrowLeft, ArrowRight, Check, Grip, PencilLine, PiggyBank, Wallet, type LucideIcon } from "lucide-react";
import { authButtonClasses } from "@/components/auth/ui";
import { flashIsland } from "@/components/auth/dynamic-island";
import { notify } from "@/lib/notify";
import { cn } from "@/lib/utils";
import {
  PAYMENT_OPTIONS,
  PRICING,
  fixedAmount,
  paymentRules,
  formatMoney,
  optionLabel,
  validatePayment,
  type PaymentOptionId,
} from "@/lib/payment/config";
import { useProfile } from "@/Queries/reactQueries/onboarding.queries";
import { useInitiatePayment } from "@/Queries/reactQueries/payment.queries";
import { AmountDisplay } from "./amount-display";
import { ConfirmSheet } from "./confirm-sheet";
import { Keypad } from "./keypad";

const ICONS: Record<PaymentOptionId, LucideIcon> = {
  full: Wallet,
  initial: PiggyBank,
  other: PencilLine,
};

const MAX_DIGITS = 6;

/** `paid` = whole naira already paid (0 for a first payment). It changes the options and the limits. */
export function PaymentFlow({ paid = 0 }: { paid?: number }) {
  const root = useRef<HTMLDivElement>(null);
  const { data: profile } = useProfile();
  const pay = useInitiatePayment();

  const [view, setView] = useState<"choose" | "keypad">("choose");
  const [option, setOption] = useState<PaymentOptionId>("full");
  const [digits, setDigits] = useState(""); // what was typed for "Other"
  const [sheet, setSheet] = useState(false);

  const rules = paymentRules(paid);
  // after a first payment: "full" becomes "pay the balance" and "initial" goes away
  const options = useMemo(
    () =>
      paid > 0
        ? PAYMENT_OPTIONS.filter((o) => o.id !== "initial").map((o) =>
            o.id === "full"
              ? { ...o, title: "Pay the balance", hint: "Settle what's left", amount: rules.balance }
              : { ...o, hint: `Between ${formatMoney(rules.min)} and ${formatMoney(rules.max)}` },
          )
        : PAYMENT_OPTIONS,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [paid],
  );
  const optionTitle = (id: PaymentOptionId) => options.find((o) => o.id === id)?.title ?? optionLabel(id);

  const amount = option === "other" ? Number(digits || 0) : (fixedAmount(option, paid) ?? 0);
  const problem = useMemo(() => validatePayment(option, amount, paid), [option, amount, paid]);
  const balance = rules.balance - amount;

  // mirror the view in the mobile dynamic island
  useEffect(() => {
    flashIsland(view === "keypad" ? "Enter amount" : "Choose amount");
  }, [view]);

  // entrance for each view
  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-pay-in]", { y: 18, opacity: 0, duration: 0.55, stagger: 0.07, ease: "power3.out", clearProps: "opacity,transform" });
      gsap.fromTo(
        "[data-dial-ring]",
        { scale: 0.95, opacity: 0.6 },
        { scale: 1.35, opacity: 0, duration: 1.9, ease: "power1.out", repeat: -1, delay: 1.2 },
      );
    }, el);
    return () => ctx.revert();
  }, [view]);

  const shake = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo("[data-amount]", { x: -8 }, { x: 0, duration: 0.5, ease: "elastic.out(1, 0.25)" });
  };

  const pressKey = (k: string) => {
    setDigits((d) => {
      if (k === "back") return d.slice(0, -1);
      const next = (d + k).replace(/^0+/, "");
      if (next.length > MAX_DIGITS) {
        shake();
        return d;
      }
      return next;
    });
  };

  const openKeypad = () => {
    // opening the dial pad means "Other": you type the amount yourself
    setOption("other");
    setView("keypad");
  };

  const review = () => {
    if (problem) {
      shake();
      return;
    }
    setSheet(true);
  };

  const confirm = () => {
    pay.mutate(
      { option, amount },
      {
        onSuccess: (r) => window.location.assign(r.checkoutUrl),
        onError: (e) => {
          setSheet(false);
          notify.error({ title: "Couldn't start payment", description: e.message });
        },
      },
    );
  };

  // Keyboard: type digits for "Other", Backspace deletes, Enter reviews, Escape goes back.
  // On the choose screen, pressing a digit jumps straight to typing.
  const keyHandler = useRef<(e: KeyboardEvent) => void>(() => {});
  keyHandler.current = (e) => {
    if (sheet || e.ctrlKey || e.metaKey || e.altKey) return;
    const el = e.target as HTMLElement | null;
    if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;

    if (/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      if (view === "choose") {
        setOption("other");
        setView("keypad");
        setDigits("");
      }
      pressKey(e.key);
    } else if (view === "keypad") {
      if (e.key === "Backspace") {
        e.preventDefault();
        pressKey("back");
      } else if (e.key === "Enter" && el?.tagName !== "BUTTON") {
        e.preventDefault();
        review();
      } else if (e.key === "Escape") {
        setView("choose");
      }
    }
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keyHandler.current(e);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const typedSomething = digits.length > 0;

  return (
    <div ref={root}>
      {view === "choose" ? (
        <>
          <div data-pay-in className="mb-[clamp(6px,2svh,20px)] text-center">
            <h1 className="font-heading text-[length:clamp(18px,3.2svh,24px)] font-semibold leading-tight tracking-tight text-auth-tx">
              Choose how to pay
            </h1>
            <p className="text-[12px] leading-relaxed text-auth-tx/80 md:text-[14px] [@media(max-height:700px)]:hidden">
              Pick a plan, or dial your own amount.
            </p>
          </div>

          {/* amount */}
          <div data-pay-in className="mb-[clamp(6px,2svh,20px)] text-center">
            <div data-amount className="text-[length:clamp(32px,6svh,44px)]">
              <AmountDisplay amount={amount} />
            </div>
            <p className="mt-1 text-[12px] font-medium text-auth-mu">{optionTitle(option)}</p>
          </div>

          <div role="radiogroup" aria-label="Payment option" className="flex flex-col gap-[clamp(6px,1.2svh,10px)]">
            {options.map((o) => {
              const Icon = ICONS[o.id];
              const on = option === o.id;
              return (
                <button
                  key={o.id}
                  data-pay-in
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    setOption(o.id);
                    if (o.id === "other") openKeypad();
                  }}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl border p-[clamp(8px,1.5svh,12px)] text-left backdrop-blur-xl transition active:scale-[0.99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-auth-pr/25",
                    on
                      ? "border-auth-bd/10 bg-auth-sf/30 opacity-50 dark:border-white/10 dark:bg-white/[0.03]"
                      : "border-auth-pr/50 bg-auth-sf shadow-[0_10px_30px_-12px_rgba(47,107,255,0.5)] hover:bg-auth-pr/5 dark:border-white/40 dark:bg-white/[0.2] dark:hover:bg-white/[0.26]",
                  )}
                >
                  <span className="grid h-[clamp(32px,5svh,40px)] w-[clamp(32px,5svh,40px)] shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#6f9cff] to-[#1a3fc2] text-white shadow-sm">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-semibold text-auth-tx">{o.title}</span>
                    <span className="block truncate text-[12px] text-auth-tx/70">{o.hint}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="text-[13px] font-semibold tabular-nums text-auth-tx">
                      {o.amount ? formatMoney(o.amount) : typedSomething && o.id === "other" ? formatMoney(Number(digits)) : "Custom"}
                    </span>
                    <span
                      className={cn(
                        "grid h-5 w-5 place-items-center rounded-full border transition",
                        on ? "border-auth-pr bg-auth-pr text-white" : "border-auth-tx/40",
                      )}
                    >
                      {on && <Check className="h-3 w-3" />}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* big phone-style dial button */}
          <div data-pay-in className="mt-[clamp(8px,2.6svh,24px)] flex flex-col items-center gap-2">
            <div className="relative">
              <span
                data-dial-ring
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full bg-auth-pr/40 blur-md"
              />
              <button
                type="button"
                onClick={openKeypad}
                aria-label="Type an amount with the dial pad"
                className="relative grid h-[clamp(52px,8.5svh,72px)] w-[clamp(52px,8.5svh,72px)] place-items-center rounded-full bg-gradient-to-br from-[#6f9cff] to-[#1a3fc2] text-white shadow-[0_14px_30px_-8px_rgba(47,107,255,0.6)] ring-4 ring-white/40 transition active:scale-90 hover:brightness-110 focus-visible:outline-none focus-visible:ring-auth-pr/40 dark:ring-white/10"
              >
                <Grip className="h-8 w-8" />
              </button>
            </div>
            <span className="text-[12px] font-medium text-auth-mu [@media(max-height:640px)]:hidden">Dial your own amount</span>
          </div>

          <div data-pay-in className="mt-[clamp(8px,2.2svh,20px)]">
            <button
              type="button"
              onClick={() => (option === "other" && problem ? openKeypad() : review())}
              disabled={option !== "other" && !!problem}
              className={authButtonClasses.primary}
            >
              {option === "other" && problem ? "Enter amount" : "Review"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </>
      ) : (
        <>
          <div data-pay-in className="mb-2 flex items-center">
            <button
              type="button"
              onClick={() => setView("choose")}
              aria-label="Back"
              className="grid h-9 w-9 place-items-center rounded-full border border-auth-bd/15 bg-auth-sf/70 text-auth-tx backdrop-blur hover:bg-auth-pr/10 dark:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <h1 className="flex-1 pr-9 text-center font-heading text-[16px] font-semibold text-auth-tx">
              Enter amount
            </h1>
          </div>

          <div data-pay-in data-amount className="py-[clamp(6px,2.4svh,20px)] text-center text-[length:clamp(36px,7svh,52px)]">
            <AmountDisplay amount={amount} />
            <p
              className={cn(
                "mt-2 text-[12px] font-medium",
                typedSomething && problem ? "text-auth-er" : "text-auth-mu",
              )}
            >
              {typedSomething && problem
                ? problem
                : `Between ${formatMoney(rules.min)} and ${formatMoney(rules.max)}`}
            </p>
            <p className="mt-1 text-[11px] text-auth-mu/80 max-md:hidden">
              Type with your keyboard, or tap the pad. Enter to review.
            </p>
          </div>

          <div data-pay-in>
            <Keypad onKey={pressKey} className="mb-[clamp(6px,1.8svh,16px)]" />
          </div>

          <div data-pay-in>
            <button type="button" onClick={review} disabled={!!problem} className={authButtonClasses.primary}>
              Review
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </>
      )}

      <ConfirmSheet
        open={sheet}
        onClose={() => setSheet(false)}
        title="Confirm payment"
        subtitle="Please review the details. You'll finish on our secure payment page."
        amountNode={<AmountDisplay amount={amount} />}
        rows={[
          { label: "Account", value: profile?.email ?? profile?.full_name ?? "You" },
          { label: "Payment type", value: optionTitle(option) },
          { label: "Programme fee", value: formatMoney(PRICING.total) },
          ...(paid > 0 ? [{ label: "Already paid", value: formatMoney(paid) }] : []),
          { label: "This payment", value: formatMoney(amount), strong: true },
          { label: "Balance after", value: balance > 0 ? formatMoney(balance) : "Fully paid" },
        ]}
        confirmLabel={`Pay ${formatMoney(amount)}`}
        pending={pay.isPending}
        onConfirm={confirm}
      />
    </div>
  );
}
