#!/usr/bin/env node
/**
 * Opens a public https address for your local app with cloudflared, then prints the
 * exact URLs to paste into Paystack.
 *
 *   1. Terminal A:  npm run dev
 *   2. Terminal B:  npm run tunnel          (or: npm run tunnel -- 3001 for another port)
 *
 * The address changes every time you start the tunnel. Put the printed APP_URL in
 * .env.local and restart `npm run dev`, so the callback URL matches.
 * Needs only Node and cloudflared. It does not touch your files.
 */
import { spawn } from "node:child_process";

const port = process.argv[2] ?? process.env.PORT ?? "3000";
const child = spawn("cloudflared", ["tunnel", "--url", `http://localhost:${port}`, "--no-autoupdate"], {
  stdio: ["ignore", "pipe", "pipe"],
});

let printed = false;
const onData = (chunk) => {
  const text = chunk.toString();
  const m = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
  if (m && !printed) {
    printed = true;
    const url = m[0];
    const host = new URL(url).host;
    console.log(`
Tunnel is up: ${url}

Put this in .env.local, then restart "npm run dev":
  APP_URL=${url}
  DEV_TUNNEL_HOST=${host}

Paystack dashboard (Settings > API Keys & Webhooks), test mode:
  Callback URL:  ${url}/payment/result
  Webhook URL:   ${url}/api/payment/webhook

Open the app at ${url} (not localhost) so the session cookie and the callback match.
Press Ctrl+C to stop the tunnel.
`);
  }
  if (process.env.TUNNEL_DEBUG) process.stderr.write(text);
};
child.stdout.on("data", onData);
child.stderr.on("data", onData);
child.on("error", (e) => {
  console.error(
    e.code === "ENOENT"
      ? 'cloudflared was not found. Install it, then check that "cloudflared --version" works in this terminal.'
      : `Could not start cloudflared: ${e.message}`,
  );
  process.exit(1);
});
child.on("exit", (code) => process.exit(code ?? 0));
process.on("SIGINT", () => child.kill("SIGINT"));
