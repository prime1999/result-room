/**
 * Onboarding configuration: steps, option lists and limits.
 * Pure data, safe to import from client and server code.
 */

/* ---------------- steps ---------------- */

export const ONBOARDING_STEPS = [
  {
    id: "basics",
    title: "Tell us about you",
    subtitle: "The basics, so your workspace feels like yours.",
    island: "About you",
  },
  {
    id: "about",
    title: "Make your profile",
    subtitle: "Add a photo, a short bio and what you're good at.",
    island: "Your profile",
  },
  {
    id: "preferences",
    title: "Set your preferences",
    subtitle: "Time zone, language and how we reach you.",
    island: "Preferences",
  },
  {
    id: "ai",
    title: "Personalise your AI",
    subtitle: "Tell the AI how you like to be coached. You can skip this.",
    island: "AI coach",
  },
  {
    id: "agreements",
    title: "Almost done",
    subtitle: "Review and accept our policies to open your workspace.",
    island: "Final step",
  },
] as const;

export type OnboardingStepId = (typeof ONBOARDING_STEPS)[number]["id"];

export const STEP_IDS = ONBOARDING_STEPS.map((s) => s.id) as OnboardingStepId[];

export function isStepId(value: unknown): value is OnboardingStepId {
  return typeof value === "string" && (STEP_IDS as string[]).includes(value);
}

export function stepIndex(id: OnboardingStepId) {
  return STEP_IDS.indexOf(id);
}

/** The step a returning user lands on (falls back to the first one). */
export function resolveStartStep(
  saved: string | null | undefined,
): OnboardingStepId {
  return isStepId(saved) ? saved : STEP_IDS[0];
}

/* ---------------- limits ---------------- */

export const LIMITS = {
  fullName: { min: 2, max: 80 },
  username: { min: 3, max: 20 },
  occupation: { max: 80 },
  bio: { max: 300 },
  tag: { max: 30 },
  tagsMax: 10,
  instructions: { max: 800 },
} as const;

export const USERNAME_PATTERN = /^[a-z0-9_]+$/;

/* ---------------- avatar ---------------- */

export const AVATAR = {
  /** Supabase Storage bucket for profile pictures. Must exist (public read, owner write). */
  bucket: "avatars",
  maxBytes: 2 * 1024 * 1024,
  accept: "image/png,image/jpeg,image/webp",
  types: ["image/png", "image/jpeg", "image/webp"],
} as const;

/* ---------------- countries ---------------- */

const COUNTRY_CODES =
  "AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KW KG LA LV LB LS LR LY LI LT LU MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG KP MK NO OM PK PW PA PG PY PE PH PL PT QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW PS TW XK HK".split(
    " ",
  );

/** Country names (English), sorted. `user_profiles.country` stores the name. */
export function getCountries(): string[] {
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames(["en"], { type: "region" });
  } catch {
    names = null;
  }
  const list = COUNTRY_CODES.map((code) => names?.of(code) ?? code).filter(
    (n): n is string => !!n,
  );
  return Array.from(new Set(list)).sort((a, b) => a.localeCompare(b));
}

/* ---------------- time zones ---------------- */

export const DEFAULT_TIMEZONE = "Africa/Lagos";

export function getTimeZones(): string[] {
  try {
    const zones = (
      Intl as unknown as { supportedValuesOf?: (k: string) => string[] }
    ).supportedValuesOf?.("timeZone");
    if (zones?.length) return zones.includes("UTC") ? zones : ["UTC", ...zones];
  } catch {
    /* fall through */
  }
  return [DEFAULT_TIMEZONE, "UTC"];
}

export function detectTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

/* ---------------- preferences ---------------- */

export const DEFAULT_LANGUAGE = "en";

/** Trim this list to the languages the product actually supports. */
export const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "fr", label: "Français" },
  { value: "es", label: "Español" },
  { value: "pt", label: "Português" },
] as const;

export const THEMES = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
] as const;

export const NOTIFICATION_OPTIONS = [
  {
    key: "email_reminders",
    label: "Daily reminders",
    hint: "Email nudges for today's tasks.",
    default: true,
  },
  {
    key: "partner_nudges",
    label: "Partner nudges",
    hint: "When your accountability partner checks in.",
    default: true,
  },
  {
    key: "product_updates",
    label: "Product updates",
    hint: "New features and occasional tips.",
    default: false,
  },
] as const;

/* ---------------- AI personalization ---------------- */

export const AI_OPTIONS = {
  tone: {
    label: "Tone",
    choices: [
      { value: "friendly", label: "Friendly" },
      { value: "direct", label: "Direct" },
      { value: "formal", label: "Formal" },
    ],
  },
  response_length: {
    label: "Response length",
    choices: [
      { value: "concise", label: "Concise" },
      { value: "balanced", label: "Balanced" },
      { value: "detailed", label: "Detailed" },
    ],
  },
  coaching_style: {
    label: "Coaching style",
    choices: [
      { value: "supportive", label: "Supportive" },
      { value: "challenging", label: "Challenging" },
      { value: "structured", label: "Structured" },
    ],
  },
} as const;

export type AiOptionKey = keyof typeof AI_OPTIONS;

/* ---------------- suggestions ---------------- */

export const SUGGESTED_SKILLS = [
  "Design",
  "Writing",
  "Sales",
  "Marketing",
  "Programming",
  "Public speaking",
  "Data analysis",
  "Project management",
];

export const SUGGESTED_INTERESTS = [
  "Fitness",
  "Entrepreneurship",
  "Learning",
  "Finance",
  "Productivity",
  "Creative work",
  "Career growth",
  "Side projects",
];

/* ---------------- policies ---------------- */

/**
 * Policies a user must accept to finish onboarding.
 *
 * `type` is stored in user_policy_acceptances.policy_type. The accepted
 * `policy_version` is NEVER hard-coded: it is read on the server from the
 * env var named here, so it always matches the policy you actually published.
 */
export const POLICY_DOCS = [
  {
    type: "terms_of_service",
    label: "Terms of Service",
    versionEnv: "TERMS_POLICY_VERSION",
    href: process.env.NEXT_PUBLIC_TERMS_URL ?? null,
  },
  {
    type: "privacy_policy",
    label: "Privacy Policy",
    versionEnv: "PRIVACY_POLICY_VERSION",
    href: process.env.NEXT_PUBLIC_PRIVACY_URL ?? null,
  },
] as const;
