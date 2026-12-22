"use client";

import Link from "next/link";
import { AnimatedLogo } from "@/components/brand/animated-logo";
import { cn } from "@/lib/utils";

type LogoProps = {
  /** width of the mark in px; the text scales with it */
  size?: number;
  /** show the "Result Room" text next to the mark */
  showText?: boolean;
  className?: string;
};

const Logo = ({ size = 50, showText = true, className }: LogoProps) => {
  return (
    <Link
      href="/"
      className={cn("flex items-center", className)}
      style={{ gap: size * 0.12 }}
    >
      <AnimatedLogo
        size={size}
        color="rgb(var(--logo-mark, 7 1 123))"
        glow="47,107,255"
        className="drop-shadow-[0_4px_16px_rgba(9,7,215,0.3)]"
      />
      {showText && (
        <span
          className="font-heading font-semibold tracking-tight flex flex-col text-[rgb(var(--logo-mark,7_1_123))]"
          style={{ fontSize: size * 0.4, lineHeight: 1.1 }}
        >
          <span>Result</span>
          <span style={{ marginTop: -size * 0.04 }}>Room</span>
        </span>
      )}
    </Link>
  );
};

export default Logo;
