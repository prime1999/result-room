import type { CSSProperties, ElementType, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Entrance motion for the landing hero. Pure CSS (no JS, no hydration flash), so it
 * works inside server components. Render <HeroMotionStyles /> once, then wrap things
 * in <Reveal delay={ms}>. Everything respects "reduce motion".
 */

export function HeroMotionStyles() {
  return (
    <style>{`
@keyframes hm-up{from{opacity:0;transform:translate3d(0,24px,0);filter:blur(10px)}to{opacity:1;transform:none;filter:none}}
@keyframes hm-down{from{opacity:0;transform:translate3d(0,-14px,0);filter:blur(6px)}to{opacity:1;transform:none;filter:none}}
@keyframes hm-pop{0%{opacity:0;transform:scale(.35) rotate(-14deg)}55%{opacity:1;transform:scale(1.14) rotate(4deg)}78%{transform:scale(.97) rotate(-1deg)}100%{opacity:1;transform:none}}
@keyframes hm-glow-in{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:scale(1)}}
@keyframes hm-drift{0%,100%{transform:translate3d(0,0,0) scale(1)}50%{transform:translate3d(0,-16px,0) scale(1.07)}}
.hm{animation-duration:.95s;animation-timing-function:cubic-bezier(.22,1,.36,1);animation-fill-mode:both;animation-delay:var(--d,0ms);animation-name:hm-up}
.hm-down{animation-name:hm-down;animation-duration:.7s}
.hm-pop{animation-name:hm-pop;animation-duration:1.1s;animation-timing-function:cubic-bezier(.34,1.3,.64,1)}
.hm-glow{animation:hm-glow-in 1.8s cubic-bezier(.22,1,.36,1) var(--d,0ms) both,hm-drift 9s ease-in-out calc(var(--d,0ms) + 1.9s) infinite}
@media (prefers-reduced-motion:reduce){.hm,.hm-glow{animation:none!important;opacity:1}}
`}</style>
  );
}

type Variant = "up" | "down" | "pop";

export function Reveal({
  as,
  delay = 0,
  variant = "up",
  className,
  children,
}: {
  as?: ElementType;
  /** ms to wait before this piece appears */
  delay?: number;
  variant?: Variant;
  className?: string;
  children: ReactNode;
}) {
  const Tag = as ?? "div";
  return (
    <Tag
      className={cn(
        "hm",
        variant === "down" && "hm-down",
        variant === "pop" && "hm-pop",
        className,
      )}
      style={{ "--d": `${delay}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}

/** A soft blue light behind the phone that fades in just before the phone, then drifts slowly. */
export function PhoneGlow({ delay = 0 }: { delay?: number }) {
  return (
    <div
      aria-hidden
      className="hm-glow pointer-events-none absolute -inset-10 -z-10 rounded-full blur-3xl"
      style={
        {
          "--d": `${delay}ms`,
          background:
            "radial-gradient(closest-side, rgba(110,165,255,.42), rgba(160,200,255,.18) 55%, transparent 75%)",
        } as CSSProperties
      }
    />
  );
}
