# Result Room payments: correct setup and flow

Provider: Paystack. Amounts are in naira in the app and kobo in the database and at Paystack.
Fee: full ₦15,500. Minimum first payment ₦7,500 (that payment gives the seat).

---

## Part 1. Setup, in this order

### 1. Files
Run `npm run check:payment`. Every line must say `ok`. A missing file is the usual cause of
a 404 (for example `app/payment/result/page.tsx`, which is the page Paystack sends people back to).
Folder names matter: `app/payment/result/page.tsx`, `app/api/payment/verify/route.ts`, and so on.

### 2. Database (Supabase SQL editor, once)
- Your payments and participants schema.
- `docs/sql/payments-service-role-grants.sql` (lets the backend write; users can still only read their own rows).
  Without it you get `permission denied for table payments (42501)`.

### 3. `.env.local` (server only, never `NEXT_PUBLIC_`)
```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
PAYMENT_PROVIDER=paystack
PAYSTACK_SECRET_KEY=sk_test_...        # Paystack > Settings > API Keys & Webhooks (TEST key first)
PAYSTACK_WEBHOOK_SECRET=               # only if the dashboard shows a whsec_ secret
APP_URL=                               # empty on localhost; the tunnel or real https address otherwise
```
Restart `npm run dev` after every change to this file.

### 4. Paystack dashboard
- Webhook URL: `https://<public-address>/api/payment/webhook` (must be public https).
- The callback URL needs no dashboard setting: the app sends `<APP_URL>/payment/result` with every payment.
- Nothing to add to the CSP: checkout is a full-page redirect.

### 5. Testing on your computer
Paystack can only call the webhook on a public address, so use cloudflared:
1. `npm run dev`
2. `npm run tunnel` prints the address, `APP_URL`, `DEV_TUNNEL_HOST` and the webhook URL.
3. Put `APP_URL` and `DEV_TUNNEL_HOST` in `.env.local`, restart `npm run dev`.
4. Set the webhook URL in Paystack. Open the app through the tunnel address.
Without a tunnel, plain `localhost:3000` still works for paying: the return page and the
payment page both settle the payment themselves. Only the webhook (the safety net) needs the tunnel.

Test card (Paystack test mode): use the cards shown on Paystack's checkout page or in their docs.

---

## Part 2. The flow

```
 Browser                      Our server                        Paystack
 -------                      ----------                        --------
 1  /payment opens
    POST /api/payment/status  settle any unpaid payments  ----->  verify (max 3)
                              <------ standing, balance, seat
 2  person picks amount,
    confirms
    POST /api/payment/initiate
                              a. checks: signed in, onboarding done,
                                 amount rules, max 3 open checkouts
                              b. saves row  PENDING  (rr-<hex>)
                              c. initialize  ------------------->  creates checkout
                              <-------------------------------  authorization_url
    <------ { checkoutUrl }
 3  browser goes to checkoutUrl  ------------------------------->  person pays
 4  Paystack redirects to  APP_URL/payment/result?reference=rr-...
    POST /api/payment/verify  settlePayment  -------------------->  verify
                              checks status, amount, currency, owner
                              PENDING -> SUCCESSFUL, creates the seat
    <------ { status, amount, balance, seat }
    shows the success screen
 5  (in parallel, any time)   POST /api/payment/webhook  <--------  charge.success
                              checks the signature, then runs the same settlePayment
```
Steps 1, 4 and 5 all call the same `settlePayment`. It is safe to repeat and to run twice at
once, so the order they arrive in does not matter.

### If the person leaves early
Closing the tab, losing signal or never reaching step 4 does not lose the payment:
- the webhook (step 5) settles it, and
- the next time they open `/payment`, step 1 re-checks their last 3 unpaid or failed payments
  (last 48 hours) and, if one was paid, sends them to the success screen.

## Part 3. States

Payment row: `PENDING` (checkout started) -> `SUCCESSFUL` (Paystack confirmed, amount matches)
or `FAILED` (declined or abandoned; can still become SUCCESSFUL if it is later paid) or
`REVERSED` (money returned; arrives by webhook).
A mismatch (wrong amount, currency or owner) stays `PENDING` with `metadata.review = true`
and shows "We're checking your payment". Nothing is credited.

Person (standing): `not_started`, `processing`, `partially_paid`, `paid_in_full`, `needs_attention`.
Flags: `overpaid`, `enrolled_below_minimum`, `payment_under_review`.

Enrolment: none until successful payments reach ₦7,500, then a `participants` row with the next
seat number. Paying the balance later keeps the same seat.

## Part 4. When something goes wrong

| What you see | Cause | Fix |
|---|---|---|
| `GET /payment/result 404` | page file missing or in the wrong folder | `npm run check:payment` |
| "Payments aren't turned on" (501) | `PAYMENT_PROVIDER` or the key missing | `.env.local`, restart |
| `permission denied for table payments` | grants SQL not run | run the grants SQL |
| "We couldn't find that payment" | reference not in your DB, or a different logged-in user | check the `payments` row and `user_id` |
| Stays "Almost there" | Paystack still says pending | press Check again; check the test payment on the Paystack dashboard |
| "We're checking your payment" | amount or currency did not match | look at the row's `metadata` |
| Page won't load through the tunnel | `DEV_TUNNEL_HOST` not set or dev not restarted | set it, restart |
| Webhook 401 in the logs | wrong key, or `PAYSTACK_WEBHOOK_SECRET` set to the wrong value | use the key from the same Paystack mode |


## Part 5. First-payment fulfilment

After the first successful payment reaches the existing enrolment threshold (currently
₦7,500), `ensureEnrolled` creates the participant row and the payment service attempts to
share the configured Google Drive folder with the account email.

- Helper: `lib/google-drive.ts`
- Folder env: `RESULT_ROOM_DRIVE_FOLDER_ID`
- Service-account env: `GOOGLE_CLIENT_EMAIL`, `GOOGLE_PRIVATE_KEY`
- Participant flag: `participants.drive_access_granted`
- SQL migration: `docs/sql/participants-drive-access.sql`
- WhatsApp invitation shown after enrolment: `NEXT_PUBLIC_RESULT_ROOM_WHATSAPP_URL`

The Drive flag is set only after Google confirms the permission. A failure is logged and
left retryable; later payment verification, webhook delivery, or payment-status refresh
tries again. The WhatsApp invitation is a configured group invite URL, not an API-managed
WhatsApp membership action.

When successful payments reach the full programme fee, the result page routes the
participant to `/goal-planning`. That route checks the full paid amount on the server.
It is currently an access-gated entry page; mount the actual goal-planning experience there
when that feature is ready.

Install the Google client library with `npm install googleapis` (this updates the lockfile).
