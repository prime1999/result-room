"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { ArrowRight, Loader2 } from "lucide-react";
import { authButtonClasses } from "@/components/auth/ui";
import { cn } from "@/lib/utils";

export interface SheetRow {
  label: string;
  value: ReactNode;
  strong?: boolean;
}

/**
 * "Confirm payment" bottom sheet: slides up over a blurred page (phones), and
 * sits centred on larger screens. Portalled to <body> because the auth sheet
 * behind it is transformed, which would otherwise trap a fixed element.
 */
export function ConfirmSheet({
  open,
  onClose,
  title,
  subtitle,
  amountNode,
  rows,
  confirmLabel,
  pending,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  amountNode: ReactNode;
  rows: SheetRow[];
  confirmLabel: string;
  pending: boolean;
  onConfirm: () => void;
}) {
  const [mounted, setMounted] = useState(false); // client only
  const [show, setShow] = useState(false); // stays true during the exit animation
  const panel = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (open) setShow(true);
  }, [open]);

  // enter
  useLayoutEffect(() => {
    if (!show || !open || !panel.current || !overlay.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      gsap.set([panel.current, overlay.current], { clearProps: "all" });
      return;
    }
    gsap.fromTo(overlay.current, { opacity: 0 }, { opacity: 1, duration: 0.3 });
    gsap.fromTo(panel.current, { yPercent: 100 }, { yPercent: 0, duration: 0.65, ease: "power4.out" });
    gsap.from("[data-sheet-in]", { y: 14, opacity: 0, duration: 0.45, stagger: 0.05, delay: 0.25, ease: "power2.out" });
  }, [show, open]);

  // exit
  useEffect(() => {
    if (open || !show || !panel.current || !overlay.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShow(false);
      return;
    }
    gsap.to(panel.current, { yPercent: 100, duration: 0.35, ease: "power3.in" });
    gsap.to(overlay.current, { opacity: 0, duration: 0.3, onComplete: () => setShow(false) });
  }, [open, show]);

  // Escape closes (unless a payment is starting)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !pending && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, pending, onClose]);

  if (!mounted || !show) return null;

  return createPortal(
    <div className="auth-scope fixed inset-0 z-[70] flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div
        ref={overlay}
        onClick={() => !pending && onClose()}
        className="absolute inset-0 bg-black/40 backdrop-blur-md dark:bg-black/50"
      />
      <div
        ref={panel}
        className={cn(
          "relative w-full max-w-md rounded-t-[30px] border-t border-white/60 bg-auth-sf px-6 pt-3 shadow-[0_-24px_60px_-12px_rgba(47,107,255,0.35)] md:rounded-[30px] md:border",
          "dark:border-white/20 dark:bg-[rgba(10,16,38,0.6)] dark:shadow-[0_-24px_60px_-12px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] dark:backdrop-blur-2xl dark:backdrop-saturate-150",
        )}
        style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-auth-tx/20 md:hidden" />
        <div data-sheet-in className="text-center">
          <h2 className="font-heading text-[18px] font-semibold text-auth-tx">{title}</h2>
          <p className="mx-auto mt-1 max-w-[18rem] text-[12px] leading-relaxed text-auth-mu">{subtitle}</p>
        </div>
        <div data-sheet-in className="my-4 text-center text-[44px]">
          {amountNode}
        </div>

        <div
          data-sheet-in
          className="rounded-2xl border border-auth-bd/10 bg-auth-sf/70 p-1.5 dark:border-white/10 dark:bg-white/[0.06]"
        >
          {rows.map((r, i) => (
            <div
              key={r.label}
              className={cn(
                "flex items-center justify-between gap-4 px-3 py-3 text-[13px]",
                i > 0 && "border-t border-auth-bd/10 dark:border-white/10",
              )}
            >
              <span className="text-auth-mu">{r.label}</span>
              <span className={cn("text-right text-auth-tx", r.strong ? "font-semibold" : "font-medium")}>
                {r.value}
              </span>
            </div>
          ))}
        </div>

        <div data-sheet-in className="mt-5 flex flex-col gap-2.5">
          <button type="button" onClick={onConfirm} disabled={pending} className={authButtonClasses.primary}>
            {pending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Starting secure checkout
              </>
            ) : (
              <>
                {confirmLabel}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
          <button type="button" onClick={onClose} disabled={pending} className={authButtonClasses.ghost}>
            Cancel
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
