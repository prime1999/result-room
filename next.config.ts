import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Content-Security-Policy.
 *
 * Starts in REPORT-ONLY mode: the browser logs violations in the console but blocks
 * nothing, so a missed domain cannot break the site. Open the site, click through
 * sign up, onboarding and payment, and check the console for "Content-Security-Policy"
 * messages. When it is quiet, set CSP_ENFORCE=true to start blocking.
 *
 * 'unsafe-inline' for scripts is needed because Next.js writes small inline scripts.
 * A stricter version uses a per-request nonce (set from proxy.ts); that is a later step.
 *
 * When a payment provider is added, allow its checkout and API domains in
 * script-src, connect-src and frame-src (take them from the provider's docs).
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
let supabaseHost = "";
try {
  supabaseHost = supabaseUrl ? new URL(supabaseUrl).host : "";
} catch {
  /* ignore a malformed URL, the CSP just won't list it */
}

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com",
  "font-src 'self' data:",
  `connect-src 'self'${supabaseHost ? ` https://${supabaseHost} wss://${supabaseHost}` : ""}${isDev ? " ws: http://localhost:*" : ""}`,
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const cspHeader =
  process.env.CSP_ENFORCE === "true"
    ? "Content-Security-Policy"
    : "Content-Security-Policy-Report-Only";

const securityHeaders = [
  { key: cspHeader, value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // HTTPS only: browsers ignore HSTS on http, but keep it out of local dev anyway
  ...(isDev
    ? []
    : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
];

// Testing through a tunnel (cloudflared): Next's dev server only serves its own scripts to
// hosts it knows. DEV_TUNNEL_HOST is the tunnel's host name (no https://), set by scripts/tunnel.mjs.
const tunnelHost = process.env.DEV_TUNNEL_HOST?.trim();

const nextConfig: NextConfig = {
  ...(isDev && tunnelHost ? { allowedDevOrigins: [tunnelHost, "*.trycloudflare.com"] } : {}),
  cacheComponents: true,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
