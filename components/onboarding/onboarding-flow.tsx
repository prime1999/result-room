"use client";

import { useEffect, useState, type ComponentType } from "react";
import { useRouter } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { LogoLoader } from "@/components/general/logo-loader";
import {
  AuthCard,
  AuthHeading,
  AuthIcon,
  authButtonClasses,
} from "@/components/auth/ui";
import { StepSkeleton } from "@/components/onboarding/fields";
import type { StepProps } from "@/components/onboarding/step-footer";
import { BasicsStep } from "@/components/onboarding/steps/basics-step";
import { AboutStep } from "@/components/onboarding/steps/about-step";
import { PreferencesStep } from "@/components/onboarding/steps/preferences-step";
import { AiStep } from "@/components/onboarding/steps/ai-step";
import { AgreementsStep } from "@/components/onboarding/steps/agreements-step";
import { useOnboardingState } from "@/Queries/reactQueries/onboarding.queries";
import { flashIsland } from "@/components/auth/dynamic-island";
import {
  ONBOARDING_STEPS,
  STEP_IDS,
  resolveStartStep,
  stepIndex,
  type OnboardingStepId,
} from "@/lib/onboarding/config";
import { cn } from "@/lib/utils";

const STEP_COMPONENTS: Record<OnboardingStepId, ComponentType<StepProps>> = {
  basics: BasicsStep,
  about: AboutStep,
  preferences: PreferencesStep,
  ai: AiStep,
  agreements: AgreementsStep,
};

function Progress({ index }: { index: number }) {
  return (
    <div className="mb-6" aria-label={`Step ${index + 1} of ${STEP_IDS.length}`}>
      <div className="flex gap-1.5">
        {STEP_IDS.map((id, i) => (
          <span
            key={id}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors duration-500",
              i <= index ? "bg-auth-pr" : "bg-auth-bd/15",
            )}
          />
        ))}
      </div>
      <p className="mt-2 text-center text-xs text-auth-mu">
        Step {index + 1} of {STEP_IDS.length}
      </p>
    </div>
  );
}

export function OnboardingFlow() {
  const router = useRouter();
  const { data, isPending, isError, error, refetch, isRefetching } = useOnboardingState();
  const [step, setStep] = useState<OnboardingStepId | null>(null);

  const completed = data?.profile.onboarding_status === "completed";

  // pick up where the user left off
  useEffect(() => {
    if (data && step === null && !completed) {
      setStep(resolveStartStep(data.profile.onboarding_current_step));
    }
  }, [data, step, completed]);

  // already finished (or just finished): head to the workspace
  useEffect(() => {
    if (completed) router.replace("/payment");
  }, [completed, router]);

  // mirror the step in the mobile dynamic island
  useEffect(() => {
    if (step) flashIsland(ONBOARDING_STEPS[stepIndex(step)].island);
  }, [step]);

  if (completed) {
    return <LogoLoader fullscreen label="Taking you to payment" />;
  }

  if (isError) {
    return (
      <AuthCard>
        <AuthIcon tone="error">
          <TriangleAlert />
        </AuthIcon>
        <AuthHeading
          title="We couldn't load your setup"
          subtitle={error?.message || "Check your connection and try again."}
        />
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isRefetching}
          className={authButtonClasses.primary}
        >
          {isRefetching ? "Retrying..." : "Try again"}
        </button>
      </AuthCard>
    );
  }

  if (isPending || !data || step === null) return <StepSkeleton fields={4} />;

  const index = stepIndex(step);
  const meta = ONBOARDING_STEPS[index];
  const Step = STEP_COMPONENTS[step];
  const nextId = STEP_IDS[Math.min(index + 1, STEP_IDS.length - 1)];

  return (
    // key remounts the card on every step so the entrance animation replays
    <AuthCard key={step}>
      <Progress index={index} />
      <AuthHeading title={meta.title} subtitle={meta.subtitle} />
      <Step
        state={data}
        next={nextId}
        onDone={() => setStep(nextId)}
        onBack={index > 0 ? () => setStep(STEP_IDS[index - 1]) : undefined}
      />
    </AuthCard>
  );
}
