import "server-only";
import { AppError } from "@/lib/errors";

/**
 * A small fixed-window rate limiter for API routes.
 *
 * IMPORTANT LIMIT: counters live in this server instance's memory. On serverless
 * hosting each instance counts separately, so the real limit is roughly
 * `limit x number of warm instances`. That is fine for a thousand to ten thousand
 * users (it still stops a single client hammering a route), but before a big
 * launch swap `hit()` for a shared store such as Redis. Callers only use
 * `enforceRateLimit`, so nothing else has to change.
 */

export type RateRule = {
  /** short name, becomes part of the key and shows in logs */
  name: string;
  limit: number;
  windowMs: number;
};

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;

function prune(now: number) {
  for (const [key, b] of buckets) {
    if (b.resetAt <= now) buckets.delete(key);
  }
  // still too big (a flood of unique keys): drop the oldest entries
  if (buckets.size > MAX_BUCKETS) {
    const extra = buckets.size - MAX_BUCKETS;
    let i = 0;
    for (const key of buckets.keys()) {
      buckets.delete(key);
      if (++i >= extra) break;
    }
  }
}

function hit(key: string, rule: RateRule, now = Date.now()) {
  if (buckets.size >= MAX_BUCKETS) prune(now);
  let b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    b = { count: 0, resetAt: now + rule.windowMs };
    buckets.set(key, b);
  }
  b.count += 1;
  return {
    allowed: b.count <= rule.limit,
    retryAfterSec: Math.max(1, Math.ceil((b.resetAt - now) / 1000)),
  };
}

/** Throws AppError 429 (with details.retryAfter) when `id` is over the rule. */
export function enforceRateLimit(rule: RateRule, id: string) {
  const { allowed, retryAfterSec } = hit(`${rule.name}:${id}`, rule);
  if (!allowed) {
    throw new AppError(
      "rate_limited",
      429,
      "Too many requests. Please wait a moment and try again.",
      { retryAfter: retryAfterSec, rule: rule.name },
    );
  }
}

/**
 * Best-effort client IP. `x-forwarded-for` is set by the hosting platform's proxy;
 * confirm your host overwrites it (and does not pass a client-supplied value through)
 * before relying on this for anything stricter than a rate limit.
 */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim() || "unknown";
  return request.headers.get("x-real-ip") ?? "unknown";
}

/** Defaults. Routes can pass their own rule to `authedPost`. */
export const RULES = {
  /** every API request, per IP, before we even look at the session */
  ip: { name: "ip", limit: 120, windowMs: 60_000 } satisfies RateRule,
  /** default for signed-in routes, per user */
  api: { name: "api", limit: 60, windowMs: 60_000 } satisfies RateRule,
  /** provider webhooks, per IP (a provider may send bursts) */
  webhook: { name: "webhook", limit: 600, windowMs: 60_000 } satisfies RateRule,
  /** payment routes, per user (verify may be polled from the result page) */
  payment: { name: "payment", limit: 20, windowMs: 60_000 } satisfies RateRule,
};
