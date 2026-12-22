import { authedPost } from "@/lib/api/http";
import { getPaymentStatus } from "@/lib/payment/service.server";
import { createAdminClient } from "@/lib/supabase/admin";

/** POST /api/payment/status  {}: how much has the signed-in user paid, and are they enrolled? */
export const POST = authedPost({
  parse: () => ({}),
  handle: ({ userId }) => getPaymentStatus({ db: createAdminClient(), userId }),
});
