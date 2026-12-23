-- =========================================================
-- RESULT ROOM: seat numbers only for people who have paid in full
-- =========================================================
-- New rule: a `participants` row is created at the FIRST payment (that unlocks the Drive folder
-- and the WhatsApp group), but `seat_number` stays NULL until the whole fee is paid.
-- So `seat_number` must be allowed to be NULL. Run once in the Supabase SQL editor,
-- BEFORE deploying the code (otherwise the first-payment insert is rejected).
-- Safe on live data: it only relaxes a constraint, nothing is deleted or rewritten.
-- =========================================================

-- 1) Allow people without a seat yet.
ALTER TABLE public.participants
  ALTER COLUMN seat_number DROP NOT NULL;

-- 2) Seat numbers must stay unique. A UNIQUE constraint/index already allows many NULLs in
--    Postgres, so people waiting for a seat don't clash. This adds one only if none exists.
CREATE UNIQUE INDEX IF NOT EXISTS participants_seat_number_unique
  ON public.participants (seat_number)
  WHERE seat_number IS NOT NULL;

-- 3) Check: seat_number should now say is_nullable = YES.
SELECT column_name, is_nullable, data_type
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'participants' AND column_name = 'seat_number';

-- 4) Check: who has a seat today without having paid the full fee?
--    (Programme fee = 15,500 naira = 1,550,000 kobo. Change it here if the fee changes.)
SELECT p.user_id, p.seat_number, COALESCE(SUM(pay.amount_kobo), 0) AS paid_kobo
FROM public.participants p
LEFT JOIN public.payments pay
  ON pay.user_id = p.user_id AND pay.payment_status = 'SUCCESSFUL'
WHERE p.seat_number IS NOT NULL
GROUP BY p.user_id, p.seat_number
HAVING COALESCE(SUM(pay.amount_kobo), 0) < 1550000
ORDER BY p.seat_number;

-- 5) OPTIONAL, ONLY after you've looked at the list from step 4: take the seat away from
--    people who haven't paid in full. Nothing runs automatically; review first.
-- UPDATE public.participants p
--    SET seat_number = NULL
--  WHERE p.seat_number IS NOT NULL
--    AND COALESCE((SELECT SUM(amount_kobo) FROM public.payments
--                   WHERE user_id = p.user_id AND payment_status = 'SUCCESSFUL'), 0) < 1550000;
