"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, MoreVertical, Share, X } from "lucide-react";
import { usePwa } from "@/components/pwa/pwa-provider";
import { cn } from "@/lib/utils";

/**
 * Glowing blue pill button that installs the app, or opens it once it is installed.
 *
 *   not installed + browser can install  -> "Install app"  (opens the browser's install dialog)
 *   not installed + iPhone / other       -> "Install app"  (shows the short manual steps)
 *   installed (running as the app, or installed earlier on this device) -> "Open app"
 *
 * Needs <PwaProvider> above it (it is already in app/providers.tsx).
 * "Open app" is a normal link to `href`: a website can't force-launch an installed
 * app from a browser tab, so inside a tab it just goes to that page.
 *
 *   <InstallAppButton />
 *   <InstallAppButton href="/protected" className="w-full" />
 */
export function InstallAppButton({
  href = "/",
  installLabel = "Install app",
  openLabel = "Open app",
  className,
}: {
  href?: string;
  installLabel?: string;
  openLabel?: string;
  className?: string;
}) {
  const { canInstall, isIos, installed, knownInstalled, install } = usePwa();
  const [mounted, setMounted] = useState(false);
  const [steps, setSteps] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);

  useEffect(() => setMounted(true), []);

  // close the steps on outside click or Escape
  useEffect(() => {
    if (!steps) return;
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setSteps(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSteps(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [steps]);

  const isInstalled = mounted && (installed || knownInstalled);

  const pill = cn(
    // shape + text
    "group relative inline-flex h-11 items-center justify-center gap-2 overflow-hidden rounded-full px-6 text-[14px] font-medium text-white",
    // blue gradient, bright rim, soft light welling up from the bottom, and a blue glow around it
    "bg-gradient-to-b from-[#3fa4ff] to-[#0a64ee]",
    "shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35),inset_0_-10px_18px_-8px_rgba(255,255,255,0.7),0_10px_28px_-6px_rgba(20,126,255,0.7),0_0_26px_rgba(96,184,255,0.45)]",
    "transition duration-200 hover:-translate-y-px hover:brightness-110 active:translate-y-0 active:scale-[0.97]",
    "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#3fa4ff]/40",
    className,
  );

  const glow = (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-4 -bottom-3 h-6 rounded-full bg-white/70 blur-md transition-opacity group-hover:opacity-90"
    />
  );
  const arrow = <ArrowRight className="relative h-4 w-4 transition-transform group-hover:translate-x-0.5" />;

  if (isInstalled) {
    return (
      <Link href={href} className={pill}>
        {glow}
        <span className="relative">{openLabel}</span>
        {arrow}
      </Link>
    );
  }

  return (
    <span ref={wrap} className="relative inline-block">
      <button
        type="button"
        className={pill}
        aria-haspopup={canInstall ? undefined : "dialog"}
        aria-expanded={canInstall ? undefined : steps}
        onClick={() => (canInstall ? install() : setSteps((v) => !v))}
      >
        {glow}
        <span className="relative">{installLabel}</span>
        {arrow}
      </button>

      {steps && (
        <div
          role="dialog"
          aria-label="How to install the app"
          className="absolute left-1/2 top-full z-50 mt-3 w-72 -translate-x-1/2 rounded-2xl border border-black/10 bg-white/90 p-4 text-left text-[13px] text-slate-800 shadow-[0_20px_50px_-20px_rgba(20,80,200,0.5)] backdrop-blur-xl"
        >
          <button
            type="button"
            onClick={() => setSteps(false)}
            aria-label="Close"
            className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
          <p className="mb-2 pr-6 font-semibold">Install Result Room</p>
          {isIos ? (
            <ol className="space-y-2">
              <li className="flex items-center gap-2">
                <Share className="h-4 w-4 shrink-0 text-[#0a64ee]" />
                Tap the Share button in Safari
              </li>
              <li>Scroll down and tap <b>Add to Home Screen</b></li>
              <li>Tap <b>Add</b></li>
            </ol>
          ) : (
            <ol className="space-y-2">
              <li className="flex items-center gap-2">
                <MoreVertical className="h-4 w-4 shrink-0 text-[#0a64ee]" />
                Open your browser menu
              </li>
              <li>Choose <b>Install app</b> or <b>Add to Home screen</b></li>
            </ol>
          )}
        </div>
      )}
    </span>
  );
}
