"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import {
  Check,
  CalendarCheck,
  Sparkles,
  Target,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";
import { authButtonClasses } from "@/components/auth/ui";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";
import Logo from "../brand/logo";

/**
 * Welcome screen, shown only when the site runs as an installed app (see app/page.tsx).
 *
 * A cropped phone with a glass stack of tiles that loops forever (the
 * highlighted tile moves down the list, the top one leaves, a new one enters),
 * then the headline and two buttons. A cursor repeatedly glides to the
 * primary button and "clicks" it.
 */

const TILES: { Icon: LucideIcon; label: string; status: string; tint: string }[] = [
  { Icon: Target, label: "Set your goal", status: "Ready", tint: "from-[#6f9cff] to-[#1a3fc2]" },
  { Icon: CalendarCheck, label: "Daily programme", status: "Active", tint: "from-[#34d399] to-[#047857]" },
  { Icon: Users, label: "Accountability partner", status: "Matched", tint: "from-[#a78bfa] to-[#6d28d9]" },
  { Icon: Sparkles, label: "AI guidance", status: "On", tint: "from-[#fbbf24] to-[#d97706]" },
  { Icon: Trophy, label: "Prove your progress", status: "Verified", tint: "from-[#fb7185] to-[#be123c]" },
];

const N = TILES.length;
const STEP = 64; // px between tile slots

/** Where a tile sits for a given slot: -1 leaving, 0 top, 1 highlighted, 2 bottom, 3 waiting to enter. */
function slotPose(slot: number) {
  if (slot < 0) return { y: -STEP * 0.6, opacity: 0, scale: 0.88 };
  if (slot === 0) return { y: 0, opacity: 0.75, scale: 0.94 };
  if (slot === 1) return { y: STEP, opacity: 1, scale: 1.04 };
  if (slot === 2) return { y: STEP * 2, opacity: 0.75, scale: 0.94 };
  return { y: STEP * 2.6, opacity: 0, scale: 0.88 };
}

export function WelcomeScreen() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = gsap.context(() => {
      const tiles = gsap.utils.toArray<HTMLElement>("[data-tile]");
      const slots = tiles.map((_, i) => i);
      const paint = (i: number, animate: boolean) => {
        const pose = slotPose(slots[i]);
        const hl = tiles[i].querySelector("[data-hl]");
        const vars = { ...pose, zIndex: slots[i] === 1 ? 10 : 1 };
        if (animate) {
          gsap.to(tiles[i], { ...vars, duration: 0.8, ease: "power3.inOut" });
        } else {
          gsap.set(tiles[i], vars);
        }
        if (hl) gsap.to(hl, { opacity: slots[i] === 1 ? 1 : 0, duration: animate ? 0.6 : 0 });
      };
      tiles.forEach((_, i) => paint(i, false));

      if (reduce) return;

      // entrance
      gsap.from("[data-w-in]", { y: 22, opacity: 0, stagger: 0.09, duration: 0.7, ease: "power3.out", delay: 0.1 });
      gsap.from("[data-phone]", { y: 30, opacity: 0, duration: 0.9, ease: "power3.out" });

      // tiles: loop forever
      const step = () => {
        tiles.forEach((tile, i) => {
          slots[i] -= 1;
          if (slots[i] < -1) {
            slots[i] = N - 2; // jump to the back of the queue, invisible
            paint(i, false);
          } else {
            paint(i, true);
          }
        });
        gsap.delayedCall(1.9, step);
      };
      gsap.delayedCall(1.6, step);

      // cursor: glide to the primary button, click, leave, repeat
      const btn = el.querySelector<HTMLElement>("[data-cta]");
      const cursor = el.querySelector<HTMLElement>("[data-cursor]");
      const ripple = el.querySelector<HTMLElement>("[data-ripple]");
      if (btn && cursor && ripple) {
        const w = btn.offsetWidth;
        const tx = w * 0.62;
        gsap.set(cursor, { x: w * 0.95, y: 90, opacity: 0, scale: 1 });
        gsap.set(ripple, { scale: 0, opacity: 0, left: tx, top: "50%" });
        gsap
          .timeline({ repeat: -1, repeatDelay: 0.9, delay: 1.4 })
          .to(cursor, { opacity: 1, duration: 0.25 })
          .to(cursor, { x: tx, y: 10, duration: 1.1, ease: "power2.inOut" }, "<")
          // press
          .to(cursor, { scale: 0.82, duration: 0.12, ease: "power2.in" })
          .to(btn, { scale: 0.97, duration: 0.12, ease: "power2.in" }, "<")
          .fromTo(ripple, { scale: 0, opacity: 0.55 }, { scale: 1, opacity: 0, duration: 0.7, ease: "power2.out" }, "<0.05")
          // release
          .to(cursor, { scale: 1, duration: 0.2, ease: "back.out(3)" }, "+=0.04")
          .to(btn, { scale: 1, duration: 0.25, ease: "back.out(3)" }, "<")
          .to(cursor, { x: w * 0.95, y: 90, opacity: 0, duration: 0.7, ease: "power2.inOut" }, "+=0.35");
      }
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={root}
      className="auth-scope auth-bg relative flex h-svh flex-col overflow-hidden px-6 pt-10"
      style={{ paddingBottom: "max(1.75rem, env(safe-area-inset-bottom))" }}
    >
      {/* centred column so it also looks right on tablets and desktops */}
      <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col">
      <div className="flex items-center justify-between">
        <Logo />
        <ThemeToggle />
      </div>

      {/* cropped phone + looping tile stack */}
      <div className="relative mx-auto mt-5 w-full max-w-[330px] flex-1" aria-hidden="true">
        <div
          data-phone
          className="mx-auto h-[150px] w-[230px] overflow-hidden rounded-t-[34px] border border-b-0 border-auth-bd/15 bg-auth-sf/60 shadow-xl shadow-blue-900/10 backdrop-blur-xl dark:bg-white/[0.06] dark:shadow-black/40"
          style={{
            WebkitMaskImage: "linear-gradient(to bottom, #000 55%, transparent 100%)",
            maskImage: "linear-gradient(to bottom, #000 55%, transparent 100%)",
          }}
        >
          <div className="mt-2.5 flex justify-center">
            <span className="h-5 w-[76px] rounded-full bg-black dark:bg-black/80 dark:ring-1 dark:ring-white/15" />
          </div>
          <div className="mt-1 flex justify-between px-5 text-[9px] font-semibold text-auth-tx/70">
            <span>9:41</span>
            <span className="tracking-widest">●●●</span>
          </div>
        </div>

        <div className="relative -mt-14" style={{ height: STEP * 3 }}>
          {TILES.map(({ Icon, label, status, tint }) => (
            <div
              key={label}
              data-tile
              className="absolute inset-x-0 top-0 h-[56px] will-change-transform"
            >
              {/* glass tile */}
              <div className="absolute inset-0 rounded-2xl border border-auth-bd/10 bg-auth-sf/55 backdrop-blur-xl dark:border-white/15 dark:bg-white/[0.08]" />
              {/* highlight layer (brighter, lifted) for the active tile */}
              <div
                data-hl
                className="absolute inset-0 rounded-2xl border border-white/70 bg-auth-sf/90 opacity-0 shadow-[0_18px_40px_-12px_rgba(47,107,255,0.35)] backdrop-blur-2xl dark:border-white/25 dark:bg-white/[0.16] dark:shadow-[0_18px_40px_-12px_rgba(0,0,0,0.6)]"
              />
              <div className="relative flex h-full items-center gap-3 px-3">
                <span
                  className={cn(
                    "grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-sm",
                    tint,
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-auth-tx">
                  {label}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-auth-bd/15 bg-auth-sf/60 px-2 py-1 text-[10px] font-semibold text-auth-tx dark:bg-white/10">
                  <Check className="h-3 w-3 text-auth-ok" />
                  {status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="text-center">
        <h1
          data-w-in
          className="font-heading text-[32px] font-bold leading-[1.1] tracking-tight"
        >
          Set it. Do it.
          <br />
          Prove it.
        </h1>
        <p data-w-in className="mx-auto mt-2.5 max-w-[19rem] text-[13px] leading-relaxed text-auth-mu">
          Turn one goal into a daily programme, with AI guidance and a partner who keeps you accountable.
        </p>

        <div data-w-in className="mt-6 flex flex-col gap-2.5">
          <div className="relative">
            <Link
              href="/auth/sign-up"
              data-cta
              className={cn(authButtonClasses.primary, "relative overflow-hidden")}
            >
              Sign Up
              {/* click ripple */}
              <span
                data-ripple
                className="pointer-events-none absolute h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/60"
              />
            </Link>
            {/* animated cursor (decorative) */}
            <span
              data-cursor
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 z-10 opacity-0 drop-shadow-[0_4px_8px_rgba(0,0,0,0.35)]"
            >
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                <path
                  d="M5 3l14 7.2-6 1.9-2.3 6.4L5 3z"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                  style={{ fill: "rgb(var(--a-tx))", stroke: "rgb(var(--a-sf))" }}
                />
              </svg>
            </span>
          </div>
          <Link href="/auth/login" className={authButtonClasses.ghost}>
            Log In
          </Link>
        </div>
      </div>
      </div>
    </div>
  );
}
