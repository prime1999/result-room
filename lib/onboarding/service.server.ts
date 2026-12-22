import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/errors";
import type { OnboardingStepId } from "@/lib/onboarding/config";
import {
  getRequiredPolicies,
  type RequiredPolicy,
} from "@/lib/onboarding/policies.server";
import * as repo from "@/lib/onboarding/repository.server";
import { evaluateAdvance, evaluateComplete } from "@/lib/onboarding/transitions";

/**
 * Onboarding business logic. It knows nothing about HTTP, cookies or Next.js:
 * it receives an already-authenticated `userId` and a database client, so the
 * same functions can back an API route, a server component, a cron job or a
 * future Edge Function. The caller is responsible for authenticating `userId`.
 */

function requiredPolicies(): RequiredPolicy[] {
  try {
    return getRequiredPolicies();
  } catch (e) {
    console.error("[onboarding] policies not configured:", (e as Error).message);
    throw new AppError(
      "policies_not_configured",
      500,
      "Policies aren't available right now. Please try again shortly.",
    );
  }
}

/** Moves the user forward one step (or confirms they are already past it). */
export async function advanceStep(
  db: SupabaseClient,
  userId: string,
  target: OnboardingStepId,
) {
  const profile = await repo.getProfileSnapshot(db, userId);
  if (evaluateAdvance(profile, target) === "noop") {
    return {
      status: profile.onboarding_status,
      currentStep: profile.onboarding_current_step,
      changed: false,
    };
  }
  const saved = await repo.setStep(db, userId, target);
  return { ...saved, changed: true };
}

/** Records acceptance of the currently published policy versions. Idempotent. */
export async function acceptPolicies(db: SupabaseClient, userId: string) {
  const policies = requiredPolicies();
  await repo.insertAcceptances(db, userId, policies, new Date().toISOString());
  return { accepted: policies };
}

/** Completes onboarding once every rule is met, including policy acceptance. */
export async function completeOnboarding(db: SupabaseClient, userId: string) {
  const profile = await repo.getProfileSnapshot(db, userId);
  if (evaluateComplete(profile) === "already_completed") {
    return { status: "completed" as const, alreadyCompleted: true };
  }

  const policies = requiredPolicies();
  const accepted = await repo.getAcceptances(
    db,
    userId,
    policies.map((p) => p.policy_type),
  );
  const missing = policies.filter(
    (p) =>
      !accepted.some(
        (a) => a.policy_type === p.policy_type && a.policy_version === p.policy_version,
      ),
  );
  if (missing.length) {
    throw new AppError(
      "policies_not_accepted",
      422,
      "Accept the latest policies to finish setting up.",
      { missing: missing.map((p) => p.policy_type) },
    );
  }

  await repo.markCompleted(db, userId, new Date().toISOString());
  return { status: "completed" as const, alreadyCompleted: false };
}
