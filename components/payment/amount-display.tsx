"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { CURRENCY, formatNumber } from "@/lib/payment/config";
import { cn } from "@/lib/utils";

/** Big amount, e.g. "₦7,500". The number gives a small bump whenever it changes. */
export function AmountDisplay({
  amount,
  muted,
  className,
}: {
  /** null/0 renders a muted 0 */
  amount: number | null;
  muted?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!ref.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(ref.current, { scale: 1.06 }, { scale: 1, duration: 0.35, ease: "back.out(2.5)" });
  }, [amount]);

  const empty = !amount;
  return (
    <span
      ref={ref}
      className={cn(
        "inline-block font-heading font-bold leading-none tracking-tight tabular-nums",
        empty || muted ? "text-auth-tx/35" : "text-auth-tx",
        className,
      )}
    >
      <span className="mr-0.5 align-[0.12em] text-[0.62em] font-semibold text-auth-mu">
        {CURRENCY.symbol}
      </span>
      {formatNumber(amount ?? 0)}
    </span>
  );
}
