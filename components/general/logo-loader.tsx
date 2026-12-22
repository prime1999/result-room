"use client";

import { useEffect, useId, useRef } from "react";
import gsap from "gsap";

const LOGO = {
  W: 763,
  H: 694,
  /** the ink flows out from the tail of the "e" */
  OX: -251,
  OY: 388,
  FAR: 1053,
  E: "M110.82 415.19C110.09 404.08 102.49 391.78 98.47 381.19C91.28 362.29 85.68 342.64 81.39 322.89C64.29 244.02 73.19 156.09 114.36 85.8C132.98 54.02 158.71 23.4 194.92 11.75C221.27 3.27 252.37 8.61 267.7 33.66C281.1 55.56 280.4 83.93 275.92 108.32C267.62 153.55 247.83 195.63 237.91 240.46C234.47 256.02 226.08 303.43 233.25 316.87C233.82 317.94 234.7 318.23 235.4 319.04C236.15 318.91 236.83 319.31 237.67 319.02C242.16 317.49 248.46 308.4 251.84 304.75C264.17 291.46 276.4 278.11 288.88 264.96C295.11 258.39 302.02 252.48 308.49 246.16C342.77 212.7 391.07 168.61 435.22 149.85C460.25 139.21 491.95 132.45 517.01 146.7C526.74 152.23 534.53 161.12 537.68 171.97C546.71 203.05 520.87 225.48 496.52 238.81C480.4 247.64 463.03 254.12 446.19 261.39C403.36 279.89 359.92 297.06 318.12 317.86C307.38 323.21 296.54 328.33 286.16 334.38C269.15 344.28 226.94 364.26 225.74 386.07C225.1 397.81 230.97 409.82 235.59 420.31C240.1 430.54 245.52 440.47 252.78 449.03C286.73 489.05 340.11 464.84 377.05 442.85C431.76 410.27 480.32 367.87 528.02 326C563.44 294.9 598.83 263.57 632.31 230.37C641.75 221 651.5 211.79 660.53 202.03C664.33 197.92 667.47 193.26 671.11 189.02C677.36 181.73 683.95 174.76 690.02 167.32C694.91 161.32 699.76 155.31 704.3 149.04C707.49 144.63 710.31 139.43 714.23 135.63C715.38 134.51 716.6 134.18 717.89 133.39C719.69 133.52 721.02 133.25 722.82 133.95C728.32 136.11 749.36 148.54 753.36 152.48C754.51 153.61 754.7 154.78 755.46 156.06C754.03 166.88 741.07 183.38 734.42 192.58C715.21 219.15 693.67 243.92 672.88 269.26C656.65 289.05 638.8 307.44 620.96 325.76C565.52 382.7 504.15 434.98 436.66 477.21C394.57 503.54 340.37 530.42 289.94 532.57C253.83 534.1 220.82 526.1 190.87 505.31C181.94 499.11 173.47 491.98 165.73 484.33C162.21 480.85 159.22 476.47 155.27 473.48C153.72 472.32 152.44 472.34 150.75 471.79C149.38 472.37 148.19 472.43 146.93 473.41C137.29 480.91 122.71 511.5 117.56 523.41C108.86 543.5 101.54 564.07 95.32 585.06C88.53 608 86.42 624.34 74.47 646.05C68.21 657.43 58.72 674.28 47.92 681.69C35.27 690.36 18.4 685.49 12.2 671.49C6.66 658.95 7.54 625.21 9.53 611.25C10.66 603.25 13.26 595.78 15.25 587.99C25.77 546.8 40.61 506.03 65.03 470.82C70.75 462.58 76.79 454.18 83.38 446.61C90.7 438.21 106.78 424.12 110.82 415.19Z",
} as const;

type LogoLoaderProps = {
  /** logo width in px */
  size?: number;
  /** brand color of the ink and the chasing outline */
  color?: string;
  /** small caption under the logo; pass "" to hide it */
  label?: string;
  /** cover the whole screen (page transitions) instead of sitting inline */
  fullscreen?: boolean;
  className?: string;
};

/**
 * Result Room loading state.
 *  - a faint ghost of the logo sits in the background,
 *  - blue ink flows out of the tail of the "e" and fills it,
 *  - a light outline keeps chasing around the shape,
 *  - the ink melts away and the loop starts again.
 *
 * Usage
 *   inline:      <LogoLoader size=96 />
 *   full page:   app/loading.tsx  ->  export { default } from "@/components/brand/logo-loader";
 * Honors prefers-reduced-motion (shows the finished logo, no movement).
 */
export function LogoLoader({
  size = 110,
  color = "currentColor",
  label = "Loading",
  fullscreen = false,
  className,
}: LogoLoaderProps) {
  const root = useRef<SVGSVGElement>(null);
  const dots = useRef<HTMLSpanElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { W, H, OX, OY, FAR, E } = LOGO;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const ctx = gsap.context(() => {
      const reveal = el.querySelector("[data-reveal]");
      const ink = el.querySelector("[data-ink]");
      const chase = el.querySelector(
        "[data-chase]",
      ) as unknown as SVGGeometryElement;
      const len = chase.getTotalLength();

      if (reduce) {
        gsap.set(reveal, { attr: { r: FAR } });
        gsap.set(chase, { opacity: 0 });
        return;
      }

      // light outline chasing around the shape
      const dash = len * 0.16;
      gsap.set(chase, {
        strokeDasharray: `${dash} ${len - dash}`,
        strokeDashoffset: 0,
      });
      gsap.to(chase, {
        strokeDashoffset: -len,
        duration: 2.2,
        ease: "none",
        repeat: -1,
      });

      // ink flows in from the tail, holds, melts away, repeats
      gsap.set(reveal, { attr: { r: 0 } });
      gsap.set(ink, { opacity: 1 });
      gsap
        .timeline({ repeat: -1, repeatDelay: 0.1 })
        .to(reveal, { attr: { r: FAR }, duration: 1.4, ease: "power2.inOut" })
        .to(
          el,
          {
            scale: 1.035,
            duration: 0.35,
            ease: "sine.out",
            transformOrigin: "50% 50%",
          },
          "-=0.2",
        )
        .to(el, { scale: 1, duration: 0.5, ease: "sine.inOut" })
        .to(ink, { opacity: 0, duration: 0.55, ease: "power1.in" }, "+=0.15")
        .set(reveal, { attr: { r: 0 } })
        .set(ink, { opacity: 1 });

      // animated ellipsis on the caption
      if (dots.current) {
        gsap.to(dots.current, {
          keyframes: {
            "0%": { opacity: 0.2 },
            "50%": { opacity: 1 },
            "100%": { opacity: 0.2 },
          },
          duration: 1.2,
          repeat: -1,
          ease: "sine.inOut",
        });
      }
    }, el);

    return () => ctx.revert();
  }, [FAR]);

  const logo = (
    <div
      className={className}
      role="status"
      aria-live="polite"
      aria-label={label || "Loading"}
    >
      <svg
        ref={root}
        viewBox={`0 0 ${W} ${H}`}
        width={size}
        height={(size * H) / W}
        aria-hidden="true"
        className="mx-auto block overflow-visible"
        style={{ color: "rgb(var(--logo-mark))" }}
      >
        <defs>
          <clipPath id={`rev${uid}`}>
            <circle data-reveal cx={OX} cy={OY} r={FAR} />
          </clipPath>
          <clipPath id={`shape${uid}`}>
            <path d={E} />
          </clipPath>
        </defs>

        {/* ghost */}
        <path d={E} fill={color} opacity={0.1} />
        {/* ink */}
        <g data-ink>
          <path d={E} fill={color} clipPath={`url(#rev${uid})`} />
        </g>
        {/* chasing outline */}
        <path
          data-chase
          d={E}
          fill="none"
          stroke={color}
          strokeOpacity={0.55}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {label && (
        <p className="mt-5 text-center text-sm font-medium tracking-wide text-auth-pr/80">
          {label}
          <span ref={dots}>...</span>
        </p>
      )}
    </div>
  );

  if (!fullscreen) return logo;

  return (
    <div className="auth-scope auth-bg fixed inset-0 z-50 grid place-items-center">
      {logo}
    </div>
  );
}

/** Default export = full-screen loader, so `app/loading.tsx` can simply re-export it. */
export default function FullScreenLogoLoader() {
  return <LogoLoader fullscreen size={120} />;
}
