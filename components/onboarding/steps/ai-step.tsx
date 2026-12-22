"use client";

import { useState } from "react";
import { ChoiceGroup, TextAreaField } from "@/components/onboarding/fields";
import { StepFooter, type StepProps } from "@/components/onboarding/step-footer";
import { authButtonClasses } from "@/components/auth/ui";
import {
  useSaveAiStep,
  useSkipAiStep,
} from "@/Queries/reactQueries/onboarding.queries";
import { AI_OPTIONS, LIMITS, type AiOptionKey } from "@/lib/onboarding/config";
import { validateInstructions } from "@/lib/onboarding/validate";

const DEFAULTS: Record<AiOptionKey, string> = {
  tone: "friendly",
  response_length: "balanced",
  coaching_style: "supportive",
};

export function AiStep({ state, next, onDone, onBack }: StepProps) {
  const saved = state.aiPreferences;
  const save = useSaveAiStep();
  const skip = useSkipAiStep();

  const [choices, setChoices] = useState<Record<AiOptionKey, string>>(() => ({
    tone: (saved?.communication_preferences?.tone as string) ?? DEFAULTS.tone,
    response_length:
      (saved?.communication_preferences?.response_length as string) ?? DEFAULTS.response_length,
    coaching_style:
      (saved?.communication_preferences?.coaching_style as string) ?? DEFAULTS.coaching_style,
  }));
  const [instructions, setInstructions] = useState(saved?.personalization_instructions ?? "");
  const [instructionsError, setInstructionsError] = useState<string | null>(null);

  const busy = save.isPending || skip.isPending;

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const err = validateInstructions(instructions);
    setInstructionsError(err);
    if (err) return;
    save.mutate(
      {
        values: {
          personalization_instructions: instructions,
          communication_preferences: { ...saved?.communication_preferences, ...choices },
        },
        next,
      },
      { onSuccess: onDone },
    );
  };

  return (
    <form onSubmit={submit} noValidate>
      {(Object.keys(AI_OPTIONS) as AiOptionKey[]).map((key) => (
        <ChoiceGroup
          key={key}
          label={AI_OPTIONS[key].label}
          value={choices[key]}
          options={AI_OPTIONS[key].choices}
          onChange={(v) => setChoices((c) => ({ ...c, [key]: v }))}
        />
      ))}
      <TextAreaField
        label="Anything else the AI should know?"
        value={instructions}
        onChange={setInstructions}
        maxLength={LIMITS.instructions.max}
        rows={4}
        placeholder="e.g. I work night shifts, so keep plans short."
        error={instructionsError}
        hint="These shape how the AI talks to you. They can't change what it is allowed to do."
      />
      <StepFooter
        error={save.error?.message ?? skip.error?.message}
        pending={save.isPending}
        disabled={skip.isPending}
        label="Save and continue"
        pendingLabel="Saving..."
        onBack={busy ? undefined : onBack}
        extra={
          <button
            type="button"
            disabled={busy}
            onClick={() => skip.mutate({ next }, { onSuccess: onDone })}
            className={`${authButtonClasses.ghost} mt-3`}
          >
            {skip.isPending ? "Skipping..." : "Skip for now"}
          </button>
        }
      />
    </form>
  );
}
