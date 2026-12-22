"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

type Props = { value: number; label: string; pad?: number };

const FACE =
  "font-heading font-extrabold leading-none tabular-nums text-slate-800 dark:text-slate-100";

/** One half of a digit card: shows only the top or bottom half of the number. */
function Half({
  text,
  pos,
  className = "",
}: {
  text: string;
  pos: "top" | "bottom";
  className?: string;
}) {
  const top = pos === "top";
  return (
    <div
      className={[
        "absolute inset-x-0 overflow-hidden",
        top
          ? "top-0 h-1/2 rounded-t-[14px] bg-[#e9eef9] dark:bg-[#10162a]"
          : "bottom-0 h-1/2 rounded-b-[14px] bg-[#f6f8fe] dark:bg-[#171e36]",
        className,
      ].join(" ")}
    >
      <div
        className={[
          "absolute inset-x-0 flex h-[200%] items-center justify-center",
          top ? "top-0" : "bottom-0",
          FACE,
        ].join(" ")}
        style={{ fontSize: "clamp(2.6rem, 12.5vw, 9rem)" }}
      >
        {text}
      </div>
      {/* soft shading, darker towards the centre fold */}
      <div
        className={[
          "pointer-events-none absolute inset-0",
          top
            ? "bg-gradient-to-b from-transparent to-black/10"
            : "bg-gradient-to-t from-transparent to-black/[0.06]",
        ].join(" ")}
      />
    </div>
  );
}

/** A flip-clock card. When `value` changes, the old number folds away (GSAP). */
export function FlipUnit({ value, label, pad = 2 }: Props) {
  const text = String(value).padStart(pad, "0");
  const [face, setFace] = useState({ from: text, to: text });
  const leafTop = useRef<HTMLDivElement>(null);
  const leafBottom = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const done = useRef<gsap.core.Tween | null>(null);
  const latest = useRef(text);

  useEffect(() => {
    if (text === latest.current) return;
    const from = latest.current;
    latest.current = text;
    tl.current?.kill();
    done.current?.kill();

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !leafTop.current || !leafBottom.current) {
      setFace({ from: text, to: text });
      return;
    }

    setFace({ from, to: text });
    gsap.set(leafTop.current, { rotateX: 0, opacity: 1, transformPerspective: 700 });
    gsap.set(leafBottom.current, { rotateX: 90, opacity: 1, transformPerspective: 700 });

    tl.current = gsap
      .timeline()
      .to(leafTop.current, { rotateX: -90, duration: 0.28, ease: "power2.in" })
      .to(leafBottom.current, { rotateX: 0, duration: 0.42, ease: "bounce.out" });

    done.current = gsap.delayedCall(0.72, () => {
      setFace({ from: text, to: text });
      gsap.set([leafTop.current, leafBottom.current], { opacity: 0 });
    });
  }, [text]);

  useEffect(
    () => () => {
      tl.current?.kill();
      done.current?.kill();
    },
    [],
  );

  return (
    <div className="flex flex-col items-center gap-2.5 sm:gap-3.5">
      <div
        data-flip-card
        role="timer"
        aria-label={`${text} ${label}`}
        className="relative aspect-[4/5] w-full rounded-[16px] border border-slate-900/10 shadow-[0_18px_40px_-14px_rgba(30,64,175,0.35)] dark:border-white/10 dark:shadow-[0_18px_40px_-14px_rgba(0,0,0,0.8)]"
      >
        {/* static halves: new top, old bottom (until the fold lands) */}
        <Half text={face.to} pos="top" />
        <Half text={face.from} pos="bottom" />

        {/* folding leaves */}
        <div
          ref={leafTop}
          className="absolute inset-x-0 top-0 z-[3] h-1/2 origin-bottom opacity-0 [backface-visibility:hidden]"
        >
          <Half text={face.from} pos="top" className="!h-full" />
        </div>
        <div
          ref={leafBottom}
          className="absolute inset-x-0 bottom-0 z-[2] h-1/2 origin-top opacity-0 [backface-visibility:hidden]"
        >
          <Half text={face.to} pos="bottom" className="!h-full" />
        </div>

        {/* centre fold line + side notches */}
        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-[4] h-[2px] -translate-y-1/2 bg-black/50 dark:bg-black/70" />
        <span className="pointer-events-none absolute -left-px top-1/2 z-[4] h-2 w-1 -translate-y-1/2 rounded-r bg-[#0b0f1c]/70" />
        <span className="pointer-events-none absolute -right-px top-1/2 z-[4] h-2 w-1 -translate-y-1/2 rounded-l bg-[#0b0f1c]/70" />
      </div>
      <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-auth-mu sm:text-xs">
        {label}
      </span>
    </div>
  );
}
