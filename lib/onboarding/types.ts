/**
 * Row types for the onboarding tables. They mirror the schema reference
 * ("Result Room 3.0 — Onboarding Database Schema Reference") and add nothing.
 */

export type OnboardingStatus = "not_started" | "in_progress" | "completed";

export interface UserProfile {
  user_id: string;
  email: string | null;
  full_name: string | null;
  username: string | null;
  avatar_url: string | null;
  bio: string | null;
  country: string | null;
  current_occupation: string | null;
  skills: string[];
  interests: string[];
  onboarding_status: OnboardingStatus;
  onboarding_current_step: string | null;
  onboarding_completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationPreferences {
  email_reminders?: boolean;
  partner_nudges?: boolean;
  product_updates?: boolean;
  [key: string]: unknown;
}

export interface UserPreferences {
  user_id: string;
  timezone: string | null;
  preferred_language: string | null;
  notification_preferences: NotificationPreferences;
  theme: string | null;
  created_at: string;
  updated_at: string;
}

export interface AiCommunicationPreferences {
  tone?: string;
  response_length?: string;
  coaching_style?: string;
  [key: string]: unknown;
}

export interface UserAiPreferences {
  user_id: string;
  personalization_instructions: string | null;
  communication_preferences: AiCommunicationPreferences;
  created_at: string;
  updated_at: string;
}

/** Everything the onboarding flow needs to prefill its forms. */
export interface OnboardingState {
  profile: UserProfile;
  preferences: UserPreferences | null;
  /** null until the user configures AI personalization (the row is created on demand). */
  aiPreferences: UserAiPreferences | null;
}

/* ---------- step payloads (what the forms submit) ---------- */

export interface BasicsInput {
  full_name: string;
  username: string;
  country: string;
  current_occupation: string;
}

export interface AboutInput {
  bio: string;
  skills: string[];
  interests: string[];
  /** a newly picked photo; omitted when the user keeps the current one */
  avatarFile?: File | null;
  /** true when the user removed their current photo */
  removeAvatar?: boolean;
}

export interface PreferencesInput {
  timezone: string;
  preferred_language: string;
  notification_preferences: NotificationPreferences;
  theme: string;
}

export interface AiPreferencesInput {
  personalization_instructions: string;
  communication_preferences: AiCommunicationPreferences;
}
