"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CircleCheck, Clock, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  AuthAlert,
  AuthCard,
  AuthField,
  AuthFooterText,
  AuthHeading,
  AuthIcon,
  AuthSubmit,
  PasswordMeter,
  authButtonClasses,
  authAltLink,
  friendlyAuthError,
  isStrongEnough,
} from "@/components/auth/ui";

type Stage = "checking" | "ready" | "expired" | "done";

export function UpdatePasswordForm() {
  const [stage, setStage] = useState<Stage>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  // A valid reset link gives the browser a recovery session. No session = expired/used link.
  useEffect(() => {
    if (/error|otp_expired|access_denied/i.test(window.location.hash)) {
      setStage("expired");
      return;
    }
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) setStage((s) => (s === "done" ? s : "ready"));
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setStage((s) => (s === "done" ? s : "ready"));
      else timer = setTimeout(() => setStage((s) => (s === "checking" ? "expired" : s)), 1500);
    });
    return () => {
      sub.subscription.unsubscribe();
      if (timer) clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (stage !== "done") return;
    const t = setTimeout(() => router.push("/protected"), 2200);
    return () => clearTimeout(t);
  }, [stage, router]);

  const handleUpdate = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setConfirmError(null);
    if (!isStrongEnough(password)) {
      setError("Use at least 8 characters, including a number and a symbol.");
      return;
    }
    if (password !== confirm) {
      setConfirmError("Passwords do not match");
      return;
    }
    setIsLoading(true);
    try {
      const { error } = await createClient().auth.updateUser({ password });
      if (error) throw error;
      setStage("done");
    } catch (err: unknown) {
      setError(friendlyAuthError(err instanceof Error ? err.message : "An error occurred"));
    } finally {
      setIsLoading(false);
    }
  };

  if (stage === "checking") {
    return (
      <div className="flex justify-center py-16 text-auth-mu" role="status" aria-label="Checking link">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (stage === "expired") {
    return (
      <AuthCard>
        <AuthIcon tone="error">
          <Clock />
        </AuthIcon>
        <AuthHeading
          center
          title="Link expired"
          subtitle="Reset links last 30 minutes and work once. Request a new one to continue."
        />
        <div className="flex flex-col gap-3">
          <Link href="/auth/forgot-password" className={authButtonClasses.primary}>
            Request a new link
          </Link>
          <Link href="/auth/login" className={authButtonClasses.ghost}>
            Back to log in
          </Link>
        </div>
      </AuthCard>
    );
  }

  if (stage === "done") {
    return (
      <AuthCard>
        <AuthIcon tone="success">
          <CircleCheck />
        </AuthIcon>
        <AuthHeading
          center
          title="Password updated"
          subtitle="You are all set. Taking you to your programme..."
        />
        <Link href="/protected" className={authButtonClasses.primary}>
          Continue
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard>
      <AuthHeading
        title="Set new password"
        subtitle="Use at least 8 characters with a number and a symbol."
      />
      <form onSubmit={handleUpdate}>
        {error && <AuthAlert>{error}</AuthAlert>}
        <AuthField
          id="password"
          label="New password"
          type="password"
          autoComplete="new-password"
          placeholder="New password"
          value={password}
          onChange={setPassword}
          autoFocus
        />
        <PasswordMeter password={password} />
        <AuthField
          id="confirm-password"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          placeholder="Re-enter password"
          value={confirm}
          onChange={setConfirm}
          error={confirmError}
        />
        <AuthSubmit loading={isLoading}>{isLoading ? "Saving..." : "Reset password"}</AuthSubmit>
      </form>
      <AuthFooterText>
        <Link href="/auth/login" className={authAltLink}>
          Back to log in
        </Link>
      </AuthFooterText>
    </AuthCard>
  );
}
