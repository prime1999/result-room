import { authedPost } from "@/lib/api/http";
import { RULES } from "@/lib/api/rate-limit.server";
import { parseVerify } from "@/lib/payment/request-schemas";
import { settlePayment } from "@/lib/payment/service.server";
import { createAdminClient } from "@/lib/supabase/admin";

/** POST /api/payment/verify  { reference }: settle one of your payments and report how it ended. */
export const POST = authedPost({
  rateLimit: RULES.payment,
  parse: parseVerify,
  handle: ({ userId, input }) =>
    settlePayment({ db: createAdminClient(), userId, reference: input.reference }),
});
