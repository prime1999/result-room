"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LogoLoader } from "@/components/general/logo-loader";
import { useProfile } from "@/Queries/reactQueries/onboarding.queries";
import { authButtonClasses } from "@/components/auth/ui";

/**
 * Wraps the signed-in app. Anyone who has not completed onboarding is sent to
 * /onboarding; everyone else sees the page. While the profile loads we show
 * the Result Room loader instead of flashing protected content.
 */
export function OnboardingGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { data, isPending, isError, error, refetch, isRefetching } = useProfile();
  const needsOnboarding = !!data && data.onboarding_status !== "completed";

  useEffect(() => {
    if (needsOnboarding) router.replace("/onboarding");
  }, [needsOnboarding, router]);

  if (isError) {
    return (
      <div className="mx-auto flex max-w-sm flex-col items-center gap-4 py-24 text-center">
        <p className="font-medium">We couldn&apos;t load your account.</p>
        <p className="text-sm text-muted-foreground">{error?.message}</p>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isRefetching}
          className={authButtonClasses.primary}
        >
          {isRefetching ? "Retrying..." : "Try again"}
        </button>
      </div>
    );
  }

  if (isPending || needsOnboarding) {
    return <LogoLoader fullscreen label={needsOnboarding ? "Setting things up" : "Loading"} />;
  }

  return <>{children}</>;
}
