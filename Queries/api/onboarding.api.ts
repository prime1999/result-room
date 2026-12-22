/**
 * Browser wrappers for the onboarding API routes (app/api/onboarding/*).
 * They only send what the server needs (a step id, an acceptance flag): the
 * user is identified by the session cookie, never by anything sent here.
 */
import type { OnboardingStepId } from "@/lib/onboarding/config";

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

interface Envelope<T> {
  ok: boolean;
  data?: T;
  error?: { code?: string; message?: string };
}

export async function post<T>(url: string, body: unknown = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiRequestError("Check your internet connection and try again.", 0, "network_error");
  }

  let payload: Envelope<T> | null = null;
  try {
    payload = (await res.json()) as Envelope<T>;
  } catch {
    /* non-JSON response */
  }

  if (res.ok && payload?.ok) return payload.data as T;

  if (res.status === 401) {
    throw new ApiRequestError("Your session has expired. Please log in again.", 401, "unauthenticated");
  }
  throw new ApiRequestError(
    payload?.error?.message ?? "Something went wrong. Please try again.",
    res.status,
    payload?.error?.code,
  );
}

export interface StepResult {
  status: string | null;
  currentStep: string | null;
  changed: boolean;
}

export const advanceOnboardingStep = (step: OnboardingStepId) =>
  post<StepResult>("/api/onboarding/step", { step });

export const acceptPolicies = () =>
  post<{ accepted: { policy_type: string; policy_version: string }[] }>(
    "/api/onboarding/policies",
    { accepted: true },
  );

export const completeOnboarding = () =>
  post<{ status: "completed"; alreadyCompleted: boolean }>("/api/onboarding/complete");
