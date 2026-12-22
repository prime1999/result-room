"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { flashIsland } from "@/components/auth/dynamic-island";
import { notify } from "@/lib/notify";

/* ---------- entrance animation: children rise in with a stagger ---------- */
export function AuthCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.from(el.children, {
        y: 18,
        opacity: 0,
        duration: 0.65,
        stagger: 0.07,
        ease: "power3.out",
        delay: 0.1,
        clearProps: "transform,opacity",
      });
    }, el);
    return () => ctx.revert();
  }, []);
  return (
    <div ref={ref} className={cn("flex flex-col", className)}>
      {children}
    </div>
  );
}

/* ---------- headings ---------- */
export function AuthHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: ReactNode;
  /** kept for backwards compatibility: headings are always centered now */
  center?: boolean;
}) {
  return (
    <div className="mb-7 text-center">
      <h1 className="font-heading text-[24px] font-semibold leading-tight tracking-tight text-auth-tx">
        {title}
      </h1>
      {subtitle && (
        <p className="text-[12px] md:text-[14px] leading-relaxed text-auth-tx/80">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export function AuthIcon({
  children,
  tone = "brand",
}: {
  children: ReactNode;
  tone?: "brand" | "error" | "success";
}) {
  return (
    <div
      className={cn(
        "mx-auto mb-6 grid h-20 w-20 place-items-center rounded-[26px] border [&_svg]:h-9 [&_svg]:w-9",
        tone === "brand" && "border-auth-bd/10 bg-auth-sf text-auth-pr shadow-sm",
        tone === "error" &&
          "border-auth-er/30 bg-auth-eb text-auth-er shadow-sm",
        tone === "success" &&
          "border-auth-ok/30 bg-auth-sf text-auth-ok shadow-sm",
      )}
    >
      {children}
    </div>
  );
}

/* ---------- field ---------- */
export function AuthField({
  id,
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  autoComplete,
  error,
  hint,
  required = true,
  autoFocus,
  labelRight,
  icon,
}: {
  id: string;
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
  error?: string | boolean | null;
  hint?: ReactNode;
  required?: boolean;
  autoFocus?: boolean;
  labelRight?: ReactNode;
  /** leading icon; defaults to a mail / lock icon for email / password fields */
  icon?: ReactNode;
}) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  const leading =
    icon ??
    (type === "email" ? (
      <Mail size={18} />
    ) : isPassword ? (
      <Lock size={18} />
    ) : (
      <User size={18} />
    ));
  return (
    <div className="mb-4">
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-medium text-auth-mu">
          {label}
        </label>
        {labelRight}
      </div>
      <div className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-auth-mu"
        >
          {leading}
        </span>
        <input
          id={id}
          name={id}
          type={isPassword && show ? "text" : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          autoFocus={autoFocus}
          aria-invalid={error ? true : undefined}
          className={cn(
            "h-10 w-full rounded-xl border bg-auth-sf/90 dark:bg-white/[0.06] pl-11 pr-4 text-[14px] text-auth-tx outline-none transition",
            "placeholder:text-auth-mu focus:border-auth-pr focus:ring-4 focus:ring-auth-pr/20",
            error ? "border-auth-er" : "border-auth-bd/15",
            isPassword && "pr-12",
          )}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-auth-mu transition hover:text-auth-tx"
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {typeof error === "string" && error && (
        <p className="mt-1.5 text-xs text-auth-er">{error}</p>
      )}
      {hint && !error && (
        <div className="mt-1.5 text-xs text-auth-mu">{hint}</div>
      )}
    </div>
  );
}

/* ---------- buttons / alerts ---------- */
const pill =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold transition active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60";

export function AuthSubmit({
  loading,
  children,
  disabled,
}: {
  loading?: boolean;
  children: ReactNode;
  disabled?: boolean;
}) {
  // mirror the loading state in the mobile dynamic island
  useEffect(() => {
    if (loading) flashIsland("Please wait...");
  }, [loading]);
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      className={cn(
        pill,
        "mt-2 bg-gradient-to-br from-[#6f9cff] to-[#1a3fc2] text-white shadow-lg shadow-blue-700/20 hover:brightness-110",
      )}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export const authButtonClasses = {
  primary: cn(
    pill,
    "bg-gradient-to-br from-[#6f9cff] to-[#1a3fc2] text-white shadow-lg shadow-blue-700/20 hover:brightness-110",
  ),
  ghost: cn(
    pill,
    "border border-auth-bd/15 bg-auth-sf text-auth-tx hover:bg-auth-pr/10 dark:bg-white/[0.06] dark:backdrop-blur-md",
  ),
};

/**
 * Form error. Plain-text messages are shown as an error alert at the top of the
 * screen (see lib/notify); anything richer falls back to the inline banner.
 */
export function AuthAlert({ children }: { children: ReactNode }) {
  const message = typeof children === "string" ? children : null;
  useEffect(() => {
    if (message) notify.error({ title: "Couldn't complete that", description: message });
    else flashIsland("Check your details");
  }, [message]);
  if (message) return null;
  return (
    <div
      role="alert"
      className="mb-4 flex items-start gap-2.5 rounded-xl border border-auth-er/50 bg-auth-eb/70 px-3.5 py-3 text-[13px] text-auth-er"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

export function AuthFooterText({ children }: { children: ReactNode }) {
  return (
    <span className="flex items-center justify-center gap-2 mt-5 text-center text-[13px] text-auth-mu">
      {children}
    </span>
  );
}

/* "or continue with email" divider */
export function AuthDivider({
  children = "continue with email",
}: {
  children?: ReactNode;
}) {
  return (
    <div
      className="my-5 flex items-center gap-4 text-sm text-auth-mu"
      role="separator"
    >
      <span className="h-px flex-1 bg-auth-bd/15" />
      {children}
      <span className="h-px flex-1 bg-auth-bd/15" />
    </div>
  );
}

export const authLink =
  "font-semibold text-auth-pr underline-offset-4 hover:underline";

/** quiet text link used under the form ("Sign-in instead") */
export const authAltLink =
  "font-medium text-auth-mu underline-offset-4 transition hover:text-auth-tx hover:underline";

/* ---------- password strength ---------- */
export function passwordChecks(pw: string) {
  return {
    length: pw.length >= 8,
    number: /\d/.test(pw),
    symbol: /[^A-Za-z0-9]/.test(pw),
    mixed: /[a-z]/.test(pw) && /[A-Z]/.test(pw),
  };
}

export function PasswordMeter({ password }: { password: string }) {
  const c = passwordChecks(password);
  const score = Object.values(c).filter(Boolean).length;
  const label = ["Too weak", "Weak", "Fair", "Good", "Strong password"][
    password ? score : 0
  ];
  const rules: [boolean, string][] = [
    [c.length, "8+ characters"],
    [c.number, "a number"],
    [c.symbol, "a symbol"],
    [c.mixed, "upper & lowercase"],
  ];
  return (
    <div className="-mt-1 mb-4" aria-live="polite">
      <div className="flex gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-1 flex-1 rounded-full bg-auth-bd/20">
            <div
              className={cn(
                "h-full rounded-full bg-auth-pr transition-all duration-500",
                password && i < score ? "w-full" : "w-0",
                score === 4 && "bg-auth-ok",
              )}
            />
          </div>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-auth-mu">
        {password ? label : "Use 8+ characters with a number and a symbol"}
      </p>
      {password && score < 4 && (
        <p className="mt-0.5 text-[11px] text-auth-mu">
          Add:{" "}
          {rules
            .filter(([ok]) => !ok)
            .map(([, t]) => t)
            .join(", ")}
        </p>
      )}
    </div>
  );
}

export function isStrongEnough(pw: string) {
  const c = passwordChecks(pw);
  return c.length && c.number && c.symbol;
}

/* ---------- resend cooldown ---------- */
/**
 * Countdown for "resend" buttons. It counts down from a timestamp, not a tick count,
 * so it stays correct when a tab is throttled in the background.
 *
 * With a `storageKey` the end time is kept in sessionStorage, so a refresh or
 * coming back to the page does not reset (or skip) the wait.
 * With `autoStart`, the first visit starts the countdown (the email was just sent)
 * and later visits only restore it.
 */
export function useCooldown(
  seconds = 60,
  options: { storageKey?: string; autoStart?: boolean } = {},
) {
  const { storageKey, autoStart = false } = options;
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [left, setLeft] = useState(0);

  const save = (value: number) => {
    if (!storageKey) return;
    try {
      sessionStorage.setItem(storageKey, String(value));
    } catch {
      // storage can be blocked, the countdown still works in memory
    }
  };

  const start = (customSeconds?: number) => {
    const end = Date.now() + (customSeconds ?? seconds) * 1000;
    setEndsAt(end);
    setLeft(Math.ceil((end - Date.now()) / 1000));
    save(end);
  };

  // restore after a refresh, or start on the first visit
  useEffect(() => {
    let stored: number | null = null;
    if (storageKey) {
      try {
        const raw = sessionStorage.getItem(storageKey);
        if (raw) stored = Number(raw);
      } catch {
        // ignore
      }
    }
    if (stored && Number.isFinite(stored)) {
      setEndsAt(stored);
      setLeft(Math.max(0, Math.ceil((stored - Date.now()) / 1000)));
    } else if (autoStart) {
      start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  useEffect(() => {
    if (endsAt === null) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setLeft(remaining);
      if (remaining <= 0) clearInterval(id);
    };
    const id = setInterval(tick, 500);
    tick();
    return () => clearInterval(id);
  }, [endsAt]);

  return { left, start };
}

/** Supabase says "you can only request this after 49 seconds". Returns 49, or null. */
export function secondsFromRateLimit(message: string): number | null {
  const m = message.match(/after (\d+) seconds?/i);
  return m ? Number(m[1]) : null;
}

/* ---------- friendly error text ---------- */
export function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials"))
    return "Email or password is incorrect.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Too many attempts. Please wait a few minutes and try again.";
  if (m.includes("failed to fetch") || m.includes("network"))
    return "No connection. Check your internet and try again.";
  if (m.includes("already registered") || m.includes("already exists"))
    return "An account with this email already exists.";
  if (m.includes("same password"))
    return "Your new password must be different from the old one.";
  if (m.includes("password") && m.includes("characters"))
    return "Password must be at least 8 characters.";
  return message;
}
