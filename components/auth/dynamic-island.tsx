"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { AnimatedLogo } from "@/components/brand/animated-logo";

const LABELS: Record<string, string> = {
  "/auth/login": "Log in",
  "/auth/sign-up": "Create account",
  "/auth/sign-up-success": "Verify your email",
  "/auth/forgot-password": "Reset password",
  "/auth/update-password": "New password",
  "/auth/error": "Something went wrong",
  "/onboarding": "Set up your profile",
  "/payment": "Payment",
  "/payment/result": "Payment status",
};

/** Other components can flash a message in the island: */
export function flashIsland(message: string) {
  window.dispatchEvent(new CustomEvent("rr:island", { detail: message }));
}

/**
 * iPhone "Dynamic Island" style pill that sits at the top of the mobile sheet.
 * It rests as a small black pill, then expands with the page title (or a
 * short status such as "Please wait") and morphs back with GSAP.
 */
export function DynamicIsland() {
  const pathname = usePathname();
  const pill = useRef<HTMLDivElement>(null);
  const [msg, setMsg] = useState<{ text: string; n: number }>({
    text: LABELS[pathname] ?? "Result Room",
    n: 0,
  });

  // new page -> show its title
  useEffect(() => {
    setMsg((m) => ({ text: LABELS[pathname] ?? "Result Room", n: m.n + 1 }));
  }, [pathname]);

  // status messages from forms (loading, errors)
  useEffect(() => {
    const onFlash = (e: Event) => {
      const text = (e as CustomEvent<string>).detail;
      setMsg((m) => ({ text, n: m.n + 1 }));
    };
    window.addEventListener("rr:island", onFlash);
    return () => window.removeEventListener("rr:island", onFlash);
  }, []);

  // expand -> hold -> collapse
  useEffect(() => {
    const el = pill.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const inner = el.querySelectorAll("[data-island-in]");
    const tl = gsap.timeline();
    tl.to(el, { width: 250, height: 40, duration: 0.6, ease: "back.out(1.6)" })
      .to(
        inner,
        { opacity: 1, scale: 1, duration: 0.3, stagger: 0.05 },
        "-=0.3",
      )
      .to(inner, { opacity: 0, scale: 0.85, duration: 0.2 }, "+=1.7")
      .to(
        el,
        { width: 112, height: 30, duration: 0.55, ease: "power3.inOut" },
        "-=0.05",
      );
    return () => {
      tl.kill();
    };
  }, [msg.n]);

  return (
    <div
      className="pointer-events-none absolute left-1/2 top-2.5 z-30 -translate-x-1/2"
      aria-live="polite"
    >
      <div
        ref={pill}
        className="relative flex items-center justify-center overflow-hidden rounded-full bg-black shadow-[0_6px_20px_rgba(0,0,0,0.25)] dark:bg-white/10 dark:shadow-[0_6px_20px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.18)] dark:ring-1 dark:ring-white/20 dark:backdrop-blur-xl dark:backdrop-saturate-150"
        style={{ width: 112, height: 30 }}
      >
        <span
          data-island-in
          className="absolute left-3 opacity-0"
          style={{ transform: "scale(0.85)" }}
        >
          <AnimatedLogo size={20} animate={false} color="#ffffff" />
        </span>
        <span
          data-island-in
          className="max-w-[150px] truncate px-8 text-[12px] font-medium text-white opacity-0"
          style={{ transform: "scale(0.85)" }}
        >
          {msg.text}
        </span>
        {/* sensor "lens" dot */}
        <span className="absolute right-3 h-2.5 w-2.5 rounded-full bg-[#0b1226] ring-1 ring-white/10">
          <span className="absolute inset-[3px] rounded-full bg-[#2f6bff]/70" />
        </span>
      </div>
    </div>
  );
}
