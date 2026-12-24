"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import gsap from "gsap";

type RixBubbleProps = {
  /** Width: a number (px) or any CSS length such as "40vw" or "12rem". */
  size?: number | string;
  /** 1 = normal, 2 = twice as fast, 0.5 = half speed. */
  speed?: number;
  src?: string;
  /** Tailwind classes for the outer element: sizing, spacing, position, effects. */
  className?: string;
};

export default function RixBubble({
  size,
  speed = 1,
  src = "/icons/rix.png",
  className = "",
}: RixBubbleProps) {
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const shine = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia(root);

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // The tail's tip is the anchor, so the bubble squashes like jelly.
      gsap.set(body.current, { transformOrigin: "50% 100%" });

      gsap
        .timeline({ repeat: -1, repeatDelay: 0.6 })
        // crouch
        .to(body.current, {
          scaleX: 1.1,
          scaleY: 0.88,
          duration: 0.18,
          ease: "power2.out",
        })
        // jump
        .to(body.current, {
          yPercent: -14,
          scaleX: 0.92,
          scaleY: 1.1,
          duration: 0.32,
          ease: "power2.out",
        })
        // fall
        .to(body.current, {
          yPercent: 0,
          scaleX: 0.97,
          scaleY: 1.04,
          duration: 0.26,
          ease: "power2.in",
        })
        // splat
        .to(body.current, { scaleX: 1.12, scaleY: 0.86, duration: 0.1 })
        // settle
        .to(body.current, {
          scaleX: 1,
          scaleY: 1,
          duration: 0.9,
          ease: "elastic.out(1.2, 0.3)",
        })
        // wobble
        .to(
          body.current,
          { rotation: 6, skewX: -4, duration: 0.14, ease: "sine.out" },
          "-=0.45",
        )
        .to(body.current, {
          rotation: 0,
          skewX: 0,
          duration: 1,
          ease: "elastic.out(1.4, 0.25)",
        })
        .timeScale(speed);

      gsap
        .timeline({ repeat: -1, repeatDelay: 1.4 })
        .fromTo(
          shine.current,
          { xPercent: -100 },
          { xPercent: 100, duration: 1.1, ease: "power1.inOut" },
        )
        .timeScale(speed);
    });

    return () => mm.revert();
  }, [speed]);

  // Keeps the shine inside the bubble's shape.
  const mask: React.CSSProperties = {
    maskImage: `url(${src})`,
    WebkitMaskImage: `url(${src})`,
    maskSize: "100% 100%",
    WebkitMaskSize: "100% 100%",
  };

  return (
    <div
      ref={root}
      // :where() has zero specificity, so your classes always win over these defaults.
      className={`[:where(&)]:inline-block [:where(&)]:w-[300px] [:where(&)]:max-w-full ${className}`}
      style={size === undefined ? undefined : { width: size }}
    >
      <div ref={body} className="relative will-change-transform">
        <Image
          src={src}
          alt="Rix"
          width={1200}
          height={806}
          priority
          className="block h-auto w-full select-none"
          draggable={false}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={mask}
        >
          <div
            ref={shine}
            className="absolute inset-0 -translate-x-full"
            style={{
              background:
                "linear-gradient(110deg, transparent 35%, rgba(255,255,255,0.65) 48%, rgba(255,255,255,0.2) 55%, transparent 65%)",
            }}
          />
        </div>
      </div>
    </div>
  );
}
