import { authedPost } from "@/lib/api/http";
import { parseAcceptPolicies } from "@/lib/onboarding/request-schemas";
import { acceptPolicies } from "@/lib/onboarding/service.server";
import { createAdminClient } from "@/lib/supabase/admin";

/** POST /api/onboarding/policies  { "accepted": true }: record acceptance of the published policy versions. */
export const POST = authedPost({
  parse: parseAcceptPolicies,
  handle: ({ userId }) => acceptPolicies(createAdminClient(), userId),
});
