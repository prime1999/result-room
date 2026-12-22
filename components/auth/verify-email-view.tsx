"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  AuthAlert,
  AuthCard,
  AuthFooterText,
  AuthHeading,
  AuthIcon,
  authButtonClasses,
  authAltLink,
  friendlyAuthError,
  secondsFromRateLimit,
  useCooldown,
} from "@/components/auth/ui";
import { notify } from "@/lib/notify";

export function VerifyEmailView() {
  const email = useSearchParams().get("email") ?? "";
  // the first email was just sent by sign up, so the countdown starts on the first visit.
  // It is stored per email, so refreshing this page does not reset or skip the wait.
  const { left, start } = useCooldown(60, {
    storageKey: email ? `rr:resend:${email.toLowerCase()}` : undefined,
    autoStart: true,
  });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resend = async () => {
    if (!email || left > 0) return;
    setSending(true);
    setError(null);
    const { error } = await createClient().auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${window.location.origin}/protected` },
    });
    setSending(false);
    if (error) {
      // Supabase allows one email per user per 60 seconds. If it says "wait N seconds",
      // show that exact countdown instead of an error.
      const wait = secondsFromRateLimit(error.message);
      if (wait) {
        start(wait);
        return;
      }
      setError(friendlyAuthError(error.message));
      return;
    }
    notify.success({
      title: "Email sent",
      description: "A new verification email is on its way.",
    });
    start();
  };

  return (
    <AuthCard>
      <AuthIcon>
        <Mail />
      </AuthIcon>
      <AuthHeading
        center
        title="Verify your email"
        subtitle={
          <>
            We sent a link to{" "}
            {email ? <b className="text-auth-tx">{email}</b> : "your email address"}. Open it to
            activate your account. The link expires in 30 minutes.
          </>
        }
      />
      {error && <AuthAlert>{error}</AuthAlert>}
      <div className="flex flex-col gap-3">
        <a href="mailto:" className={authButtonClasses.primary}>
          Open email app
        </a>
        <button
          type="button"
          onClick={resend}
          disabled={!email || sending || left > 0}
          className={authButtonClasses.ghost}
        >
          {sending ? "Sending..." : left > 0 ? `Resend email in ${left}s` : "Resend email"}
        </button>
      </div>
      <AuthFooterText>
        Wrong address?{" "}
        <Link
          href={`/auth/sign-up${email ? `?email=${encodeURIComponent(email)}` : ""}`}
          className={authAltLink}
        >
          Change email
        </Link>
      </AuthFooterText>
    </AuthCard>
  );
}
