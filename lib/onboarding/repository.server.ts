import "server-only";
import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/errors";
import type { OnboardingStepId } from "@/lib/onboarding/config";
import type { ProfileSnapshot } from "@/lib/onboarding/transitions";
import type { RequiredPolicy } from "@/lib/onboarding/policies.server";

/**
 * All database access for the privileged onboarding operations. Every function
 * takes the Supabase client as an argument, so callers decide which role it
 * runs as. In this app that is the service-role client, because clients may not
 * write these columns themselves.
 *
 * No business rules live here: only queries and error translation.
 */

const PROFILE_COLUMNS =
  "full_name, username, country, onboarding_status, onboarding_current_step";

/** Logs the real database error and throws a safe, generic one. */
function fail(context: string, error: PostgrestError): never {
  // 42501 = insufficient_privilege: a missing GRANT, not an RLS rejection.
  const denied = error.code === "42501";
  console.error(
    `[onboarding] ${context} failed: ${error.message} (code ${error.code})` +
      (denied
        ? " | The database role used by the server client has no privilege on this table." +
          " Check SUPABASE_SERVICE_ROLE_KEY is the service_role key and that service_role has the" +
          " GRANTs listed in ONBOARDING.md."
        : ""),
  );
  throw new AppError(
    denied ? "database_permission_denied" : "database_error",
    500,
    denied
      ? "The server isn't allowed to save your progress. Please contact support."
      : "We couldn't save your progress. Please try again.",
  );
}

export async function getProfileSnapshot(
  db: SupabaseClient,
  userId: string,
): Promise<ProfileSnapshot> {
  const { data, error } = await db
    .from("user_profiles")
    .select(PROFILE_COLUMNS)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) fail("read profile", error);
  if (!data) throw new AppError("profile_not_found", 404, "We couldn't find your profile.");
  return data as ProfileSnapshot;
}

/** Marks onboarding in progress at `step`. Never touches a completed profile. */
export async function setStep(
  db: SupabaseClient,
  userId: string,
  step: OnboardingStepId,
): Promise<{ status: string; currentStep: string }> {
  const { data, error } = await db
    .from("user_profiles")
    .update({ onboarding_status: "in_progress", onboarding_current_step: step })
    .eq("user_id", userId)
    .neq("onboarding_status", "completed")
    .select("onboarding_status, onboarding_current_step");
  if (error) fail("advance step", error);
  if (!data?.length) {
    // completed between our read and this write
    throw new AppError("already_completed", 409, "Onboarding is already completed.");
  }
  return {
    status: data[0].onboarding_status as string,
    currentStep: data[0].onboarding_current_step as string,
  };
}

/** Returns false when the profile was already completed (concurrent request). */
export async function markCompleted(
  db: SupabaseClient,
  userId: string,
  completedAt: string,
): Promise<boolean> {
  const { data, error } = await db
    .from("user_profiles")
    .update({ onboarding_status: "completed", onboarding_completed_at: completedAt })
    .eq("user_id", userId)
    .neq("onboarding_status", "completed")
    .select("user_id");
  if (error) fail("complete onboarding", error);
  return !!data?.length;
}

/** Insert-only: acceptance history is retained and never overwritten. */
export async function insertAcceptances(
  db: SupabaseClient,
  userId: string,
  policies: RequiredPolicy[],
  acceptedAt: string,
): Promise<void> {
  const { error } = await db.from("user_policy_acceptances").upsert(
    policies.map((p) => ({ user_id: userId, ...p, accepted_at: acceptedAt })),
    { onConflict: "user_id,policy_type,policy_version", ignoreDuplicates: true },
  );
  if (error) fail("record policy acceptance", error);
}

export async function getAcceptances(
  db: SupabaseClient,
  userId: string,
  policyTypes: string[],
): Promise<RequiredPolicy[]> {
  const { data, error } = await db
    .from("user_policy_acceptances")
    .select("policy_type, policy_version")
    .eq("user_id", userId)
    .in("policy_type", policyTypes);
  if (error) fail("read policy acceptances", error);
  return (data ?? []) as RequiredPolicy[];
}
