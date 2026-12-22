import { authedPost } from "@/lib/api/http";
import { RULES } from "@/lib/api/rate-limit.server";
import { parseInitiate } from "@/lib/payment/request-schemas";
import { initiatePayment } from "@/lib/payment/service.server";
import { getAppOrigin } from "@/lib/app-origin.server";
import { createAdminClient } from "@/lib/supabase/admin";

/** POST /api/payment/initiate  { option, amount }: start a checkout for the signed-in user. */
export const POST = authedPost({
  rateLimit: RULES.payment,
  parse: parseInitiate,
  handle: ({ userId, input, request }) =>
    initiatePayment({
      db: createAdminClient(),
      userId,
      ...input,
      origin: getAppOrigin(request),
    }),
});
