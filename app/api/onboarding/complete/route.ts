import { authedPost } from "@/lib/api/http";
import { parseComplete } from "@/lib/onboarding/request-schemas";
import { completeOnboarding } from "@/lib/onboarding/service.server";
import { createAdminClient } from "@/lib/supabase/admin";

/** POST /api/onboarding/complete  {}: finish onboarding once every rule is met. */
export const POST = authedPost({
  parse: parseComplete,
  handle: ({ userId }) => completeOnboarding(createAdminClient(), userId),
});
