#!/usr/bin/env node
/**
 * Checks that every payment file is in place and the env vars are set.
 *   npm run check:payment
 * Reads .env.local itself (values are never printed). Safe to run any time.
 */
import { existsSync, readFileSync } from "node:fs";

const files = [
  "app/payment/layout.tsx",
  "app/payment/page.tsx",
  "app/payment/result/page.tsx",
  "app/api/payment/initiate/route.ts",
  "app/api/payment/verify/route.ts",
  "app/api/payment/status/route.ts",
  "app/api/payment/webhook/route.ts",
  "components/payment/payment-gate.tsx",
  "components/payment/payment-flow.tsx",
  "components/payment/result-view.tsx",
  "components/payment/amount-display.tsx",
  "components/payment/confirm-sheet.tsx",
  "components/payment/keypad.tsx",
  "lib/payment/config.ts",
  "lib/payment/standing.ts",
  "lib/payment/repository.server.ts",
  "lib/payment/service.server.ts",
  "lib/payment/provider.server.ts",
  "lib/payment/providers/paystack.server.ts",
  "lib/payment/request-schemas.ts",
  "lib/app-origin.server.ts",
  "lib/api/http.ts",
  "lib/api/log.server.ts",
  "lib/api/rate-limit.server.ts",
  "lib/supabase/admin.ts",
  "Queries/api/payment.api.ts",
  "Queries/reactQueries/payment.queries.ts",
];

let bad = 0;
const say = (ok, msg) => { console.log(`${ok ? "  ok " : " FAIL"}  ${msg}`); if (!ok) bad++; };

console.log("Files");
for (const f of files) say(existsSync(f), f);

const env = {};
for (const name of [".env.local", ".env"]) {
  if (!existsSync(name)) continue;
  for (const line of readFileSync(name, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && env[m[1]] === undefined) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
const get = (k) => process.env[k] ?? env[k] ?? "";

console.log("\nEnvironment (.env.local)");
say(get("PAYMENT_PROVIDER") === "paystack", "PAYMENT_PROVIDER=paystack");
say(/^sk_(test|live)_/.test(get("PAYSTACK_SECRET_KEY")), "PAYSTACK_SECRET_KEY starts with sk_test_ or sk_live_");
say(!!get("SUPABASE_SERVICE_ROLE_KEY"), "SUPABASE_SERVICE_ROLE_KEY is set");
say(!!get("NEXT_PUBLIC_SUPABASE_URL"), "NEXT_PUBLIC_SUPABASE_URL is set");
const app = get("APP_URL");
say(app === "" || /^https?:\/\/[^/]+$/.test(app), `APP_URL is empty or like https://host (no path): "${app}"`);
if (get("PAYSTACK_SECRET_KEY").startsWith("sk_live_")) console.log("  note  you are using a LIVE key: real money moves.");
if (get("NEXT_PUBLIC_PAYSTACK_SECRET_KEY")) say(false, "never prefix the secret key with NEXT_PUBLIC_");

console.log(bad ? `\n${bad} problem(s). Fix them, then run this again.` : "\nAll good.");
process.exit(bad ? 1 : 0);
