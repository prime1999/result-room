"use client";

import Link from "next/link";
import { useState } from "react";
import { KeyRound, MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  AuthAlert,
  AuthCard,
  AuthField,
  AuthFooterText,
  AuthHeading,
  AuthIcon,
  AuthSubmit,
  authButtonClasses,
  authAltLink,
  friendlyAuthError,
  useCooldown,
} from "@/components/auth/ui";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { left, start } = useCooldown(60);

  const send = async () => {
    const supabase = createClient();
    setIsLoading(true);
    setError(null);
    try {
      // This URL must be allowed in your Supabase dashboard (Auth -> URL configuration).
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/update-password`,
      });
      if (error) throw error;
      setSuccess(true);
      start();
    } catch (err: unknown) {
      setError(
        friendlyAuthError(
          err instanceof Error ? err.message : "An error occurred",
        ),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    void send();
  };

  if (success) {
    return (
      <AuthCard>
        <AuthIcon tone="success">
          <MailCheck />
        </AuthIcon>
        <AuthHeading
          center
          title="Check your email"
          subtitle={
            <>
              If an account exists for <b className="text-auth-tx">{email}</b>,
              a reset link is on its way. It expires in 30 minutes.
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
            onClick={send}
            disabled={isLoading || left > 0}
            className={authButtonClasses.ghost}
          >
            {left > 0
              ? `Resend link in ${left}s`
              : isLoading
                ? "Sending..."
                : "Resend link"}
          </button>
        </div>
        <AuthFooterText>
          <Link href="/auth/login" className={authAltLink}>
            Back to log in
          </Link>
        </AuthFooterText>
      </AuthCard>
    );
  }

  return (
    <AuthCard>
      <AuthHeading
        center
        title="Forgot password?"
        subtitle="Enter your email and we will send you a link to reset it."
      />
      <form onSubmit={handleForgotPassword}>
        {error && <AuthAlert>{error}</AuthAlert>}
        <AuthField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@email.com"
          value={email}
          onChange={setEmail}
          autoFocus
        />
        <AuthSubmit loading={isLoading}>
          {isLoading ? "Sending..." : "Send reset link"}
        </AuthSubmit>
      </form>
      <AuthFooterText>
        <Link href="/auth/login" className={authAltLink}>
          Back to log in
        </Link>
      </AuthFooterText>
    </AuthCard>
  );
}
