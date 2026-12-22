import "server-only";

/**
 * One JSON line per API request, so a log search or alert rule can match it.
 * Example line:
 *   {"t":"2026-12-15T21:00:00.000Z","level":"info","requestId":"…","route":"/api/payment/initiate","status":200,"ms":84,"user":"3f2a91c0"}
 *
 * Never log passwords, tokens, request bodies or full emails. The user id is cut to
 * 8 characters, enough to follow one user's requests without storing the whole id.
 */
export function logRequest(entry: {
  requestId: string;
  route: string;
  status: number;
  ms: number;
  userId?: string;
  code?: string;
}) {
  const level = entry.status >= 500 ? "error" : entry.status >= 400 ? "warn" : "info";
  const line = JSON.stringify({
    t: new Date().toISOString(),
    level,
    requestId: entry.requestId,
    route: entry.route,
    status: entry.status,
    ms: entry.ms,
    ...(entry.userId ? { user: entry.userId.slice(0, 8) } : {}),
    ...(entry.code ? { code: entry.code } : {}),
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}
