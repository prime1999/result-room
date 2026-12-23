# Result Room 2.0 + 3.0 on one Paystack account

What was checked, what changed, and what you still have to do. 3.0 was audited from this code.
**2.0 was audited only from the `initialize` route you pasted**: its webhook, callback, verify route
and database schema were not in either zip, so anything about them below is marked "check".

## 1. Architecture map

| | Result Room 3.0 (this app) | Result Room 2.0 (pasted route only) |
|---|---|---|
| Start a payment | `POST /api/payment/initiate` | `POST` route that calls Paystack directly |
| Reference | we create it: `rr-<32 hex>`, saved as a PENDING row first | Paystack generates it (no `reference` is sent), no row saved first |
| Callback | `${APP_URL}/payment/result` | `${APP_URL}/result-room/payment/callback` |
| Webhook | `POST /api/payment/webhook` | not in the files (check) |
| Records | `payments`, `participants(user_id, enrollment_payment_id, seat_number, participant_status, drive_access_granted)` | `rooms`, `room_settings`, `participants(room_id, total_paid, balance, status, seat_number)` |
| Amounts | kobo in the DB, naira in code | kobo in the DB |

Both use `PAYSTACK_SECRET_KEY`. The callback URLs differ, so the browser return paths never collide.

## 2. Findings

**Real problem, fixed (3.0):** Paystack has one webhook URL per mode and sends it every event of the
account. If it points at 3.0, a 2.0 payment arrives as an "unknown reference", and 3.0 used to
acknowledge it with `200` and drop it. 2.0 never saw it. If it points at 2.0, the reverse happens to 3.0.

**Real problem, needs a decision from you (database):** both apps use a table named `participants`
with different columns. If they share ONE Supabase project they cannot both work. Run
`docs/sql/audit-shared-database.sql` (read-only) in each project. Separate projects: nothing to do.
Same project: tell me and we rename/merge, do not just deploy.

**3.0 checks that already held (and are covered by tests):**
- Settling is safe to run twice at once: a status update that only applies from `PENDING/FAILED`, a unique
  participant per user, unique seats. Webhook before callback or callback before webhook gives the same end state.
- Amount, currency and owner are compared with what Paystack says before anything is marked paid.
  A mismatch goes to `review` and credits nothing.
- A reversal sets the payment to `REVERSED`, keeps the participant, and flags the person
  (`needs_attention`). It does NOT remove Drive or WhatsApp access: that stays a manual decision.
- Abandoned checkouts are re-checked when the person opens the payment page.
- Missing keys give a clear server log and a `501` to the browser; no key is ever sent to the browser.

**2.0 route (from the paste), for you to fix on the 2.0 side. I did not touch it:**
1. Follow-up payments: `amount % 100000 === 0` is true for `0` and for negative multiples (`-100000`).
   Add `amount > 0`. (The first-payment branch is protected by the minimum.)
2. `callback_url` is built from `process.env.APP_URL`; if it is missing the URL becomes `undefined/result-room/...`.
3. Two checkouts opened at the same time can both pass the balance check and overpay. 3.0 limits open checkouts
   and flags overpayment; 2.0 has no equivalent.
4. Its callback/webhook must refuse references starting with `rr-` and require `metadata.roomId`, so a 3.0 payment
   (same account, same user id) can never credit a 2.0 room. 3.0 now marks its checkouts with `metadata.system = "rr3"`.

## 3. What changed in 3.0

| File | Why |
|---|---|
| `lib/payment/service.server.ts` | `handleWebhook` decides who owns an event; the metadata `system` marker; seats only after full payment |
| `lib/payment/webhook-forward.server.ts` (new) | hands events that are not 3.0's to Result Room 2.0, untouched |
| `app/api/payment/webhook/route.ts` | passes the request host (so a forward URL that loops back is refused) |
| `lib/payment/provider.server.ts`, `providers/paystack.server.ts` | read/send `metadata.system` |
| `lib/payment/repository.server.ts`, `standing.ts` | nullable seat, `claimSeat`, null-safe `maxSeat` |
| `components/payment/*`, `components/countdown/member-actions.tsx`, `app/receipt/page.tsx` | show a seat only when there is one |
| `docs/sql/participants-seat-after-full-payment.sql` (new) | `seat_number` must allow NULL |
| `docs/sql/audit-shared-database.sql` (new) | read-only schema checks |
| `.env.example` | `RESULT_ROOM_2_WEBHOOK_URL` |

## 4. Webhook routing (3.0)

Signature first (bad signature: `401`, nothing forwarded). Then:
1. Reference exists in OUR `payments` table: settle it here (Paystack is asked again; the webhook body is never trusted).
2. Looks like ours (`rr-`) but unknown: acknowledge, touch nothing.
3. Anything else (2.0, the dashboard, transfers...): POST the same raw body and the original signature headers to
   `RESULT_ROOM_2_WEBHOOK_URL`. If that fails we answer `502`, so Paystack retries (live: 4 tries 3 minutes apart, then hourly for 72 hours).
   A request that already carries `x-rr-forwarded-by` is never forwarded again.

Ownership is decided by OUR database, not by the prefix and not by metadata.

**Paystack dashboard** (do test mode first, live last):
- Easiest if your account has it: Webhook Endpoints API (`POST /integration/webhooks/endpoints`), one URL per app.
  Both URLs then receive the same events and each app ignores references it doesn't own. It answers `403` on accounts without it.
- Otherwise keep ONE URL. Either (a) point it at 3.0 and set `RESULT_ROOM_2_WEBHOOK_URL` to 2.0's webhook, or (b) leave it at 2.0
  and add to 2.0's webhook, after its signature check: if the reference starts with `rr-`, POST the raw body and the two
  `x-paystack-signature` / `paystack-signature` headers to `https://<3.0>/api/payment/webhook` and return its status.
  (b) changes nothing for 2.0 until 3.0 is live, so it is the lower-risk first step.
- Test and live have separate webhook URLs and separate signing secrets.

## 5. Environment variables

- Reused as they are: `PAYMENT_PROVIDER`, `PAYSTACK_SECRET_KEY`, `PAYSTACK_WEBHOOK_SECRET`, `APP_URL`.
- New (optional): `RESULT_ROOM_2_WEBHOOK_URL`: full `https://` URL of 2.0's webhook. Server only.

## 6. Seats

The `participants` row is created at the first payment (that unlocks Drive and WhatsApp) with `seat_number` empty.
The seat is given only when successful payments cover the whole fee, in the order people finish paying. A seat, once
given, is never taken away by the code. Run `docs/sql/participants-seat-after-full-payment.sql` BEFORE deploying.
The "50 slots" limit is not enforced anywhere in the code.

## 7. Tests run (fake database and fake Paystack, no real calls): 69 checks, all passing

Seats (12): first payment gives no seat, balance gives it, full-in-one-go, order of finishing, concurrent completion, five
parallel settles of one person, taken-number retry, repair after a crash, under-minimum creates nothing, reversal keeps the seat,
Drive down does not affect payment or seat. Router (13): own payment not forwarded, duplicate delivery, 2.0 reference forwarded
byte-for-byte with its signature, unknown event types forwarded, unknown `rr-` acknowledged, bad signature = 401 and no forward,
no loops, 2.0 down = 502 retry, no URL configured, bad URLs refused, foreign `system` marker goes to review, a 2.0 reference can
never settle through 3.0. Existing suites (44): payment rules, settle/idempotency, reconcile, Paystack adapter, signatures, reversal.

Not tested: a real Next build or type-check, real Supabase, real Paystack test mode, the Drive API. Test plan for test mode:
one 7,500 initial payment, then the balance; one full payment; one 2.0 payment while the webhook points at 3.0; an abandoned checkout;
a refund from the dashboard; the same webhook re-sent from Developers > Webhooks.

## 8. Remaining risks and manual steps

1. Run the two SQL files; run the audit SQL in the 2.0 project too.
2. Decide the webhook route (section 4); set `RESULT_ROOM_2_WEBHOOK_URL` if you pick (a).
3. 2.0 fixes in section 2 (they live in 2.0).
4. People who got a seat at the first payment before this change keep it. Step 4 of the seat SQL lists them; step 5 can clear them.
5. A reversal does not remove Drive/WhatsApp access.
6. The WhatsApp link is `NEXT_PUBLIC_...`, so anyone who opens the page source of the success screen can read it. Move it server-side if the group must stay private.
