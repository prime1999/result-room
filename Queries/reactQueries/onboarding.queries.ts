"use client";

/**
 * React Query hooks for onboarding. Components only import from here; the
 * browser Supabase calls live in `Queries/supabase/onboarding.action.ts` and the
 * privileged operations (step, policies, completion) in the API routes, reached
 * through `Queries/api/onboarding.api.ts`.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchOnboardingState,
  fetchProfile,
  saveAbout,
  saveAiPreferences,
  saveBasics,
  savePreferences,
} from "@/Queries/supabase/onboarding.action";
import {
  acceptPolicies,
  advanceOnboardingStep,
  completeOnboarding,
} from "@/Queries/api/onboarding.api";
import type { OnboardingStepId } from "@/lib/onboarding/config";
import type {
  AboutInput,
  AiPreferencesInput,
  BasicsInput,
  OnboardingState,
  PreferencesInput,
  UserProfile,
} from "@/lib/onboarding/types";

export const onboardingKeys = {
  all: ["onboarding"] as const,
  state: ["onboarding", "state"] as const,
  profile: ["profile"] as const,
};

/* ---------------- queries ---------------- */

/** The profile only: used by the gate that decides whether onboarding is needed. */
export function useProfile() {
  return useQuery({
    queryKey: onboardingKeys.profile,
    queryFn: fetchProfile,
    staleTime: 60_000,
  });
}

/** Profile + preferences + AI preferences, to prefill every step. */
export function useOnboardingState() {
  return useQuery({
    queryKey: onboardingKeys.state,
    queryFn: fetchOnboardingState,
    // the flow keeps its own copy via mutation results; no background refetch mid-form
    staleTime: Infinity,
    refetchOnMount: "always",
  });
}

/* ---------------- cache helpers ---------------- */

function useStateCache() {
  const qc = useQueryClient();
  const patch = (fn: (s: OnboardingState) => OnboardingState) =>
    qc.setQueryData<OnboardingState>(onboardingKeys.state, (s) =>
      s ? fn(s) : s,
    );
  const patchProfile = (profile: UserProfile) => {
    patch((s) => ({ ...s, profile }));
    qc.setQueryData(onboardingKeys.profile, profile);
  };
  return { qc, patch, patchProfile };
}

/** After the data is saved, record progress (server) and mirror it in the cache. */
async function advance(step: OnboardingStepId) {
  await advanceOnboardingStep(step);
}

function mirrorStep(
  s: OnboardingState,
  step: OnboardingStepId,
): OnboardingState {
  return {
    ...s,
    profile: {
      ...s.profile,
      onboarding_status: "in_progress",
      onboarding_current_step: step,
    },
  };
}

/* ---------------- step mutations ---------------- */

export function useSaveBasicsStep() {
  const { patch, patchProfile } = useStateCache();
  return useMutation({
    mutationFn: async ({
      values,
      next,
    }: {
      values: BasicsInput;
      next: OnboardingStepId;
    }) => {
      const profile = await saveBasics(values);
      await advance(next);
      return { profile, next };
    },
    onSuccess: ({ profile, next }) => {
      patchProfile(profile);
      patch((s) => mirrorStep(s, next));
    },
  });
}

export function useSaveAboutStep() {
  const { patch, patchProfile } = useStateCache();
  return useMutation({
    mutationFn: async ({
      values,
      next,
    }: {
      values: AboutInput;
      next: OnboardingStepId;
    }) => {
      const profile = await saveAbout(values);
      await advance(next);
      return { profile, next };
    },
    onSuccess: ({ profile, next }) => {
      patchProfile(profile);
      patch((s) => mirrorStep(s, next));
    },
  });
}

export function useSavePreferencesStep() {
  const { patch } = useStateCache();
  return useMutation({
    mutationFn: async ({
      values,
      next,
    }: {
      values: PreferencesInput;
      next: OnboardingStepId;
    }) => {
      const preferences = await savePreferences(values);
      await advance(next);
      return { preferences, next };
    },
    onSuccess: ({ preferences, next }) =>
      patch((s) => mirrorStep({ ...s, preferences }, next)),
  });
}

/** Saves AI settings (creating the row) and moves on. */
export function useSaveAiStep() {
  const { patch } = useStateCache();
  return useMutation({
    mutationFn: async ({
      values,
      next,
    }: {
      values: AiPreferencesInput;
      next: OnboardingStepId;
    }) => {
      const aiPreferences = await saveAiPreferences(values);
      await advance(next);
      return { aiPreferences, next };
    },
    onSuccess: ({ aiPreferences, next }) =>
      patch((s) => mirrorStep({ ...s, aiPreferences }, next)),
  });
}

/** Skipping AI personalization only advances the step: no row is created. */
export function useSkipAiStep() {
  const { patch } = useStateCache();
  return useMutation({
    mutationFn: async ({ next }: { next: OnboardingStepId }) => {
      await advance(next);
      return { next };
    },
    onSuccess: ({ next }) => patch((s) => mirrorStep(s, next)),
  });
}

/** Accepts the policies, then completes onboarding (both enforced server-side). */
export function useFinishOnboarding() {
  const { qc, patch } = useStateCache();
  return useMutation({
    mutationFn: async () => {
      await acceptPolicies();
      await completeOnboarding();
    },
    onSuccess: async () => {
      const done = new Date().toISOString();
      const markDone = (p: UserProfile): UserProfile => ({
        ...p,
        onboarding_status: "completed",
        onboarding_completed_at: p.onboarding_completed_at ?? done,
      });
      patch((s) => ({ ...s, profile: markDone(s.profile) }));
      qc.setQueryData<UserProfile>(onboardingKeys.profile, (p) =>
        p ? markDone(p) : p,
      );
      // pull the authoritative rows so the gate never reads stale data
      await qc.invalidateQueries({ queryKey: onboardingKeys.all });
      await qc.invalidateQueries({ queryKey: onboardingKeys.profile });
    },
  });
}
