# Result Room payment system

How the payment flow works, why it was built this way, and every state it can be in.
Written against the `payments` and `participants` schema (RESULT ROOM 3.0).

**Status:** everything is built except the payment-provider adapter. Until you write it,
payments answer `501 payment_provider_not_configured`, and the app never pretends a
payment worked.

---

## 1. Plain-English summary

1. A person finishes onboarding and lands on the payment page.
2. They choose: pay in full (₦15,500), pay an initial amount (₦7,500), or type their own
   amount (at least ₦7,500).
3. We save a **PENDING** payment in our database first, then send them to the provider's
   checkout.
4. When they come back (and also when the provider calls our webhook), we **ask the
   provider what really happened** and only then mark the payment **SUCCESSFUL**.
5. The first time their successful payments reach ₦7,500 they get a **seat**: a row in
   `participants` with a seat number.
6. If they paid less than ₦15,500, they can come back and pay the balance later.

The rule behind every step: **the browser is never trusted about money.** The amount, the
user and the result all come from the server and the provider.

---

## 2. What the schema gives us (review)

| Schema feature | How the flow uses it |
| --- | --- |
| `payments.provider_reference UNIQUE` | The idempotency anchor. One checkout = one reference = one row. A second attempt to record the same reference fails instead of duplicating. |
| `payments.amount_kobo BIGINT CHECK > 0` | We store kobo (₦ × 100). The app talks in whole naira and converts at the edge (`toKobo`, `fromKobo`). |
| `payments.payment_status` | PENDING, SUCCESSFUL, FAILED, REVERSED. See section 4. |
| `payments.verified_at` | Set when the provider confirmed the payment (the provider's paid time when it gives one). |
| `payments.metadata JSONB` | Holds what the schema has no column for: the chosen option, provider name, flags (see 6). |
| `participants.user_id UNIQUE` | A person can only be enrolled once. |
| `participants.enrollment_payment_id UNIQUE NOT NULL` | Each enrolment points at the one payment that earned the seat. |
| `participants.seat_number UNIQUE` | Two people can never share a seat; our seat allocation retries on a clash. |
| RLS: users `SELECT` own rows only, no write policies | Signed-in users can read their own payments. Every write is done by the server with the service-role key. |
| `ON DELETE RESTRICT` to `user_profiles` | A person with payment records cannot be deleted from `user_profiles` until those are dealt with. Plan account deletion around this. |

### Gaps found in the schema

1. **`service_role` has no GRANT on the new tables.** Supabase no longer grants new tables
   automatically. Without it every payment write fails with `42501`. Fix:
   `docs/sql/payments-service-role-grants.sql` (the only database change needed).
2. **No `updated_at` trigger.** The app sets `updated_at` itself on every update.
3. **No column for "which option" or "which provider".** Stored in `metadata` instead.
   No table change was made.
4. **Nothing in the database stops total payments passing ₦15,500.** The app checks it
   before starting a checkout, and flags it afterwards if two checkouts both succeed (6).
5. **No seat limit.** The schema has no cap on seats. Tell me if there is one.
6. **No currency column.** The app assumes NGN throughout and rejects any other currency
   the provider reports.

Nothing here weakens RLS or adds permissions for signed-in users.

---

## 3. How it was built (files)

```
lib/payment/config.ts              prices, options, kobo conversion, paymentRules(), validatePayment()
lib/payment/standing.ts            PURE: rows -> the states the app shows (summarize())
lib/payment/repository.server.ts   ALL database access for payments and participants
lib/payment/service.server.ts      the rules: initiate, settle, enrol, webhook
lib/payment/provider.server.ts     the provider interface (initialize, verify, parseWebhook)
lib/payment/request-schemas.ts     checks the shape of incoming JSON
app/api/payment/initiate/route.ts  start a checkout
app/api/payment/verify/route.ts    settle one of your payments, report how it ended
app/api/payment/status/route.ts    how much have I paid, am I enrolled
app/api/payment/webhook/route.ts   called BY the provider (no login, signature instead)
lib/supabase/proxy.ts              lets only the webhook path through without a session
components/payment/payment-gate.tsx   picks what the payment page shows from your standing
components/payment/payment-flow.tsx   the options and dial pad (now aware of what you already paid)
components/payment/result-view.tsx    the page you return to after checkout
Queries/api/payment.api.ts, Queries/reactQueries/payment.queries.ts   browser side
docs/sql/payments-service-role-grants.sql
```

Layers, from the outside in:

```
Browser  ->  API route  ->  service (rules)  ->  repository (SQL)  ->  Supabase
                              |
                              +->  provider adapter  ->  payment provider
```

- **Route:** same-origin check, session, rate limit, JSON shape. No rules.
- **Service:** every money rule. Never imports a framework.
- **Repository:** queries only. A missing GRANT becomes a safe 500 that logs the fix.
- **`standing.ts`:** pure functions, so the states are easy to test.

### Why these choices

| Decision | Reason |
| --- | --- |
| Save PENDING **before** calling the provider | A webhook can then never arrive for a reference we don't know. If the provider call fails, the row is closed as FAILED so it doesn't look open. |
| Re-ask the provider before believing anything | A redirect URL or webhook body can be forged. The webhook only tells us *which* reference to check. |
| Check amount, currency and owner on the provider's answer | If money moved but not what we recorded, we do **not** mark it successful. We flag it for a person (state `review`). |
| One `settlePayment` function for redirect, webhook and refresh | Any order, any number of times, same end state. |
| Conditional updates (`UPDATE ... WHERE payment_status IN (...)`) | Two requests settling at once: only one moves the row; the other sees it already moved. |
| Enrolment is repairable | If the server crashes after SUCCESSFUL but before the seat is created, the next verify or webhook creates the seat. |
| Seat = highest seat + 1, retry on unique clash | The `UNIQUE` constraint is the real guard; the retry handles two people finishing at the same moment. No migration needed. |
| Refreshing the result page does **not** re-ask the provider about a paid payment | Saves provider calls. Reversals arrive by webhook, which does re-ask. |

---

## 4. The states

There are three layers. They are kept separate on purpose.

### 4.1 Payment status (one row in `payments`)

| Status | Meaning | Moves to |
| --- | --- | --- |
| **PENDING** | Checkout started, no final answer yet | SUCCESSFUL, FAILED |
| **SUCCESSFUL** | The provider confirmed the right amount, currency and owner | REVERSED |
| **FAILED** | The provider said it failed, or the checkout never opened | SUCCESSFUL (if the provider later says it was paid) |
| **REVERSED** | A paid payment was returned (refund or chargeback) | none (end) |

```
 PENDING --success--> SUCCESSFUL --reversal (webhook)--> REVERSED
    |                     ^
    +--failed--> FAILED --+ (provider later says paid)
```

### 4.2 What the API reports for a payment (`verify`)

| `status` | From | What the person sees |
| --- | --- | --- |
| `pending` | PENDING | "Almost there": the page checks again every 4 seconds, up to about a minute |
| `success` | SUCCESSFUL | "Payment received", total paid, balance, seat number |
| `failed` | FAILED | "Payment didn't go through", Try again |
| `reversed` | REVERSED | "Payment reversed" |
| `review` | amount / currency / owner mismatch | "We're checking your payment". Money is safe, the team follows up |

### 4.3 Standing (the person, from all their payments)

| Standing | Rule | Payment page shows |
| --- | --- | --- |
| `not_started` | Nothing paid, nothing open | The options |
| `processing` | Nothing paid yet, a checkout opened in the last 24 hours | The options, plus "you have a payment in progress" |
| `partially_paid` | Paid something, balance left | Balance banner; "Pay the balance" and "Other" only |
| `paid_in_full` | Paid ₦15,500 or more | "You're all set" and the seat number |
| `needs_attention` | A flag is set (see 6) | Handled by a person |

A checkout still PENDING after 24 hours counts as abandoned, so it no longer makes the
standing `processing`.

### 4.4 Enrolment (`participants`)

| State | Meaning |
| --- | --- |
| *no row* | Not enrolled: paid less than ₦7,500 so far |
| **ACTIVE** | Enrolled. Created automatically on the first successful payment that brings the total to ₦7,500 or more |
| **PAUSED**, **COMPLETED**, **REMOVED** | Set by a person or a later feature. The payment code never changes them |

---

## 5. Walkthroughs

**A. Pay in full.** Choose full, review, confirm. PENDING row (1,550,000 kobo), redirect to
checkout, pay, return. `verify` asks the provider, row becomes SUCCESSFUL, seat created.
Standing: `paid_in_full`.

**B. Initial payment, then the balance.** First payment ₦7,500: SUCCESSFUL, seat created,
standing `partially_paid`, balance ₦8,000. Returning to `/payment` shows the balance banner;
"full" now means ₦8,000 and "initial" is gone. After paying ₦8,000: `paid_in_full`.

**C. Small last instalment.** Paid ₦13,500, balance ₦2,000. The ₦7,500 floor drops to the
balance, so ₦2,000 is payable.

**D. Closed the tab before returning.** The provider's webhook still arrives, is checked,
and settles the payment. Nothing depends on the browser coming back.

**E. Provider down.** `initialize` throws: the PENDING row becomes FAILED, the person sees
"couldn't reach the payment provider". No money moved.

**F. Webhook only, redirect never.** Same as D.

**G. Webhook and redirect at the same moment.** Both call `settlePayment`; only one moves
the row, the other reads the result. One seat.

---

## 6. Things that need a person

| Flag | Cause | What to do |
| --- | --- | --- |
| `payment_under_review` | The provider's amount, currency or owner didn't match our record | Check the provider dashboard. `metadata` on the row has `reviewReason`, `providerAmount`, `providerCurrency`. The payment stays PENDING until you decide |
| `overpaid` | Two checkouts both succeeded and the total is above ₦15,500 | Refund the difference at the provider. The row has `metadata.overpaid = true` |
| `enrolled_below_minimum` | A reversal took successful payments under ₦7,500 for someone with a seat | Decide: collect the difference or set the participant to REMOVED. Nothing is changed automatically |

Look for these lines in your logs: `[payment] MISMATCH`, and `could not allocate a seat`.

---

## 7. Safety rules in the code

- The user id comes from the session (or from OUR row for a webhook), never from the request.
- The amount is re-checked on the server, against what the person has already paid.
- A reference can only be settled by its owner. A wrong one and a missing one both answer
  404, so references can't be probed.
- Webhook: raw body, signature checked by the provider adapter, rate limited per IP (600 a
  minute), body size capped (100 KB), unknown references acknowledged so the provider stops
  retrying, server errors returned so it retries.
- At most 3 open checkouts in 15 minutes per person (429 after that).
- Payment routes: 20 requests a minute per user.
- The service-role key stays on the server. Signed-in users still can only read their own rows.

---

## 8. What you do next

1. **Run the SQL:** `docs/sql/payments-service-role-grants.sql` in the Supabase SQL editor.
2. **Pick a provider** and tell me which (Paystack, Flutterwave, Stripe, other). I will write
   the adapter: one file with `initialize`, `verify` and `parseWebhook`, returned from
   `getProvider()` in `lib/payment/provider.server.ts`.
3. **Add the provider's domains** to the CSP in `next.config.ts` (see the other doc).
4. **Register the webhook URL** in the provider dashboard:
   `https://YOUR-DOMAIN/api/payment/webhook`
5. **Set the env vars** in `.env.example` (`PAYMENT_PROVIDER`, the secret key, the webhook secret).
6. **Test in the provider's test mode:** pay in full; initial then balance; close the tab
   before returning; fail a card; refresh the result page.

## 9. What was tested, and what was not

Tested (23 checks, with an in-memory stand-in for Supabase and a fake provider):
amount rules, PENDING-first, failed provider call, onboarding gate, open-checkout cap,
success and repeat, five settles at once, seat clash retry, mismatched amount / currency /
owner, other people's references, FAILED to SUCCESSFUL, crash repair, instalments, overpay,
webhook signature, reversal, the status and webhook routes, and a missing-GRANT error.

**Not tested:** a real Supabase database (so real concurrent writes), a real provider, the
real checkout redirect, and the screens in a running browser. The stand-in runs requests one
at a time, so true parallel races are only guarded by the database constraints and the
conditional updates, not proven by these tests.
