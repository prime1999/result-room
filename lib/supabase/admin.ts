import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Service-role Supabase client. SERVER ONLY.
 *
 * Used exclusively for the "trusted backend operations" in the schema
 * reference: writing onboarding status / step / completion timestamp and
 * policy acceptances, which ordinary authenticated clients cannot write.
 *
 * `import "server-only"` makes the build fail if this file is ever pulled
 * into client code. Never prefix the key with NEXT_PUBLIC_.
 */

/** Returns a problem description if `key` clearly isn't a service-role key. */
function keyProblem(key: string): string | null {
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (publicKey && key === publicKey)
    return "it is the same as NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY";
  if (key.startsWith("sb_publishable_")) return "it is a publishable key";

  // legacy keys are JWTs carrying a `role` claim
  const parts = key.split(".");
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(
        Buffer.from(parts[1], "base64url").toString("utf8"),
      );
      if (payload?.role && payload.role !== "service_role")
        return `it is a "${payload.role}" key`;
    } catch {
      /* not decodable: let Supabase decide */
    }
  }
  return null;
}

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY (and NEXT_PUBLIC_SUPABASE_URL) must be set on the server.",
    );
  }
  const problem = keyProblem(key);
  if (problem) {
    throw new Error(
      `SUPABASE_SERVICE_ROLE_KEY is not a service-role key: ${problem}. ` +
        "Copy the service_role / secret key from Supabase → Settings → API and restart the dev server.",
    );
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
