"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Letters are drawn on a 100-unit cap height, based on the flyer lettering.
const R =
  "M0 0H60C80 0 90 13 90 31C90 45 84 55 72 60L92 100H55L40 68H32V100H0V42H48C53 42 56 39 56 34S53 26 48 26H0Z";
const E =
  "M30 0H90V26H36C31 26 31 40 36 40H82V60H36C31 60 31 74 36 74H90V100H30C10 100 0 87 0 70C0 61 4 54 10 50C4 46 0 39 0 30C0 13 10 0 30 0Z";
const BOLT =
  "M62-2H92V6H84V16H76V28H68V38H84V48H76V56H66V66H56V76H44V86H34V96H24V104H16V92H24V80H30V62H8V52H18V40H28V28H40V18H50V8H62Z";
const U =
  "M0 0H34V62C34 70 39 74 46 74S58 70 58 62V0H92V62C92 86 74 100 46 100S0 86 0 62Z";
const L = "M0 0H34V74H78V100H30C10 100 0 88 0 70Z";
const T = "M0 0H88V28H61V100H27V28H0Z";
const O =
  "M55 0C88 0 110 20 110 50S88 100 55 100S0 80 0 50S22 0 55 0ZM55 28C40 28 34 37 34 50S40 72 55 72S76 63 76 50S70 28 55 28Z";
const M =
  "M0 100V30C0 13 13 0 29.5 0S59 13 59 30V69C59 73 65 73 65 69V30C65 13 78 0 94.5 0S124 13 124 30V100H96.7V29C96.7 26.5 92.8 26.5 92.8 29V74C92.8 89 79 100 62 100S31.5 89 31.5 74V29C31.5 26.5 27.4 26.5 27.4 29V100Z";

// [shape, x position]. The two O's overlap so they link, as on the flyer.
const letters: [string, number][] = [
  [R, 0],
  [E, 100],
  [BOLT, 188],
  [U, 286],
  [L, 386],
  [T, 468],
  [R, 586],
  [O, 682],
  [O, 772],
  [M, 878],
];

/** Solid blue "RESULT ROOM" lettering. Change the colour with `text-*`. */
export function Wordmark({
  className = "text-[#1400E6]",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 -4 1002 108"
      className={`block w-full select-none ${className}`}
      fill="currentColor"
      role="img"
      aria-label="Result Room"
    >
      {letters.map(([d, x], i) => (
        <path
          key={i}
          d={d}
          transform={`translate(${x} 0)`}
          fillRule="evenodd"
        />
      ))}
    </svg>
  );
}

const legal = [
  { label: "Terms of Service", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Cookie Policy", href: "/cookies" },
];

const linkClass =
  "transition-colors hover:text-neutral-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 dark:hover:text-white";

export default function Footer() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia(root);

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from("[data-wordmark]", {
        yPercent: 35,
        opacity: 0,
        ease: "none",
        scrollTrigger: {
          trigger: "[data-wordmark-wrap]",
          start: "top bottom",
          end: "bottom bottom",
          scrub: 0.6,
        },
      });
    });

    return () => mm.revert();
  }, []);

  return (
    <footer
      ref={root}
      className="w-full overflow-hidden px-6 pb-8 pt-12 text-sm text-neutral-500 md:px-12"
    >
      <div data-wordmark-wrap className="mt-10">
        <div data-wordmark>
          <Wordmark />
        </div>
      </div>

      <div className="mt-4 flex flex-col items-center justify-center gap-4 text-xs lgflex-row lgitems-center lgjustify-between">
        <p>©2026 Result Room. All rights reserved.</p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {legal.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className={linkClass}>
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
