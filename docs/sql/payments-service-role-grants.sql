-- =========================================================
-- RESULT ROOM: service_role access for payments and participants
-- =========================================================
-- Why this file exists
--   Your schema file grants authenticated users SELECT only, and it adds no policy for
--   writes. That is right: money and seats must only be written by the trusted backend.
--   But since 30 May 2026 Supabase no longer auto-grants new public tables to
--   service_role, so the backend gets "permission denied for table payments" (code 42501)
--   until it is granted explicitly.
--
-- This grants the trusted backend access to write payment and participant rows.
-- The Drive-sharing tracking column is added separately by
-- docs/sql/participants-drive-access.sql.
--
-- Run it once in the Supabase SQL editor.
-- =========================================================

GRANT SELECT, INSERT, UPDATE ON public.payments     TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.participants TO service_role;

-- Deliberately NOT granted: DELETE. The app never deletes payment or enrolment records.

-- Check (both rows should show true for select, insert and update):
SELECT
  t.tbl,
  has_table_privilege('service_role', t.tbl, 'SELECT') AS can_select,
  has_table_privilege('service_role', t.tbl, 'INSERT') AS can_insert,
  has_table_privilege('service_role', t.tbl, 'UPDATE') AS can_update
FROM (VALUES ('public.payments'), ('public.participants')) AS t(tbl);
