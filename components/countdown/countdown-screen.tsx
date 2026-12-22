"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ArrowRight, Lock, LockOpen } from "lucide-react";
import { authButtonClasses } from "@/components/auth/ui";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";
import {
  PLAN_HREF,
  WORKSPACE_HREF,
  getLaunchTime,
  getPlanOpensTime,
  timeLeft,
  type TimeLeft,
} from "@/lib/countdown/config";
import Logo from "../brand/logo";
import { FlipUnit } from "./flip-unit";

const ZERO: TimeLeft = {
  days: 0,
  hours: 0,
  minutes: 0,
  seconds: 0,
  done: false,
};

export function CountdownScreen() {
  const root = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState<TimeLeft>(ZERO);
  const [plan, setPlan] = useState<TimeLeft>(ZERO);
  const [planReady, setPlanReady] = useState(false); // false until the clock has been read
  const wasLocked = useRef(true);

  // tick once a second (computed from the real clock, so background tabs catch up)
  useEffect(() => {
    const target = getLaunchTime();
    const planTarget = getPlanOpensTime();
    const tick = () => {
      const now = Date.now();
      setLeft(timeLeft(target, now));
      setPlan(timeLeft(planTarget, now));
      setPlanReady(true);
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, []);

  // GSAP: entrance + looping button shine / pulse
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-cd-in]", {
        y: 24,
        opacity: 0,
        duration: 0.8,
        ease: "power3.out",
        stagger: 0.1,
      });
      gsap.from("[data-flip-card]", {
        y: 60,
        rotateX: -70,
        opacity: 0,
        transformPerspective: 800,
        transformOrigin: "50% 100%",
        duration: 0.9,
        ease: "back.out(1.4)",
        stagger: 0.12,
        delay: 0.25,
      });

      // shine sweeping across the button, repeating forever
      gsap.fromTo(
        "[data-shine]",
        { xPercent: -140 },
        {
          xPercent: 340,
          duration: 1.3,
          ease: "power2.inOut",
          repeat: -1,
          repeatDelay: 2.2,
          delay: 1.6,
        },
      );
      // soft glow pulse around the button
      gsap.fromTo(
        "[data-pulse]",
        { scale: 0.96, opacity: 0.55 },
        {
          scale: 1.12,
          opacity: 0,
          duration: 1.8,
          ease: "power1.out",
          repeat: -1,
          delay: 1.4,
        },
      );
    }, el);
    return () => ctx.revert();
  }, []);

  // the moment the planning countdown hits zero: pop + glow the button
  useEffect(() => {
    if (!planReady) return;
    if (plan.done && wasLocked.current) {
      wasLocked.current = false;
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.fromTo(
          "[data-plan-btn]",
          { scale: 0.9 },
          { scale: 1, duration: 0.9, ease: "elastic.out(1, 0.45)" },
        );
        gsap.fromTo(
          "[data-plan-ring]",
          { scale: 0.9, opacity: 0.7 },
          { scale: 1.25, opacity: 0, duration: 1.1, ease: "power2.out" },
        );
      }
    } else if (!plan.done) {
      wasLocked.current = true;
    }
  }, [plan.done, planReady]);

  const press = (down: boolean) =>
    gsap.to("[data-cta-wrap]", {
      scale: down ? 0.97 : 1,
      duration: 0.18,
      ease: "power2.out",
    });

  return (
    <div
      ref={root}
      className="auth-scope auth-bg flex min-h-svh flex-col px-5 pt-8 sm:px-8"
      style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}
    >
      <header className="mx-auto flex w-full max-w-4xl items-center justify-between">
        <Logo />
        <ThemeToggle />
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center py-10 text-center">
        <p
          data-cd-in
          className="rounded-full border border-auth-bd/15 bg-auth-sf/60 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-auth-pr backdrop-blur-xl dark:bg-white/10"
        >
          {left.done ? "We're live" : "Doors open soon"}
        </p>
        <h1
          data-cd-in
          className="mt-4 font-heading text-[28px] font-bold leading-tight tracking-tight sm:text-5xl"
        >
          {left.done ? "Result Room is open" : "Something big is coming"}
        </h1>
        <p
          data-cd-in
          className="mt-2 max-w-md text-[13px] text-auth-mu sm:text-base"
        >
          {left.done
            ? "Come on in and start your first programme."
            : "Be first through the door when Result Room opens."}
        </p>

        <div
          className="mt-8 grid w-full grid-cols-4 gap-2.5 sm:mt-12 sm:gap-5"
          style={{ perspective: 900 }}
        >
          <FlipUnit value={left.days} label="Days" />
          <FlipUnit value={left.hours} label="Hours" />
          <FlipUnit value={left.minutes} label="Minutes" />
          <FlipUnit value={left.seconds} label="Seconds" />
        </div>

        <div data-cd-in className="mt-9 w-full max-w-xs sm:mt-12">
          <div data-cta-wrap className="relative">
            <span
              data-pulse
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full bg-auth-pr/40 blur-md"
            />
            <Link
              href={WORKSPACE_HREF}
              onPointerDown={() => press(true)}
              onPointerUp={() => press(false)}
              onPointerLeave={() => press(false)}
              className={cn(
                authButtonClasses.primary,
                "relative overflow-hidden",
              )}
            >
              Open workspace
              <ArrowRight className="h-4 w-4" />
              <span
                data-shine
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/4 -skew-x-12 bg-white/35 blur-[2px]"
              />
            </Link>
          </div>

          {/* little countdown that controls the second button */}
          <div className="mt-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-auth-mu">
              {plan.done ? "Planning is open" : "Goal planning opens in"}
            </p>
            {!plan.done && (
              <div
                className="mx-auto mt-2 inline-flex items-center gap-1 rounded-full border border-auth-bd/15 bg-auth-sf/60 px-3 py-1.5 font-heading text-[13px] font-bold tabular-nums text-auth-tx backdrop-blur-xl dark:bg-white/10"
                role="timer"
                aria-label="Time until goal planning opens"
              >
                {[
                  [plan.days, "d"],
                  [plan.hours, "h"],
                  [plan.minutes, "m"],
                  [plan.seconds, "s"],
                ].map(([v, u]) => (
                  <span key={u as string} className="px-1">
                    {String(v).padStart(2, "0")}
                    <span className="ml-0.5 text-[10px] font-semibold text-auth-mu">
                      {u}
                    </span>
                  </span>
                ))}
              </div>
            )}

            <div className="relative mt-3.5">
              <span
                data-plan-ring
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full bg-auth-pr/40 opacity-0 blur-md"
              />
              {plan.done ? (
                <Link
                  href={PLAN_HREF}
                  data-plan-btn
                  className={cn(authButtonClasses.ghost, "relative")}
                >
                  <LockOpen className="h-4 w-4" />
                  Plan your goal
                </Link>
              ) : (
                <button
                  type="button"
                  data-plan-btn
                  disabled
                  aria-disabled="true"
                  title="Unlocks when the countdown above ends"
                  className={cn(authButtonClasses.ghost, "relative")}
                >
                  <Lock className="h-4 w-4" />
                  Plan your goal
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
