-- Result Room: track whether Google Drive folder sharing succeeded.
-- Run once in the Supabase SQL editor.
ALTER TABLE public.participants
  ADD COLUMN IF NOT EXISTS drive_access_granted boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.participants.drive_access_granted IS
  'True only after the backend successfully grants this participant Google Drive folder access.';
