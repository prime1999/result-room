"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type ComponentType } from "react";
import { CircleX, Clock, MailWarning, ShieldAlert, TriangleAlert, WifiOff } from "lucide-react";
import {
  AuthCard,
  AuthFooterText,
  AuthHeading,
  AuthIcon,
  authButtonClasses,
} from "@/components/auth/ui";

type Kind = {
  icon: ComponentType;
  title: string;
  text: string;
  primary: { label: string; href: string };
  secondary?: { label: string; href: string };
};

const KINDS: Record<string, Kind> = {
  expired: {
    icon: Clock,
    title: "Link expired",
    text: "Reset and verification links last 30 minutes. Request a new one to continue.",
    primary: { label: "Request a new link", href: "/auth/forgot-password" },
    secondary: { label: "Back to log in", href: "/auth/login" },
  },
  credentials: {
    icon: CircleX,
    title: "Invalid credentials",
    text: "Your email or password is incorrect. Check them and try again.",
    primary: { label: "Try again", href: "/auth/login" },
    secondary: { label: "Reset password", href: "/auth/forgot-password" },
  },
  verification: {
    icon: MailWarning,
    title: "Verification failed",
    text: "This link is invalid or was already used. Log in with your email and we will help you send a fresh one.",
    primary: { label: "Log in to resend", href: "/auth/login" },
    secondary: { label: "Create a new account", href: "/auth/sign-up" },
  },
  rate: {
    icon: ShieldAlert,
    title: "Too many attempts",
    text: "For your security we paused this action. Please wait a few minutes and try again.",
    primary: { label: "Back to log in", href: "/auth/login" },
  },
  network: {
    icon: WifiOff,
    title: "No connection",
    text: "We could not reach Result Room. Check your internet connection and retry.",
    primary: { label: "Try again", href: "/auth/login" },
  },
  generic: {
    icon: TriangleAlert,
    title: "Something went wrong",
    text: "An unexpected error occurred. Please try again, and contact support if it keeps happening.",
    primary: { label: "Back to log in", href: "/auth/login" },
    secondary: { label: "Go to home", href: "/" },
  },
};

function classify(raw: string): keyof typeof KINDS {
  const s = raw.toLowerCase();
  if (s.includes("expired")) return "expired";
  if (s.includes("invalid login") || s.includes("credentials")) return "credentials";
  if (s.includes("rate") || s.includes("too many")) return "rate";
  if (s.includes("fetch") || s.includes("network")) return "network";
  if (s.includes("token") || s.includes("otp") || s.includes("verif") || s.includes("invalid"))
    return "verification";
  return "generic";
}

export function AuthErrorView() {
  const params = useSearchParams();
  const [hashRaw, setHashRaw] = useState("");

  // Supabase can also report errors in the URL hash (#error_code=otp_expired...)
  useEffect(() => {
    const h = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    setHashRaw([h.get("error_code"), h.get("error_description")].filter(Boolean).join(" "));
  }, []);

  const raw =
    [params.get("error_code"), params.get("error")].filter(Boolean).join(" ") || hashRaw;
  const kind = KINDS[classify(raw)];
  const Icon = kind.icon;

  return (
    <AuthCard>
      <AuthIcon tone="error">
        <Icon />
      </AuthIcon>
      <AuthHeading center title={kind.title} subtitle={kind.text} />
      <div className="flex flex-col gap-3">
        <Link href={kind.primary.href} className={authButtonClasses.primary}>
          {kind.primary.label}
        </Link>
        {kind.secondary && (
          <Link href={kind.secondary.href} className={authButtonClasses.ghost}>
            {kind.secondary.label}
          </Link>
        )}
      </div>
      {raw && (
        <AuthFooterText>
          <span className="font-mono text-[11px] opacity-80">Code: {raw}</span>
        </AuthFooterText>
      )}
    </AuthCard>
  );
}
