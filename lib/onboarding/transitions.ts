/**
 * Onboarding transition rules. Pure functions: no database, no HTTP, no
 * framework imports, so they are trivial to test and reuse.
 *
 * `onboarding_current_step` is the FURTHEST step the user has reached. The UI
 * lets people go back and re-save an earlier step; that must never move
 * progress backwards, so advancing to a step at or before the stored one is a
 * harmless no-op.
 */
import { AppError } from "@/lib/errors";
import {
  STEP_IDS,
  isStepId,
  stepIndex,
  type OnboardingStepId,
} from "@/lib/onboarding/config";
import {
  validateCountry,
  validateFullName,
  validateUsername,
} from "@/lib/onboarding/validate";

/** The columns the rules need. */
export interface ProfileSnapshot {
  full_name: string | null;
  username: string | null;
  country: string | null;
  onboarding_status: string | null;
  onboarding_current_step: string | null;
}

const LAST = STEP_IDS.length - 1;

export const isCompleted = (p: ProfileSnapshot) => p.onboarding_status === "completed";

/** Index of the furthest step reached; a user who has not advanced yet is on step 0. */
export function currentStepIndex(p: ProfileSnapshot): number {
  return isStepId(p.onboarding_current_step) ? stepIndex(p.onboarding_current_step) : 0;
}

/** First problem with the step-1 fields, or null when they are all valid. */
export function basicsProblem(p: ProfileSnapshot): string | null {
  return (
    validateFullName(p.full_name ?? "") ??
    validateUsername(p.username ?? "") ??
    validateCountry(p.country ?? "")
  );
}

/**
 * Can the user move to `target`?
 *   "advance": write the new step.   "noop": already there or beyond.
 * Throws an AppError when the move is not allowed.
 */
export function evaluateAdvance(
  p: ProfileSnapshot,
  target: OnboardingStepId,
): "advance" | "noop" {
  if (isCompleted(p)) {
    throw new AppError("already_completed", 409, "Onboarding is already completed.");
  }
  const cur = currentStepIndex(p);
  const to = stepIndex(target);

  if (to <= cur) return "noop";
  if (to > cur + 1) {
    throw new AppError(
      "invalid_transition",
      422,
      `You can't skip from "${STEP_IDS[cur]}" to "${target}". Finish the steps in between first.`,
      { from: STEP_IDS[cur], to: target },
    );
  }
  // leaving step 1 requires the basics to be saved and valid
  if (cur === 0) {
    const problem = basicsProblem(p);
    if (problem) {
      throw new AppError(
        "profile_incomplete",
        422,
        "Complete your name, username and country before continuing.",
        { reason: problem },
      );
    }
  }
  return "advance";
}

/**
 * Can onboarding be completed? Policy acceptance is checked separately by the
 * service, because it needs the database.
 */
export function evaluateComplete(p: ProfileSnapshot): "complete" | "already_completed" {
  if (isCompleted(p)) return "already_completed";
  if (currentStepIndex(p) !== LAST) {
    throw new AppError(
      "invalid_transition",
      422,
      "Finish all the onboarding steps before completing setup.",
      { at: STEP_IDS[currentStepIndex(p)], required: STEP_IDS[LAST] },
    );
  }
  const problem = basicsProblem(p);
  if (problem) {
    throw new AppError(
      "profile_incomplete",
      422,
      "Complete your name, username and country before finishing.",
      { reason: problem },
    );
  }
  return "complete";
}
