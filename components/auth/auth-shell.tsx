"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { DynamicIsland } from "@/components/auth/dynamic-island";
import Logo from "../brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";

const BRAND = "#1b4fd8";

/**
 * Shared frame for every /auth page: a faint mesh background, the brand
 * lockup, and the form sitting directly on the page (no card).
 *
 * On phones (below `md`) the form opens as a bottom sheet that covers ~90% of
 * the screen, with an iPhone-style dynamic island pill at its top edge.
 */
export function AuthShell({
  children,
  wide = false,
}: {
  children: ReactNode;
  /** Payment: a slightly wider column on large screens, and tighter spacing so it fits without scrolling. */
  wide?: boolean;
}) {
  const sheet = useRef<HTMLDivElement>(null);

  // phones: the sheet slides up from the bottom
  useEffect(() => {
    const el = sheet.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add(
      "(max-width: 767px) and (prefers-reduced-motion: no-preference)",
      () => {
        gsap.from(el, {
          yPercent: 100,
          duration: 1,
          ease: "power4.out",
          delay: 0.15,
        });
      },
    );
    return () => mm.revert();
  }, []);

  return (
    <div
      className={`auth-scope auth-bg flex min-h-svh flex-col max-md:h-svh max-md:overflow-hidden md:px-10 ${wide ? "md:py-4" : "md:py-8"}`}
    >
      <ThemeToggle className="fixed right-4 top-3 z-30 md:right-6 md:top-5" />
      <main
        className={`flex flex-1 flex-col items-center justify-center max-md:py-0 ${wide ? "py-2" : "py-6"}`}
      >
        <div
          ref={sheet}
          className={`w-[320px] ${wide ? "md:w-[400px]" : "md:w-[350px]"} max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-20 max-md:h-[90svh] max-md:w-auto max-md:rounded-t-[32px] max-md:bg-auth-sf max-md:shadow-[0_-24px_60px_-12px_rgba(47,107,255,0.35)] dark:max-md:border-t dark:max-md:border-white/20 dark:max-md:bg-[rgba(10,16,38,0.45)] dark:max-md:shadow-[0_-24px_60px_-12px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.12)] dark:max-md:backdrop-blur-2xl dark:max-md:backdrop-saturate-150`}
        >
          <div className="md:hidden">
            <DynamicIsland />
          </div>
          <div className="max-md:h-full max-md:overflow-y-auto max-md:overscroll-contain max-md:px-6 max-md:pb-[max(2.5rem,env(safe-area-inset-bottom))] max-md:pt-16">
            <div className="max-md:mx-auto max-md:max-w-[400px]">
              <div
                className={`flex w-full items-center justify-center ${
                  wide
                    ? "mb-[clamp(4px,1.4svh,14px)] [@media(max-height:700px)]:hidden"
                    : "mb-4"
                }`}
              >
                <Logo />
              </div>
              {children}
            </div>
          </div>
        </div>
      </main>

      <footer
        className={`text-center text-xs text-auth-mu max-md:hidden ${wide ? "[@media(max-height:760px)]:hidden" : ""}`}
      >
        &copy; {new Date().getFullYear()} uprix. All rights reserved.
      </footer>
    </div>
  );
}
