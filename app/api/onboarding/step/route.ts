import { authedPost } from "@/lib/api/http";
import { parseAdvanceStep } from "@/lib/onboarding/request-schemas";
import { advanceStep } from "@/lib/onboarding/service.server";
import { createAdminClient } from "@/lib/supabase/admin";

/** POST /api/onboarding/step  { "step": "about" }: record progress to the next step. */
export const POST = authedPost({
  parse: parseAdvanceStep,
  handle: ({ userId, input }) => advanceStep(createAdminClient(), userId, input.step),
});
