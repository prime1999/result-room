-- =========================================================
-- READ-ONLY checks: can Result Room 2.0 and 3.0 share one Supabase project?
-- =========================================================
-- Run in the SQL editor of EACH Supabase project the two apps use. These are SELECTs only.
-- 2.0 (from its initialize route) reads:   rooms, room_settings, participants(room_id, total_paid, balance, status, seat_number)
-- 3.0 (this app) reads/writes:             payments, participants(user_id, enrollment_payment_id, seat_number, participant_status, joined_at, drive_access_granted)
-- Both use a table called `participants` with DIFFERENT columns. If both apps point at the SAME
-- project, that is a real collision to resolve before launch.

-- 1) Which of these tables exist here, and with which columns?
SELECT table_name, column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('participants', 'payments', 'rooms', 'room_settings')
ORDER BY table_name, ordinal_position;

-- 2) Constraints on participants / payments (unique + not null that matter for seats and references)
SELECT conrelid::regclass AS table_name, conname, pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE conrelid IN ('public.participants'::regclass, 'public.payments'::regclass);

SELECT tablename, indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public' AND tablename IN ('participants', 'payments');

-- 3) Reference formats already stored (3.0 uses rr-<32 hex>; anything else is not from 3.0)
SELECT (provider_reference LIKE 'rr-%') AS is_rr3_format, count(*)
FROM public.payments
GROUP BY 1;
