# Onboarding

Flow: sign up -> verify email -> log in -> `/protected` -> redirected to `/onboarding` until `user_profiles.onboarding_status = 'completed'`.

| Step | id | Writes to |
|---|---|---|
| 1 | `basics` | `user_profiles`: full_name, username, country, current_occupation |
| 2 | `about` | `user_profiles`: avatar_url, bio, skills, interests |
| 3 | `preferences` | `user_preferences`: timezone, preferred_language, notification_preferences, theme |
| 4 | `ai` (skippable) | `user_ai_preferences` (row created only when saved) |
| 5 | `agreements` | `user_policy_acceptances` + completion fields (server) |

`five_am_club_preferences` is deliberately not touched.

## Code layout
- `Queries/supabase/onboarding.action.ts`: browser Supabase calls for the user's own data (RLS applies)
- `Queries/api/onboarding.api.ts`: fetch wrappers for the API routes below
- `Queries/reactQueries/onboarding.queries.ts`: React Query hooks (the only thing components import)
- `app/api/onboarding/*/route.ts`: thin HTTP handlers (auth, validation, status codes)
- `lib/api/http.ts`: same-origin check, session auth, JSON parsing, response envelope
- `lib/onboarding/service.server.ts`: business logic, no HTTP/Next imports, reusable elsewhere
- `lib/onboarding/transitions.ts`: pure step-transition rules
- `lib/onboarding/repository.server.ts`: the privileged DB queries
- `lib/onboarding/request-schemas.ts`, `config.ts`, `validate.ts`, `policies.server.ts`
- `lib/supabase/admin.ts`: service-role client (server only)
- `components/onboarding/*`, `app/onboarding/*`, `components/onboarding/onboarding-gate.tsx`

## API (all POST, JSON, session cookie required)
| Route | Body | Does |
|---|---|---|
| `/api/onboarding/step` | `{ "step": "about" }` | moves progress forward one step (never backwards, never skipping) |
| `/api/onboarding/policies` | `{ "accepted": true }` | records acceptance of the published policy versions (insert-only) |
| `/api/onboarding/complete` | `{}` | completes onboarding if on the last step, basics valid and policies accepted |

Responses: `{ ok: true, data }` or `{ ok: false, error: { code, message, details? } }`.
Statuses: 400 validation / invalid JSON, 401 not signed in, 403 foreign origin, 404 no profile,
409 already completed, 413 body too large, 415 not JSON, 422 rule violation
(`invalid_transition`, `profile_incomplete`, `policies_not_accepted`), 500 server/database error.
The user is always taken from the session; a `user_id` in the body is rejected.

## Setup
1. Env (see `.env.example`): `SUPABASE_SERVICE_ROLE_KEY`, `TERMS_POLICY_VERSION`, `PRIVACY_POLICY_VERSION` (+ optional `NEXT_PUBLIC_TERMS_URL`, `NEXT_PUBLIC_PRIVACY_URL`).
2. Database grants for the **service role** (server only). Newer Supabase projects no longer grant
   `service_role` on new tables automatically. Check:
   ```sql
   select has_table_privilege('service_role','public.user_profiles','SELECT') as profiles_select,
          has_table_privilege('service_role','public.user_profiles','UPDATE') as profiles_update,
          has_table_privilege('service_role','public.user_policy_acceptances','SELECT') as acc_select,
          has_table_privilege('service_role','public.user_policy_acceptances','INSERT') as acc_insert;
   ```
   Any `false` -> run only what is missing (no change for `anon`/`authenticated`, RLS untouched):
   ```sql
   grant select, update on public.user_profiles to service_role;
   grant select, insert on public.user_policy_acceptances to service_role;
   ```
   If all are `true`, `SUPABASE_SERVICE_ROLE_KEY` is not the service-role key (restart the dev server after fixing it).
3. Confirm against your database before shipping:
   - `onboarding_current_step` accepts the step ids in `lib/onboarding/config.ts` (basics, about, preferences, ai, agreements).
   - `policy_type` values in `POLICY_DOCS` (`terms_of_service`, `privacy_policy`) match your policy identifiers.
   - Clients may update the permitted profile columns, `user_preferences`, and insert/update `user_ai_preferences` for their own row.
   - Profile photos are stored on Cloudinary (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, server only). The browser posts the file to `/api/profile/avatar`, which checks type and size, uploads it signed, and returns the URL; only that URL is saved in `user_profiles.avatar_url`. Photo is optional; failures don't block.
