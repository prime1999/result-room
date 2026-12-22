import "server-only";

/**
 * The public address of the app, used to build the callback URL the payment provider
 * sends people back to.
 *
 * Order: APP_URL (set it in production and when testing through a tunnel) -> the
 * forwarded host/proto the proxy or tunnel passes on -> the request's own origin.
 * Only an http(s) URL without a path is accepted from APP_URL.
 */
export function getAppOrigin(request: Request): string {
  const fixed = process.env.APP_URL?.trim();
  if (fixed) {
    try {
      const u = new URL(fixed);
      if (u.protocol === "https:" || u.protocol === "http:") return u.origin;
    } catch {
      /* malformed APP_URL: fall through */
    }
  }
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (host && /^[a-z0-9.-]+(:\d+)?$/i.test(host)) {
    const p = proto === "http" || proto === "https" ? proto : host.startsWith("localhost") ? "http" : "https";
    return `${p}://${host}`;
  }
  return new URL(request.url).origin;
}
