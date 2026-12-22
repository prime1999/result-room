import { LIMITS, USERNAME_PATTERN } from "@/lib/onboarding/config";
import type {
  AboutInput,
  AiPreferencesInput,
  BasicsInput,
} from "@/lib/onboarding/types";

/** Each validator returns an error message, or null when the value is fine. */

export function normalizeUsername(value: string) {
  return value.trim().toLowerCase().replace(/^@/, "");
}

export function validateFullName(value: string) {
  const v = value.trim();
  if (v.length < LIMITS.fullName.min) return "Enter your full name.";
  if (v.length > LIMITS.fullName.max)
    return `Keep your name under ${LIMITS.fullName.max} characters.`;
  return null;
}

export function validateUsername(value: string) {
  const v = normalizeUsername(value);
  if (v.length < LIMITS.username.min)
    return `Username must be at least ${LIMITS.username.min} characters.`;
  if (v.length > LIMITS.username.max)
    return `Username must be ${LIMITS.username.max} characters or fewer.`;
  if (!USERNAME_PATTERN.test(v))
    return "Use only lowercase letters, numbers and underscores.";
  return null;
}

export function validateCountry(value: string) {
  return value.trim() ? null : "Select your country.";
}

export function validateOccupation(value: string) {
  return value.trim().length > LIMITS.occupation.max
    ? `Keep it under ${LIMITS.occupation.max} characters.`
    : null;
}

export function validateBio(value: string) {
  return value.trim().length > LIMITS.bio.max
    ? `Keep your bio under ${LIMITS.bio.max} characters.`
    : null;
}

export function validateInstructions(value: string) {
  return value.trim().length > LIMITS.instructions.max
    ? `Keep this under ${LIMITS.instructions.max} characters.`
    : null;
}

/** Trim, drop blanks/over-long entries, de-duplicate (case-insensitive), cap the count. */
export function cleanTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of tags) {
    const t = raw.trim().replace(/\s+/g, " ");
    if (!t || t.length > LIMITS.tag.max) continue;
    const k = t.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(t);
    if (out.length >= LIMITS.tagsMax) break;
  }
  return out;
}

export function validateBasics(v: BasicsInput) {
  return (
    validateFullName(v.full_name) ??
    validateUsername(v.username) ??
    validateCountry(v.country) ??
    validateOccupation(v.current_occupation)
  );
}

export function validateAbout(v: AboutInput) {
  return validateBio(v.bio);
}

export function validateAi(v: AiPreferencesInput) {
  return validateInstructions(v.personalization_instructions);
}
