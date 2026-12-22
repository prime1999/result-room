import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { AppError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { logRequest } from "@/lib/api/log.server";
import { RULES, clientIp, enforceRateLimit, type RateRule } from "@/lib/api/rate-limit.server";

/**
 * Shared plumbing for authenticated JSON API routes.
 *
 * Every response uses one envelope:
 *   success: { ok: true,  data: ... }
 *   failure: { ok: false, error: { code, message, details? } }
 *
 * `authedPost` runs, in order: same-origin check -> session authentication ->
 * JSON parsing -> payload validation -> handler. The user id ALWAYS comes from
 * the Supabase session cookie, never from the request body or query.
 */

const MAX_BODY_BYTES = 10_000;
const NO_STORE = { "Cache-Control": "no-store" };

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status, headers: NO_STORE });
}

export function errorResponse(e: unknown, requestId?: string) {
  const headers: Record<string, string> = { ...NO_STORE };
  if (requestId) headers["X-Request-Id"] = requestId;
  if (e instanceof AppError) {
    const retryAfter = e.details?.retryAfter;
    if (e.status === 429 && typeof retryAfter === "number") {
      headers["Retry-After"] = String(retryAfter);
    }
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: e.code,
          message: e.message,
          ...(e.details ? { details: e.details } : {}),
          ...(requestId ? { requestId } : {}),
        },
      },
      { status: e.status, headers },
    );
  }
  // unexpected: log the real error, tell the client nothing sensitive
  console.error("[api] unhandled error:", requestId ?? "", e);
  return NextResponse.json(
    {
      ok: false,
      error: {
        code: "internal_error",
        message: "Something went wrong. Please try again.",
        ...(requestId ? { requestId } : {}),
      },
    },
    { status: 500, headers },
  );
}

/**
 * Route handlers have no built-in CSRF protection (server actions do). Browsers
 * always send `Origin` on cross-site POSTs, so reject any that doesn't match the
 * host we are serving. Requests without an Origin (curl, server-to-server) carry
 * no browser cookies and are left to the auth check.
 */
export function assertSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  let originHost: string | null = null;
  try {
    originHost = new URL(origin).host;
  } catch {
    /* malformed origin */
  }
  if (!host || originHost !== host) {
    throw new AppError("forbidden_origin", 403, "This request isn't allowed from this origin.");
  }
}

/** The signed-in user's id, verified with Supabase Auth. Throws 401 otherwise. */
export async function requireUserId(): Promise<string> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (data.user) return data.user.id;
  const status = (error as { status?: number } | null)?.status ?? 0;
  if (status >= 500) {
    throw new AppError("auth_unavailable", 503, "We couldn't verify your session. Please try again.");
  }
  throw new AppError("unauthenticated", 401, "Please log in to continue.");
}

/** Reads a small JSON body. An empty body is treated as `{}`. */
export async function readJson(request: NextRequest): Promise<unknown> {
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().includes("application/json")) {
    throw new AppError("unsupported_media_type", 415, "Send the request as application/json.");
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    throw new AppError("payload_too_large", 413, "The request is too large.");
  }
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new AppError("invalid_json", 400, "The request body isn't valid JSON.");
  }
}

export function authedPost<I, R>(opts: {
  /** validates the raw JSON body; throws AppError(400) when invalid */
  parse: (raw: unknown) => I;
  handle: (ctx: { userId: string; input: I; request: NextRequest }) => Promise<R>;
  /** per-user limit for this route; defaults to RULES.api (60 requests a minute) */
  rateLimit?: RateRule;
}) {
  return async function POST(request: NextRequest) {
    const started = Date.now();
    const requestId = crypto.randomUUID();
    let userId: string | undefined;
    let response: NextResponse;
    let code: string | undefined;
    try {
      assertSameOrigin(request);
      // cheap per-IP cap first, so floods are refused before any Supabase call
      enforceRateLimit(RULES.ip, clientIp(request));
      userId = await requireUserId();
      enforceRateLimit(opts.rateLimit ?? RULES.api, userId);
      const input = opts.parse(await readJson(request));
      response = ok(await opts.handle({ userId, input, request }));
      response.headers.set("X-Request-Id", requestId);
    } catch (e) {
      code = e instanceof AppError ? e.code : "internal_error";
      response = errorResponse(e, requestId);
    }
    logRequest({
      requestId,
      route: new URL(request.url).pathname,
      status: response.status,
      ms: Date.now() - started,
      userId,
      code,
    });
    return response;
  };
}
