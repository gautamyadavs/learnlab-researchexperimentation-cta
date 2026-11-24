# Supabase dependency inventory and MySQL replacement

This inventory covers application code, all historical SQL files, authentication, deployment and administrative scripts. The original PostgreSQL files remain unchanged as source evidence; new deployments use only `mysql/migrations`. No browser or server application path imports a Supabase SDK.

## Application paths

| Former dependency | Replacement |
| --- | --- |
| `lib/supabase.ts`: browser client, service-role client | Removed; `lib/account-client.ts` uses same-origin auth and `lib/database.ts` is a server-only repository over mysql2 |
| `/auth/login`, `/student/login`, both signup forms, `/auth/confirm`, forgot/reset password, protected layouts and account consumers | Better Auth email/password, verification, recovery and revocable MySQL sessions; no Supabase JWT/local-storage bearer token |
| Dashboard, condition/participant pages and QuestionBankBuilder direct database reads | `/api/research-data` validates named approval and study membership; no generic browser query endpoint |
| `/api/catalog`, `/api/student`, `/api/student-course`, `/api/student-profile` | MySQL reads; verified sessions for personal records; eligibility questions only after current consent, sanitized condition access and continued withdrawn access |
| `/api/student-consent` | Transactional exact snapshot validation, version/affirmations, unique consent and permanent global counting ledger |
| `/api/student-enroll` and deprecated `/api/enroll` | MySQL transaction replaces `enroll_student`; deprecated unauthenticated enrollment stays disabled |
| `/api/student-progress` | MySQL survey/completion transaction replaces `record_student_progress`, validates timing/answers and prevents post-withdrawal research |
| `/api/studies` | Atomic study, membership, conditions and required English item creation; launch validation and material locks |
| `/api/conditions`, `/api/screener-questions`, `/api/survey-questions` | Authorized researcher routes; bank/feature/dependency validation and serialized material changes |
| `/api/admin/researchers`, `/api/researcher-status`, `lib/server-auth.ts` | MySQL approval/admin/membership records; no user-supplied researcher privileges |
| `/api/export`, `/api/export-background-check`, `lib/study-records.ts` | Full MySQL exports without the PostgREST row cap; formula-safe CSV and exact JSON; withdrawal cutoff filters |
| `/api/health`, `lib/rate-limit.ts` | MySQL readiness and shared transactional limits that fail closed |
| `lib/study-disqualification.ts` | Parameterized account/email lookups; saved ineligibility remains permanent |
| OLI linkage / withdrawal previously without dedicated complete API | Separately authorized `/api/oli-link` and atomic `/api/withdraw` |

All consumers of the former browser auth client now use the narrow account adapter. `@supabase/ssr` and `@supabase/supabase-js` are removed from runtime dependencies and the lockfile. `scripts/legacy/seed-supabase-staging.mjs` preserves the old seed as evidence and requires an unavailable legacy SDK if deliberately revived; the active seed entry fails closed. Source PostgreSQL export tooling (`pg`, development dependency) is used only by the explicit read-only migration command. Existing PostgreSQL/PGlite tests remain to validate the source behavior as well as new MySQL integration tests.

## Schema, auth and storage mapping

| Source records | HCII destination |
| --- | --- |
| `auth.users` | Same UUID in `auth_user`, verified-email status and account type; new credential provider row requires password recovery; original source record/hash in restricted migration archive |
| Supabase sessions/recovery/JWT validation | Sessions are not imported; Better Auth owns new `auth_session`, `auth_account`, `auth_verification`, `auth_rate_limit`; auth-only encrypted mail outbox |
| `researchers`, `students`, `app_admins`, approval events | Corresponding MySQL tables, named researcher restriction and server checks |
| `studies`, `study_researchers`, `conditions`, question tables | Corresponding MySQL tables and JSON values; study IDs and locked-material history preserved |
| `study_consents`, consent declines, private consent ledger | Immutable snapshots/history, preserved versions/affirmations and microsecond times, permanent ledger plus locked capacity counter |
| `participants`, screening attempts, disqualifications and screening/survey responses | Corresponding tables with unique enrollment/response constraints, foreign keys and transactional operations |
| Completion/access/withdrawal | Original fields and deadlines plus audit events; consent withdrawal and enrollment status change together |
| OLI linkage | Restricted `oli_linkage`, explicit `linkage_access`, audit events; excluded from ordinary exports |
| Retired `student_profiles`, `demographic_responses`, unknown source columns/tables | Lossless checksummed `migration_source_records` archive, no automatic participation creation |
| Source private IRB configuration | Exact archived source JSON; current fixed app configuration remains in `lib/irb-data.json` |

PostgreSQL RLS/auth.uid/security-definer helpers no longer govern the application. MySQL is reachable only by the service identities; per-user access is enforced in every server route. Runtime SQL grants, unique/foreign-key constraints, immutable-history triggers and application transactions supply the database protection. MySQL does not emulate PostgREST or expose a public database REST interface. The small repository query interface exists only inside the server.

`handle_new_auth_user` is replaced by the MySQL auth-profile trigger. `update_updated_at` becomes MySQL timestamp behavior. `create_irb_study`, `enroll_student`, `record_student_progress` and `take_api_rate_limit` become transaction functions in `lib/mysql/operations.ts`. IRB study/material/consent/participant validation runs in the repository/domain layer while the SQL history guards prevent rewriting consent/assignment. `record_irb_withdrawal` becomes the explicit withdrawal transaction and audit. Remaining source helpers/policies listed below are superseded by endpoint authorization, not executed against MySQL.

The old Vercel-forwarding PHP/Apache artifacts, self-hosted Supabase gateway, PostgreSQL backup and earlier deployment docs are historical. The new CMU route is `deploy/apache/researchexperimentation-mysql.inc`; current runtime environment, container, MySQL grants/backup and auth-mail worker are documented in `HCII_MYSQL_DEPLOYMENT.md`. No legacy cloud deletion instruction authorizes deletion during this task.

## Every historical SQL function, policy and trigger

Entries include superseded definitions so the complete source history can be inspected. The ordered migrations determine the latest PostgreSQL definition; standalone SQL scripts may predate them.

| File:line | Kind | Object |
| --- | --- | --- |
| `supabase/add_background_check.sql:32` | policy | `"bcq_researcher_manage"` |
| `supabase/add_background_check.sql:42` | policy | `"bcq_public_read"` |
| `supabase/add_disqualifications.sql:17` | policy | `"disqualifications_insert"` |
| `supabase/add_disqualifications.sql:21` | policy | `"disqualifications_select"` |
| `supabase/add_disqualifications.sql:25` | policy | `"disqualifications_researcher_read"` |
| `supabase/add_marketplace_robustness.sql:56` | trigger | `student_profiles_updated_at` |
| `supabase/add_marketplace_robustness.sql:77` | policy | `"student_profiles_self"` |
| `supabase/add_marketplace_robustness.sql:82` | policy | `"screening_attempts_researcher_read"` |
| `supabase/add_marketplace_robustness.sql:92` | policy | `"screening_attempts_student_read"` |
| `supabase/add_marketplace_robustness.sql:105` | policy | `"participants_student_read"` |
| `supabase/add_marketplace_robustness.sql:113` | policy | `"survey_responses_student_read"` |
| `supabase/add_marketplace_robustness.sql:128` | policy | `"disqualifications_student_read"` |
| `supabase/add_marketplace_robustness.sql:136` | function | `enroll_student` |
| `supabase/add_students.sql:39` | policy | `"students_self"` |
| `supabase/add_students.sql:43` | policy | `"bcq_responses_insert"` |
| `supabase/add_students.sql:47` | policy | `"bcq_responses_researcher_read"` |
| `supabase/fix_assign_condition.sql:4` | function | `assign_condition` |
| `supabase/migrate_study_researchers.sql:18` | policy | `"study_researchers_member"` |
| `supabase/migrate_study_researchers.sql:51` | policy | `"studies_member"` |
| `supabase/migrate_study_researchers.sql:67` | policy | `"conditions_owner"` |
| `supabase/migrate_study_researchers.sql:83` | policy | `"survey_questions_owner"` |
| `supabase/migrate_study_researchers.sql:100` | policy | `"participants_researcher_read"` |
| `supabase/migrate_study_researchers.sql:116` | policy | `"demographics_researcher_read"` |
| `supabase/migrate_study_researchers.sql:133` | policy | `"survey_responses_researcher_read"` |
| `supabase/migrations/20260825000000_initial_schema.sql:207` | function | `public.update_updated_at` |
| `supabase/migrations/20260825000000_initial_schema.sql:218` | trigger | `studies_updated_at` |
| `supabase/migrations/20260825000000_initial_schema.sql:222` | trigger | `student_profiles_updated_at` |
| `supabase/migrations/20260825000000_initial_schema.sql:226` | function | `public.handle_new_auth_user` |
| `supabase/migrations/20260825000000_initial_schema.sql:253` | function | `public.take_api_rate_limit` |
| `supabase/migrations/20260825000000_initial_schema.sql:305` | trigger | `on_auth_user_created` |
| `supabase/migrations/20260825000000_initial_schema.sql:309` | function | `public.is_approved_study_researcher` |
| `supabase/migrations/20260825000000_initial_schema.sql:326` | function | `public.is_app_admin` |
| `supabase/migrations/20260825000000_initial_schema.sql:356` | policy | `researchers_self_read` |
| `supabase/migrations/20260825000000_initial_schema.sql:359` | policy | `researchers_admin_read` |
| `supabase/migrations/20260825000000_initial_schema.sql:361` | policy | `app_admins_self_read` |
| `supabase/migrations/20260825000000_initial_schema.sql:363` | policy | `approval_events_admin_read` |
| `supabase/migrations/20260825000000_initial_schema.sql:365` | policy | `students_self_read` |
| `supabase/migrations/20260825000000_initial_schema.sql:368` | policy | `students_self_update` |
| `supabase/migrations/20260825000000_initial_schema.sql:370` | policy | `studies_public_read` |
| `supabase/migrations/20260825000000_initial_schema.sql:373` | policy | `studies_researcher_manage` |
| `supabase/migrations/20260825000000_initial_schema.sql:376` | policy | `study_researchers_member_read` |
| `supabase/migrations/20260825000000_initial_schema.sql:385` | policy | `conditions_researcher_manage` |
| `supabase/migrations/20260825000000_initial_schema.sql:389` | policy | `survey_questions_researcher_manage` |
| `supabase/migrations/20260825000000_initial_schema.sql:402` | policy | `screener_questions_researcher_manage` |
| `supabase/migrations/20260825000000_initial_schema.sql:406` | policy | `participants_researcher_read` |
| `supabase/migrations/20260825000000_initial_schema.sql:409` | policy | `participants_student_read` |
| `supabase/migrations/20260825000000_initial_schema.sql:414` | policy | `demographics_researcher_read` |
| `supabase/migrations/20260825000000_initial_schema.sql:422` | policy | `demographics_student_read` |
| `supabase/migrations/20260825000000_initial_schema.sql:429` | policy | `survey_responses_researcher_read` |
| `supabase/migrations/20260825000000_initial_schema.sql:437` | policy | `survey_responses_student_read` |
| `supabase/migrations/20260825000000_initial_schema.sql:444` | policy | `screener_responses_researcher_read` |
| `supabase/migrations/20260825000000_initial_schema.sql:452` | policy | `screener_responses_student_read` |
| `supabase/migrations/20260825000000_initial_schema.sql:459` | policy | `disqualifications_researcher_read` |
| `supabase/migrations/20260825000000_initial_schema.sql:462` | policy | `disqualifications_student_read` |
| `supabase/migrations/20260825000000_initial_schema.sql:467` | policy | `student_profiles_self` |
| `supabase/migrations/20260825000000_initial_schema.sql:470` | policy | `screening_attempts_researcher_read` |
| `supabase/migrations/20260825000000_initial_schema.sql:473` | policy | `screening_attempts_student_read` |
| `supabase/migrations/20260825000000_initial_schema.sql:478` | function | `public.enroll_student` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:16` | function | `private.update_updated_at` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:27` | function | `private.handle_new_auth_user` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:54` | trigger | `studies_updated_at` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:58` | trigger | `student_profiles_updated_at` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:62` | trigger | `on_auth_user_created` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:72` | function | `private.is_approved_study_researcher` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:89` | function | `private.is_app_admin` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:134` | policy | `researchers_read` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:138` | policy | `app_admins_self_read` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:142` | policy | `approval_events_admin_read` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:146` | policy | `students_self_read` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:150` | policy | `students_self_update` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:155` | policy | `studies_anon_read` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:159` | policy | `studies_authenticated_read` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:163` | policy | `studies_researcher_update` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:168` | policy | `studies_researcher_delete` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:172` | policy | `study_researchers_member_read` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:184` | policy | `conditions_researcher_manage` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:189` | policy | `survey_questions_researcher_manage` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:208` | policy | `screener_questions_researcher_manage` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:213` | policy | `participants_read` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:221` | policy | `demographics_read` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:235` | policy | `survey_responses_read` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:249` | policy | `screener_responses_read` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:263` | policy | `disqualifications_read` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:271` | policy | `student_profiles_self` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:276` | policy | `screening_attempts_read` |
| `supabase/migrations/20260901031110_harden_staging_schema.sql:289` | function | `public.take_api_rate_limit` |
| `supabase/migrations/20260902090000_student_demographics.sql:75` | function | `private.handle_new_auth_user` |
| `supabase/migrations/20260902090000_student_demographics.sql:157` | function | `public.enroll_student` |
| `supabase/migrations/20260902104909_retain_enrolled_study_visibility.sql:2` | policy | `studies_authenticated_read` |
| `supabase/migrations/20260902142945_record_consent_before_screening.sql:21` | policy | `study_consents_read` |
| `supabase/migrations/20261019053339_enforce_irb_v1_1.sql:53` | policy | `consent_declines_read` |
| `supabase/migrations/20261019053339_enforce_irb_v1_1.sql:56` | function | `private.irb_pre_consent` |
| `supabase/migrations/20261019053339_enforce_irb_v1_1.sql:67` | function | `private.enforce_irb_study` |
| `supabase/migrations/20261019053339_enforce_irb_v1_1.sql:117` | trigger | `enforce_irb_study` |
| `supabase/migrations/20261019053339_enforce_irb_v1_1.sql:118` | function | `private.enforce_irb_material` |
| `supabase/migrations/20261019053339_enforce_irb_v1_1.sql:167` | trigger | `enforce_irb_conditions` |
| `supabase/migrations/20261019053339_enforce_irb_v1_1.sql:168` | trigger | `enforce_irb_surveys` |
| `supabase/migrations/20261019053339_enforce_irb_v1_1.sql:169` | trigger | `enforce_irb_screeners` |
| `supabase/migrations/20261019053339_enforce_irb_v1_1.sql:173` | function | `private.enforce_irb_consent` |
| `supabase/migrations/20261019053339_enforce_irb_v1_1.sql:205` | trigger | `enforce_irb_consent` |
| `supabase/migrations/20261019053339_enforce_irb_v1_1.sql:206` | function | `private.enforce_irb_participant` |
| `supabase/migrations/20261019053339_enforce_irb_v1_1.sql:225` | trigger | `enforce_irb_participant` |
| `supabase/migrations/20261019053339_enforce_irb_v1_1.sql:226` | function | `private.record_irb_withdrawal` |
| `supabase/migrations/20261019053339_enforce_irb_v1_1.sql:236` | trigger | `record_irb_withdrawal` |
| `supabase/migrations/20261019053339_enforce_irb_v1_1.sql:240` | function | `private.handle_new_auth_user` |
| `supabase/migrations/20261019053339_enforce_irb_v1_1.sql:251` | function | `private.is_approved_study_researcher` |
| `supabase/migrations/20261019053339_enforce_irb_v1_1.sql:264` | function | `public.create_irb_study` |
| `supabase/migrations/20261019053339_enforce_irb_v1_1.sql:289` | function | `public.enroll_student` |
| `supabase/migrations/20261019144000_atomic_research_responses.sql:4` | function | `public.enroll_student` |
| `supabase/migrations/20261019144000_atomic_research_responses.sql:52` | function | `public.record_student_progress` |
| `supabase/schema.sql:130` | function | `update_updated_at` |
| `supabase/schema.sql:140` | trigger | `studies_updated_at` |
| `supabase/schema.sql:162` | policy | `"researchers_self"` |
| `supabase/schema.sql:168` | policy | `"study_researchers_member"` |
| `supabase/schema.sql:174` | policy | `"studies_member"` |
| `supabase/schema.sql:185` | policy | `"studies_public_read"` |
| `supabase/schema.sql:191` | policy | `"conditions_owner"` |
| `supabase/schema.sql:202` | policy | `"conditions_public_read"` |
| `supabase/schema.sql:208` | policy | `"survey_questions_owner"` |
| `supabase/schema.sql:220` | policy | `"survey_questions_public_read"` |
| `supabase/schema.sql:226` | policy | `"participants_researcher_read"` |
| `supabase/schema.sql:237` | policy | `"participants_insert"` |
| `supabase/schema.sql:242` | policy | `"participants_update_own"` |
| `supabase/schema.sql:248` | policy | `"demographics_insert"` |
| `supabase/schema.sql:253` | policy | `"demographics_researcher_read"` |
| `supabase/schema.sql:265` | policy | `"survey_responses_insert"` |
| `supabase/schema.sql:270` | policy | `"survey_responses_researcher_read"` |
| `supabase/schema.sql:284` | function | `assign_condition` |

Maintained-auth integration references: [Better Auth MySQL](https://better-auth.com/docs/adapters/mysql), [Next.js integration](https://better-auth.com/docs/integrations/next), [security](https://better-auth.com/docs/reference/security). The installed Next.js route/proxy/authentication guides were read before implementation and after the security update. `scripts/filter-oli-research.ts` adds a controlled, still-identifiable OLI research cutoff stage; it neither anonymizes nor uploads data to DataShop.
