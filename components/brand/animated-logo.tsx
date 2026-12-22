"use client";

import { useEffect, useId, useRef } from "react";
import gsap from "gsap";
import { LOGO } from "./logo-data";

type AnimatedLogoProps = {
  /** rendered width in px (height follows the aspect ratio) */
  size?: number;
  /** play the intro animation. When false the final logo is shown instantly. */
  animate?: boolean;
  /** keep a gentle floating motion after the intro (large brand uses only) */
  float?: boolean;
  /**
   * Fill colour of the mark. Default: follows the theme through --logo-mark
   * (navy in light, white in dark). Inside a `.force-light` area (the landing page) it stays
   * navy even when the rest of the site is dark. Pass a colour to override, e.g. "#ffffff".
   */
  color?: string;
  /** glow color (as "r,g,b") used by the intro animation */
  glow?: string;
  className?: string;
};

export function AnimatedLogo({
  size = 160,
  animate = true,
  float = false,
  color = "rgb(var(--logo-mark, 7 1 123))",
  glow = "9,7,215",
  className,
}: AnimatedLogoProps) {
  const root = useRef<SVGSVGElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { W, H, OX, OY, FAR, E } = LOGO;

  useEffect(() => {
    const el = root.current;
    if (!el) return;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const ctx = gsap.context(() => {
      const q = (s: string) => el.querySelector(s) as SVGElement | null;
      const outline = q("[data-outline]") as unknown as SVGGeometryElement;
      const reveal = q("[data-reveal]");
      const shine = q("[data-shine]");

      if (!animate || reduce) {
        gsap.set(reveal, { attr: { r: FAR } });
        gsap.set(outline, { opacity: 0 });
        gsap.set(shine, { opacity: 0 });
        return;
      }

      const len = outline.getTotalLength();
      gsap.set(outline, {
        strokeDasharray: len,
        strokeDashoffset: len,
        opacity: 1,
      });
      gsap.set(reveal, { attr: { r: 0 } });
      gsap.set(shine, { x: -W * 0.7 });

      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.to(outline, {
        strokeDashoffset: 0,
        duration: 1.5,
        ease: "power2.inOut",
      })
        .to(
          reveal,
          { attr: { r: FAR }, duration: 1.4, ease: "power3.inOut" },
          "-=0.9",
        )
        .to(outline, { opacity: 0, duration: 0.6, ease: "power1.out" }, "-=0.4")
        .to(shine, { x: W * 1.2, duration: 1.1, ease: "power2.inOut" }, "-=0.5")
        .fromTo(
          el,
          { filter: `drop-shadow(0 0 0px rgba(${glow},0))` },
          {
            filter: `drop-shadow(0 0 26px rgba(${glow},0.4))`,
            duration: 0.9,
            yoyo: true,
            repeat: 1,
            ease: "sine.inOut",
          },
          "-=1.1",
        );

      if (float) {
        gsap.to(el, {
          y: -8,
          duration: 2.6,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
          delay: 3.2,
        });
      }
    }, el);

    return () => ctx.revert();
  }, [animate, float, FAR, W, glow]);

  return (
    <svg
      ref={root}
      viewBox={`0 0 ${W} ${H}`}
      width={size}
      height={(size * H) / W}
      role="img"
      aria-label="Result Room"
      className={className}
      style={{ overflow: "visible", color }}
    >
      <defs>
        <linearGradient id={`shine${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7aa2ff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#7aa2ff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#7aa2ff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`reveal${uid}`}>
          <circle data-reveal cx={OX} cy={OY} r={FAR} />
        </clipPath>
        <clipPath id={`shape${uid}`}>
          <path d={E} />
        </clipPath>
      </defs>

      <path d={E} fill="currentColor" clipPath={`url(#reveal${uid})`} />

      <path
        data-outline
        d={E}
        fill="none"
        stroke="currentColor"
        strokeWidth={5}
        strokeLinejoin="round"
        strokeLinecap="round"
        style={{ opacity: 0 }}
      />

      <g clipPath={`url(#shape${uid})`} pointerEvents="none">
        <rect
          data-shine
          y={-H * 0.2}
          width={W * 0.3}
          height={H * 1.4}
          fill={`url(#shine${uid})`}
          transform="skewX(-18)"
        />
      </g>
    </svg>
  );
}
