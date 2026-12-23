import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/api/http";
import { logRequest } from "@/lib/api/log.server";
import { RULES, clientIp, enforceRateLimit } from "@/lib/api/rate-limit.server";
import { AppError } from "@/lib/errors";
import { handleWebhook } from "@/lib/payment/service.server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/payment/webhook: called BY the payment provider, with no user session.
 * Trust comes from the provider's signature over the raw body (checked in the
 * provider adapter), and the result is re-verified with the provider before any
 * money is recorded. proxy.ts lets this one path through without a login.
 */
const MAX_BODY = 100_000;

export async function POST(request: Request) {
  const started = Date.now();
  const requestId = crypto.randomUUID();
  let response: NextResponse;
  let code: string | undefined;
  try {
    enforceRateLimit(RULES.webhook, clientIp(request));
    const rawBody = await request.text(); // raw text: the signature is computed over exactly these bytes
    if (rawBody.length > MAX_BODY) throw new AppError("payload_too_large", 413, "Too large.");
    await handleWebhook({
      db: createAdminClient(),
      rawBody,
      headers: request.headers,
      requestHost: request.headers.get("host"),
    });
    response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    code = e instanceof AppError ? e.code : "internal_error";
    response = errorResponse(e, requestId);
  }
  logRequest({
    requestId,
    route: "/api/payment/webhook",
    status: response.status,
    ms: Date.now() - started,
    code,
  });
  return response;
}
