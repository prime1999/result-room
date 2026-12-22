"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AuthAlert,
  AuthCard,
  AuthField,
  AuthFooterText,
  AuthHeading,
  AuthSubmit,
  authAltLink,
  authLink,
  friendlyAuthError,
} from "@/components/auth/ui";

const EMAIL_KEY = "rr-remember-email";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  // "Remember me" keeps your email filled in on this device.
  useEffect(() => {
    const saved = localStorage.getItem(EMAIL_KEY);
    if (saved) setEmail(saved);
  }, []);

  const handleLogin = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        // Account exists but the email was never verified -> send them to verification.
        if (error.message.toLowerCase().includes("email not confirmed")) {
          router.push(
            `/auth/sign-up-success?email=${encodeURIComponent(email)}`,
          );
          return;
        }
        throw error;
      }
      if (remember) localStorage.setItem(EMAIL_KEY, email);
      else localStorage.removeItem(EMAIL_KEY);
      router.push("/protected");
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
        title="Welcome back"
        subtitle="Get back in to your workspace."
      />
      {error && <AuthAlert>{error}</AuthAlert>}
      <form onSubmit={handleLogin} noValidate={false}>
        <AuthField
          id="email"
          label="Your email"
          type="email"
          autoComplete="email"
          placeholder="you@email.com"
          value={email}
          onChange={setEmail}
          error={!!error}
        />
        <AuthField
          id="password"
          label="Your password"
          type="password"
          autoComplete="current-password"
          placeholder="Your password"
          value={password}
          onChange={setPassword}
          error={!!error}
        />
        <div className="mb-5 mt-1 flex items-center justify-between text-[13px]">
          <label
            htmlFor="remember"
            className="flex cursor-pointer items-center gap-2 text-auth-tx"
          >
            <Checkbox
              id="remember"
              checked={remember}
              onCheckedChange={(v) => setRemember(v === true)}
              className="h-[18px] w-[18px] rounded-md border-auth-bd/20 data-[state=checked]:border-auth-pr data-[state=checked]:bg-auth-pr data-[state=checked]:text-white"
            />
            Remember me
          </label>
          <Link href="/auth/forgot-password" className={authLink}>
            Forgot password?
          </Link>
        </div>
        <AuthSubmit loading={isLoading}>
          {isLoading ? "Logging in..." : "Log in"}
        </AuthSubmit>
      </form>
      <AuthFooterText>
        <p>Already have an account? </p>
        <Link href="/auth/sign-up" className={authAltLink}>
          Sign up instead
        </Link>
      </AuthFooterText>
    </AuthCard>
  );
}
