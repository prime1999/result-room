"use client";

import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { AuthAlert, AuthSubmit, authAltLink } from "@/components/auth/ui";
import { cn } from "@/lib/utils";
import type { OnboardingStepId } from "@/lib/onboarding/config";
import type { OnboardingState } from "@/lib/onboarding/types";

/** Props every step receives from the flow. */
export interface StepProps {
  state: OnboardingState;
  /** the step that follows this one */
  next: OnboardingStepId;
  /** called once the step has been saved */
  onDone: () => void;
  /** undefined on the first step */
  onBack?: () => void;
}

/** Error banner + primary action + optional extras + back link. */
export function StepFooter({
  error,
  pending,
  label,
  pendingLabel,
  onBack,
  disabled,
  extra,
}: {
  error?: string | null;
  pending: boolean;
  label: string;
  pendingLabel: string;
  onBack?: () => void;
  disabled?: boolean;
  extra?: ReactNode;
}) {
  return (
    <>
      {error && <AuthAlert>{error}</AuthAlert>}
      <AuthSubmit loading={pending} disabled={disabled}>
        {pending ? pendingLabel : label}
      </AuthSubmit>
      {extra}
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          disabled={pending}
          className={cn(
            authAltLink,
            "mx-auto mt-4 inline-flex items-center gap-1.5 text-[13px] disabled:pointer-events-none disabled:opacity-50",
          )}
        >
          <ArrowLeft size={14} />
          Back
        </button>
      )}
    </>
  );
}
