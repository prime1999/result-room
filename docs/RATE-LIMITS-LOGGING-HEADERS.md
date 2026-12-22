# Resend countdown, rate limits, logging and security headers

What each piece does, where it lives, and how to use it.

## 1. Resend countdown (verify-email screen)

**Files**

- `components/auth/ui.tsx`: `useCooldown(seconds, { storageKey, autoStart })` and `secondsFromRateLimit(message)`
- `components/auth/verify-email-view.tsx`: uses both

**How it works**

- The countdown counts down from a saved end time, so a page refresh does not reset it.
- The end time is stored in `sessionStorage` under `rr:resend:<email>`.
- First visit after sign-up: starts at 60s (`autoStart`). Later visits only restore it.
- If Supabase answers "you can only request this after N seconds", the button shows that exact N.

**Use it on another screen**

```tsx
const { left, start } = useCooldown(60, {
  storageKey: `rr:reset:${email}`,
  autoStart: false,
});
// after a successful send:
start();
// on a Supabase rate-limit error:
const wait = secondsFromRateLimit(error.message);
if (wait) start(wait);
```

`forgot-password-form.tsx` still uses `useCooldown(60)` with no options (resets on refresh).

## 2. Rate limits

**Files**

- `lib/api/rate-limit.server.ts`: the limiter, the default rules (`RULES`), `clientIp()`
- `lib/api/http.ts`: `authedPost` applies the limits
- `app/api/payment/initiate/route.ts`, `app/api/payment/verify/route.ts`: pass `rateLimit: RULES.payment`

**Order inside every `authedPost` route**

1. same-origin check
2. per-IP limit: 120 requests a minute (`RULES.ip`)
3. session check (`getUser`)
4. per-user limit: 60 a minute by default (`RULES.api`), or the route's own rule
5. JSON parse and validation, then the handler

Going over a limit returns HTTP 429, code `rate_limited`, and a `Retry-After` header.

**Give a route its own limit**

```ts
export const POST = authedPost({
  rateLimit: { name: "my-route", limit: 5, windowMs: 60_000 },
  parse: ...,
  handle: ...,
});
```

**Limits to know**

- Counters live in server memory. On serverless hosting each instance counts separately, so the real limit is looser than the number. Before a large launch, replace `hit()` in `rate-limit.server.ts` with a shared store such as Redis.
- Sign-up, login and password reset go from the browser straight to Supabase, so these limits do not cover them. Use Supabase's own limits, the resend countdown, and CAPTCHA (turned on in the Supabase dashboard).
- `clientIp()` trusts `x-forwarded-for`. Confirm your host sets it itself.

## 3. Request logging

**File:** `lib/api/log.server.ts`, called at the end of every `authedPost` request.

One JSON line per request:

```
{"t":"2026-12-15T21:00:00.000Z","level":"info","requestId":"…","route":"/api/payment/initiate","status":200,"ms":84,"user":"3f2a91c0","code":"..."}
```

- `level` is `info` below 400, `warn` for 4xx, `error` for 5xx.
- `user` is the first 8 characters of the user id. Bodies, tokens, passwords and emails are never logged.
- The `requestId` is also sent back in the `X-Request-Id` header and in the `error.requestId` field of failed responses. Ask a user for it when they report a problem.

**Alerts:** this code does not send alerts. In your host's log tool, create alert rules on:

- `"level":"error"` (server errors), and
- a rising count of `"code":"rate_limited"` (an attack, or limits set too low).

Login failures happen in Supabase, so use the Supabase dashboard's Auth logs for those.

## 4. Security headers and CSP

**File:** `next.config.ts` (`headers()`), applied to every path.

| Header                    | Value                                       |
| ------------------------- | ------------------------------------------- |
| Content-Security-Policy   | report-only until `CSP_ENFORCE=true`        |
| X-Content-Type-Options    | nosniff                                     |
| X-Frame-Options           | DENY                                        |
| Referrer-Policy           | strict-origin-when-cross-origin             |
| Permissions-Policy        | camera, microphone, geolocation off         |
| Strict-Transport-Security | production only, 2 years, includeSubDomains |

**Turn on the CSP**

1. Run the app, open the browser console, click through sign up, onboarding, the installed-app welcome screen, countdown and payment.
2. Look for messages that start with "Content-Security-Policy". Each names a blocked source.
3. Add any real source it names to the policy in `next.config.ts`.
4. When the console is quiet, set `CSP_ENFORCE=true` in the environment and redeploy.

**Known weak point:** scripts allow `'unsafe-inline'` because Next.js writes inline scripts. A nonce-based CSP is the stricter next step.

**When you add a payment provider:** add its script, API and checkout domains to `script-src`, `connect-src` and `frame-src` (copy them from the provider's docs).
