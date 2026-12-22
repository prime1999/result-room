"use client";

import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  StepFooter,
  type StepProps,
} from "@/components/onboarding/step-footer";
import { useFinishOnboarding } from "@/Queries/reactQueries/onboarding.queries";
import { POLICY_DOCS } from "@/lib/onboarding/config";

export function AgreementsStep({ state, onDone, onBack }: StepProps) {
  const finish = useFinishOnboarding();
  const [accepted, setAccepted] = useState(false);
  const { profile } = state;

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!accepted) return;
    finish.mutate(undefined, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit}>
      <div className="mb-5 rounded-2xl border border-auth-bd/10 bg-auth-sf/80 p-4 text-[13px] text-auth-mu">
        <p className="font-medium text-auth-tx">{profile.full_name}</p>
        <p>@{profile.username}</p>
        {profile.country && <p>{profile.country}</p>}
      </div>

      <label
        htmlFor="accept-policies"
        className="mb-5 flex cursor-pointer items-start gap-3 text-[13px] leading-relaxed text-auth-tx"
      >
        <Checkbox
          id="accept-policies"
          checked={accepted}
          onCheckedChange={(v) => setAccepted(v === true)}
          disabled={finish.isPending}
          className="mt-0.5 h-[18px] w-[18px] shrink-0 rounded-md border-auth-bd/20 data-[state=checked]:border-auth-pr data-[state=checked]:bg-auth-pr data-[state=checked]:text-white"
        />
        <span>
          I have read and agree to the{" "}
          {POLICY_DOCS.map((p, i) => (
            <span key={p.type}>
              {i > 0 && (i === POLICY_DOCS.length - 1 ? " and " : ", ")}
              {p.href ? (
                <a
                  href={p.href}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-auth-pr underline-offset-4 hover:underline"
                >
                  {p.label}
                </a>
              ) : (
                <span className="font-semibold">{p.label}</span>
              )}
            </span>
          ))}
          .
        </span>
      </label>

      <StepFooter
        error={finish.error?.message}
        pending={finish.isPending}
        disabled={!accepted}
        label="Finish setup"
        pendingLabel="Finishing setup..."
        onBack={onBack}
      />
    </form>
  );
}
