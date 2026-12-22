/**
 * Request payload validation for the onboarding API. Strict: the body must be
 * a JSON object with exactly the expected keys. Failures throw a 400 AppError
 * with per-field messages in `details.fields`.
 */
import { AppError } from "@/lib/errors";
import { STEP_IDS, isStepId, type OnboardingStepId } from "@/lib/onboarding/config";

function invalid(fields: Record<string, string>): never {
  throw new AppError("validation_error", 400, "The request is not valid.", { fields });
}

/** Ensures `raw` is a plain object whose keys are all in `allowed`. */
function objectWith(raw: unknown, allowed: string[]): Record<string, unknown> {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    invalid({ body: "Send a JSON object." });
  }
  const obj = raw as Record<string, unknown>;
  const extra = Object.keys(obj).filter((k) => !allowed.includes(k));
  if (extra.length) {
    invalid(Object.fromEntries(extra.map((k) => [k, "Unknown field."])));
  }
  return obj;
}

/** POST /api/onboarding/step   { "step": "about" } */
export function parseAdvanceStep(raw: unknown): { step: OnboardingStepId } {
  const body = objectWith(raw, ["step"]);
  if (!isStepId(body.step)) {
    invalid({ step: `Must be one of: ${STEP_IDS.join(", ")}.` });
  }
  return { step: body.step };
}

/** POST /api/onboarding/policies   { "accepted": true } */
export function parseAcceptPolicies(raw: unknown): { accepted: true } {
  const body = objectWith(raw, ["accepted"]);
  if (body.accepted !== true) invalid({ accepted: "Must be true." });
  return { accepted: true };
}

/** POST /api/onboarding/complete   {} (no fields) */
export function parseComplete(raw: unknown): Record<string, never> {
  objectWith(raw, []);
  return {};
}
