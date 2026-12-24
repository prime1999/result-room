/**
 * Onboarding data access (browser). Plain Supabase calls, no React.
 *
 * Everything here runs as the signed-in user and is covered by the existing
 * RLS policies. Columns clients may NOT write (onboarding_status,
 * onboarding_current_step, onboarding_completed_at) and policy acceptances
 * are done by the API routes in `app/api/onboarding` instead.
 */
import { createClient } from "@/lib/supabase/client";
import { AVATAR } from "@/lib/onboarding/config";
import { cleanTags, normalizeUsername } from "@/lib/onboarding/validate";
import type {
  AboutInput,
  AiPreferencesInput,
  BasicsInput,
  OnboardingState,
  PreferencesInput,
  UserAiPreferences,
  UserPreferences,
  UserProfile,
} from "@/lib/onboarding/types";

const supabase = createClient();

/** Postgres unique_violation: the username is already taken. */
const UNIQUE_VIOLATION = "23505";

async function requireUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user)
    throw new Error("Your session has expired. Please log in again.");
  return data.user.id;
}

/* ---------------- reads ---------------- */

export async function fetchProfile(): Promise<UserProfile> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("We couldn't find your profile.");
  return data as UserProfile;
}

export async function fetchOnboardingState(): Promise<OnboardingState> {
  const userId = await requireUserId();
  const [profile, preferences, ai] = await Promise.all([
    supabase
      .from("user_profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("user_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("user_ai_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);
  if (profile.error) throw new Error(profile.error.message);
  if (preferences.error) throw new Error(preferences.error.message);
  if (ai.error) throw new Error(ai.error.message);
  if (!profile.data) throw new Error("We couldn't find your profile.");
  return {
    profile: profile.data as UserProfile,
    preferences: (preferences.data as UserPreferences | null) ?? null,
    aiPreferences: (ai.data as UserAiPreferences | null) ?? null,
  };
}

/* ---------------- step 1: basics ---------------- */

export async function saveBasics(input: BasicsInput): Promise<UserProfile> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from("user_profiles")
    .update({
      full_name: input.full_name.trim(),
      username: normalizeUsername(input.username),
      country: input.country.trim(),
      current_occupation: input.current_occupation.trim() || null,
    })
    .eq("user_id", userId)
    .select("*")
    .single();
  if (error) {
    if (error.code === UNIQUE_VIOLATION)
      throw new Error("That username is already taken.");
    throw new Error(error.message);
  }
  return data as UserProfile;
}

/* ---------------- step 2: about (photo, bio, skills, interests) ---------------- */

/**
 * Profile pictures live on Cloudinary. The upload goes through our own API route
 * (it holds the Cloudinary secret and re-checks type and size); we only get the
 * final image URL back, and that URL is what we save in user_profiles.avatar_url.
 */
const AVATAR_ENDPOINT = "/api/profile/avatar";

async function uploadAvatar(file: File): Promise<string> {
  if (!(AVATAR.types as readonly string[]).includes(file.type))
    throw new Error("Use a PNG, JPG or WebP image.");
  if (file.size > AVATAR.maxBytes)
    throw new Error("Your photo must be smaller than 2 MB.");

  const body = new FormData();
  body.append("file", file);
  let res: Response;
  try {
    res = await fetch(AVATAR_ENDPOINT, { method: "POST", body });
  } catch {
    throw new Error(
      "We couldn't upload your photo. Check your connection and try again.",
    );
  }
  const json = (await res.json().catch(() => null)) as
    | { ok: true; data: { url: string } }
    | { ok: false; error?: { message?: string } }
    | null;
  if (!res.ok || !json || !json.ok) {
    const message = json && !json.ok ? json.error?.message : undefined;
    throw new Error(
      message ?? "We couldn't upload your photo. Try again or skip it for now.",
    );
  }
  return json.data.url;
}

/** Best effort: the picture is cleared in the database either way. */
async function deleteAvatarAsset(): Promise<void> {
  try {
    await fetch(AVATAR_ENDPOINT, { method: "DELETE" });
  } catch {
    /* ignore: an orphaned image is harmless and is overwritten by the next upload */
  }
}

export async function saveAbout(input: AboutInput): Promise<UserProfile> {
  const userId = await requireUserId();

  const patch: Record<string, unknown> = {
    bio: input.bio.trim() || null,
    skills: cleanTags(input.skills),
    interests: cleanTags(input.interests),
  };
  if (input.avatarFile) patch.avatar_url = await uploadAvatar(input.avatarFile);
  else if (input.removeAvatar) {
    await deleteAvatarAsset();
    patch.avatar_url = null;
  }

  const { data, error } = await supabase
    .from("user_profiles")
    .update(patch)
    .eq("user_id", userId)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as UserProfile;
}

/* ---------------- step 3: platform preferences ---------------- */

export async function savePreferences(
  input: PreferencesInput,
): Promise<UserPreferences> {
  const userId = await requireUserId();
  // The row is created by a database trigger, but upsert keeps this safe if it is ever missing.
  const { data, error } = await supabase
    .from("user_preferences")
    .upsert(
      {
        user_id: userId,
        timezone: input.timezone,
        preferred_language: input.preferred_language,
        notification_preferences: input.notification_preferences,
        theme: input.theme,
      },
      { onConflict: "user_id" },
    )
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as UserPreferences;
}

/* ---------------- step 4: AI personalization ---------------- */

/** Only called when the user actually saves AI settings (skipping creates no row). */
export async function saveAiPreferences(
  input: AiPreferencesInput,
): Promise<UserAiPreferences> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from("user_ai_preferences")
    .upsert(
      {
        user_id: userId,
        personalization_instructions:
          input.personalization_instructions.trim() || null,
        communication_preferences: input.communication_preferences,
      },
      { onConflict: "user_id" },
    )
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as UserAiPreferences;
}
