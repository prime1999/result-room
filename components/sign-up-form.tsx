"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  AuthAlert,
  AuthCard,
  AuthField,
  AuthFooterText,
  AuthHeading,
  AuthSubmit,
  PasswordMeter,
  authAltLink,
  friendlyAuthError,
  isStrongEnough,
} from "@/components/auth/ui";

export function SignUpForm() {
  const params = useSearchParams();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSignUp = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setConfirmError(null);

    if (!isStrongEnough(password)) {
      setError("Use at least 8 characters, including a number and a symbol.");
      return;
    }

    const supabase = createClient();
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/protected`,
        },
      });
      if (error) throw error;
      // Supabase returns a user with no identities when the email is already registered.
      if (data.user && data.user.identities?.length === 0) {
        setError(
          "An account with this email already exists. Try logging in instead.",
        );
        return;
      }
      router.push(`/auth/sign-up-success?email=${encodeURIComponent(email)}`);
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

  return (
    <AuthCard>
      <AuthHeading
        title="Create Workspace account"
        subtitle="Join the programme and turn your goal into daily tasks."
      />
      {error && <AuthAlert>{error}</AuthAlert>}
      <form onSubmit={handleSignUp}>
        <AuthField
          id="email"
          label="Your email"
          type="email"
          autoComplete="email"
          placeholder="you@email.com"
          value={email}
          onChange={setEmail}
        />
        <AuthField
          id="password"
          label="Your password"
          type="password"
          autoComplete="new-password"
          placeholder="Create a password"
          value={password}
          onChange={setPassword}
        />
        <PasswordMeter password={password} />
        {/* <AuthField
          id="repeat-password"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          placeholder="Re-enter password"
          value={repeatPassword}
          onChange={setRepeatPassword}
          error={confirmError}
        /> */}
        <AuthSubmit loading={isLoading}>
          {isLoading ? "Creating account..." : "Create account"}
        </AuthSubmit>
      </form>
      <AuthFooterText>
        <p>Already have an Account? </p>
        <Link href="/auth/login" className={authAltLink}>
          Log in instead
        </Link>
      </AuthFooterText>
    </AuthCard>
  );
}
