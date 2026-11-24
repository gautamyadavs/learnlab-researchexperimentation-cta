# START HERE (Local Antigravity & Operator Runbook) — Native Theoretical CTA Course on `learnlab.org/researchexperimentation`

**Prepared:** November 24, 2026  
**Target Production URL:** `https://learnlab.org/researchexperimentation`  
**HCII Server:** `gyadav@hcii-simon-02.andrew.cmu.edu` (RHEL 8.10 x86_64, MariaDB 10.11.18, socket `/var/lib/mysql/mysql.sock`, production schema `learnlab_research`)  
**Why This Repo Was Transferred from Cloud to Local:** `hcii-simon-02.andrew.cmu.edu` is reachable only over CMU's **Cisco AnyConnect VPN** + authenticated local SSH/sudo terminal session, and outbound npm/Node downloads from `hcii-simon-02` are blocked by firewall. Therefore, the complete Next.js 16.4.3 (`NEXT_PUBLIC_BASE_PATH=/researchexperimentation`) Linux x86_64 glibc release payload has **already been compiled, verified, and checksum-pinned inside this repository** at `build/cta-v1.1/cta-native-payload.tar.gz`.

> [!IMPORTANT]
> **Assessment Security:** `lib/courses/theoretical-cta-v1.json` and `build/cta-v1.1/cta-native-payload.tar.gz` contain all 60 psychometrically matched assessment items and server-side answer keys (`Form_A` through `Form_F`). Keep this repository **strictly PRIVATE** (`isPrivate: true`) and never push raw `theoretical-cta-v1.json` to the public `gautamyadavs/ab-platform` repository.

---

## 1. Quick-Start Prompt for Your Local Antigravity Agent (or 1-Command Terminal Deploy)

Once **Cisco AnyConnect VPN** is connected on your computer:

### Option A — Run the 1-Command Turnkey Deployer in Your Local Terminal
Open Terminal inside this repository folder and run:
```bash
bash deploy/scripts/deploy-cta-from-local.sh --seed-cta-study
```
What this script does automatically (while keeping all SSH/sudo/MariaDB passwords strictly inside your local terminal):
1. Verifies local SHA-256 checksums (`build/cta-v1.1/SHA256SUMS`):
   - `cta-native-payload.tar.gz`: `1ca6f5cd39f4f17e32df5acf28de4a96d689e391774b465105d1727113b8e223`
   - `update-hcii-cta-native-course.sh`: `7705b09651290cd4a7fc4afcf13dc94753981197e394ed2655f8165ff4378f6a`
2. Opens a multiplexed SSH session to `gyadav@hcii-simon-02.andrew.cmu.edu` and uploads the 38 MB Linux x64 release archive + HCII root scripts to `/home/gyadav/learnlab-research-stage/production/`.
3. Rehearses encrypted HCII staging backup/restore (`prepare-hcii-synthetic-restore.cjs` + `mysql-backup-verify.cjs`) if `/home/gyadav/learnlab-research-stage/stage.env` is present.
4. Runs `sudo bash .../update-hcii-cta-native-course.sh ... --seed-cta-study`, which:
   - Takes a fresh encrypted production backup (`systemctl start learnlab-mysql-backup.service` under `/var/backups/learnlab-mysql`).
   - Stops `learnlab-app.service`, runs `migrate.cjs` with `/etc/learnlab/migration.env` (applying `007` if not yet applied + **`008_native_course_delivery.sql`**), and applies **`deploy/mysql-grants-008-native-course.sql`** so `'learnlab_app'@'localhost'` has restricted runtime `SELECT`/`INSERT`/`UPDATE` privileges on the new `008` tables & research views (and zero `DELETE`/`UPDATE` on append-only `course_item_interactions`).
   - Preserves the previous `/opt/learnlab/current` release for instant rollback, copies prior hashed `.next/static` chunks forward, switches `/opt/learnlab/current` atomically to `/opt/learnlab/releases/20261124-cta-v1.1-1ca6f5cd39f4/app`, and restarts `learnlab-app.service`.
   - Verifies local & public `/researchexperimentation/api/health` (`irbVersion: "1.3"`, `consentRevision: 13`), static video serving (`/researchexperimentation/courses/theoretical-cta-v1/media/topic1.mp4`), `cta-production-check.cjs`, and `mail-check.cjs`.
   - Seeds the 2-condition **Theoretical Cognitive Task Analysis** study in `draft` mode under `gyadav@andrew.cmu.edu` (and shares `study_researchers` access with any other approved protocol personnel such as Ken Koedinger).

### Option B — Prompt for a Local Antigravity Desktop Session on Your Computer
If you open this folder in **Antigravity Desktop** on your Mac/PC so the local agent can run terminal commands over your Cisco VPN, paste:
> *"Read `docs/HCII_CTA_NATIVE_COURSE_HANDOFF_2026-11-24.md` and `AGENTS.md`. My Cisco AnyConnect VPN is connected. Deploy the pre-built release in `build/cta-v1.1/cta-native-payload.tar.gz` to `gyadav@hcii-simon-02.andrew.cmu.edu` using `deploy/scripts/deploy-cta-from-local.sh --seed-cta-study` (prompt me or let me enter SSH/sudo/MariaDB passwords interactively in the terminal), verify `/researchexperimentation/api/health` and all Researcher Dashboard exports, and confirm when ready to enable `LEARNLAB_RESEARCH_ENABLED=true`."*

---

## 2. Enabling Learner Research Collection & Launching the Study

By design (matching the HCII IRB v1.3 rollout architecture), installing code updates does **not** silently flip `LEARNLAB_RESEARCH_ENABLED` if it is currently `false` in `/etc/learnlab/studies.env`.

When you are ready to test full end-to-end learner consent, enrollment, course telemetry, and live exports (or launch the study):

1. **Enable research collection on HCII (`LEARNLAB_WRITES_ENABLED=true` and `LEARNLAB_RESEARCH_ENABLED=true`):**
   ```bash
   ssh -t gyadav@hcii-simon-02.andrew.cmu.edu \
     "sudo bash /home/gyadav/learnlab-research-stage/production/set-hcii-research-collection.sh true"
   ```
   Verify `researchCollectionEnabled: true` at `https://learnlab.org/researchexperimentation/api/health`. (You can pause collection anytime by passing `false`.)
2. **Review & Launch the Theoretical CTA Study in the Researcher Dashboard:**
   - Sign in as admin/PI (`gyadav@andrew.cmu.edu`) at `https://learnlab.org/researchexperimentation/auth/login`.
   - Open `https://learnlab.org/researchexperimentation/dashboard`.
   - Locate **LearnLab Learning Study: Theoretical Cognitive Task Analysis** (seeded in `draft` mode with **Passive Emphasis** vs. **Active Emphasis**, 50 seats/arm, 60 minutes, 1 session, 1 month access, and required English comprehension screener Bank ID 2).
   - Optionally open **Eligibility screener** or **Surveys** to add any approved Pre-Learning / Post-Participation bank questions, then click **Launch** (`status = 'active'`).

---

## 3. Admin & Researcher Dashboard Database Sync and Exports

All learner interactions, page-view heartbeats, optional-drawer opens, video plays, and Pre-Test/Post-Test submissions write directly to HCII MariaDB (`learnlab_research`) and are immediately downloadable from:
`https://learnlab.org/researchexperimentation/dashboard/studies/<study-id>/participants`

### Who Can View & Export
- **Approved App Admins (`app_admins` + `researchers.approval_status = 'approved'` in `STUDY_PERSONNEL`, e.g., `gyadav@andrew.cmu.edu`)**: Automatically see **every** study across `learnlab_research` in `/dashboard` and can download every export file—even if another approved protocol researcher created the study (`lib/server-auth.ts`, `app/api/research-data/route.ts`). Suspended or unapproved accounts remain strictly `403 Forbidden`.
- **Co-Researchers (`study_researchers`, e.g., Ken Koedinger)**: Can be granted access in 1 click from the **Study team access** bar on the study's `Participants` page (`POST /api/study-researchers`), or automatically when `seed-production-cta-study.cjs` runs.

### Downloadable Files on `Participants & Research Exports`
1. **DataShop XML v4 (Anonymized + Condition/Form Fields)** (`/api/export-datashop?studyId=<id>&customFields=true`):
   - Valid `tutor_message_v4.xsd` XML using persistent anonymized IDs (`Stu_<10hex>` from `datashop_anon_map`), zero PII, `<problem tutorFlag="tutor|test">`, multi-attempt `context_message_id` grouping, KC `<skill>` tags, plus `<custom_field>` metadata (`condition_arm`, `route_kind`, `assessment_phase`, `quiz_attempt_number`, `quiz_form_id`).
2. **DataShop XML v4 (Strict OLI Tag Parity)** (`/api/export-datashop?studyId=<id>`):
   - Exact tag-set parity with OLI Torus `chunk_0.xml` (no `<custom_field>` elements).
3. **DataShop XML v4 (CMU Study-Code Linkage)** (`/api/export-datashop?studyId=<id>&mode=restricted_research&customFields=true`):
   - Uses `participants.student_id` study code (`<user_id>`) for restricted CMU internal cross-table joins.
4. **Page Views CSV** (`/api/export-course-telemetry?studyId=<id>&kind=page_views&format=csv`):
   - Columns: `page_view_id, student_id, condition_label, route_variant, session_key, page_slug, page_title, route_kind, navigation_from_slug, navigation_trigger, quiz_attempt_id, optional_section_opened, optional_section_opened_at, video_played, entered_at, last_heartbeat_at, exited_at, active_visible_ms`.
5. **Pre/Post-Test Attempts CSV** (`/api/export-course-telemetry?studyId=<id>&kind=quiz_attempts&format=csv`):
   - Columns: `quiz_attempt_id, student_id, condition_label, route_variant, assessment_phase` (`pre_test` vs. `post_test`), `attempt_number, form_id` (`Form_A`..`Form_F`), `status, is_primary_study_outcome` (`true` on each learner's first evaluated `post_test` `Form_B`), `raw_score, max_score, score_pct, reference_visited, started_at, submitted_at`.
6. **Item Interactions CSV** (`/api/export-course-telemetry?studyId=<id>&kind=item_interactions&format=csv`):
   - Flat CSV of every guided practice, optional practice, Pre-Test, and Post-Test submission including **both** `student_id` and `anon_student_id` (`Stu_<10hex>`) for instant R/Python analysis.
7. **Study Records CSV / Full JSON / Eligibility CSV / Summary CSV**:
   - Exact saved IRB v1.3 consent text snapshots, consent declines, screen-outs, eligibility responses, and pre/post survey responses.
   - All `research_course_*` SQL views automatically exclude any activity at or after `participants.withdrawn_at` or `participants.access_expires_at`.

---

## 4. Summary of Scientific & Instructional Design Implemented (`theoretical_cta_v1` v1.1.0)

Full literature grounding (including Clark & Mayer Ch. 15 and Lu, Wang, Motz, Ye, & Heffernan, 2023, *Computers and Education Open*, 5, 100148) is documented in `docs/LEARNER_CONTROL_LITERATURE_REVIEW_2026-11-24.md`.

1. **Linear 7-Step Sequence (Both Arms):**
   `welcome → pre_test (Form_A, 10 items, closed-book, zero score/feedback leakage) → what_is_cta (short 5-term pretraining page) → Topic 1 → Topic 2 → Topic 3 → post_quiz (unlimited attempts cycling Forms B → C → D → E → F)`.
2. **Passive Emphasis (`p1, p2, p3`):**
   - Narrated Topic Video (`topic1..3.mp4` + `.en.vtt` captions) + Key Takeaway $\rightarrow$ Primary `Continue` bar $\rightarrow$ below `Continue`, **Option 2B** 1-click expandable card (`"Optional Practice: Check if you got this (N questions)"`) containing a **1-at-a-time `Previous / Next Question` carousel**.
3. **Active Emphasis (`a1, a2, a3`):**
   - **All guided practice activities expanded inline down the page** (including Topic 2 task-episode reference panels and `T04` 7-step drag-and-drop ordering) so learners experience practice as the mandatory main path $\rightarrow$ Primary `Continue` bar $\rightarrow$ below `Continue`, **Option 2B** 1-click expandable card (`"Optional Review: Watch video explanation"`).
4. **Practice Feedback (`EQF` with Try-1 Answer-Reveal Stripped):**
   - Immediate correctness + rationale after each practice check, **stripping `"The correct answer is..."` on Incorrect Attempt 1** (and showing matched step count without `"The proposed flow is..."` on `T04` Try 1) so learners productively self-correct on Try 2 without answer-copying contamination; full explanation shown on Correct or Attempt 2+.
5. **60-Item Matched Assessment Bank (`Form_A`..`Form_F`):**
   - `Pre-Test` uses `Form_A` (10 items). `Post-Test` Attempts 1–5 cycle `Form_B, Form_C, Form_D, Form_E, Form_F` (50 unseen items; `Form_F` newly authored to exact 10-slot LO/KC blueprint).
6. **Post-Test Active-Attempt Lock, Silent Resume, & Bottom Retry Nudge:**
   - Pre-attempt intro card (`Start Post-Test (Quiz Attempt 1) →`) with 4 explicit instructions + `gyadav@andrew.cmu.edu`.
   - Active `in_progress` attempts hide all header/course navigation links; closing & reopening the tab silently surfaces `Resume Where You Left Off →` with saved draft answers.
   - Submitted Post-Test attempts render a compact score banner at top $\rightarrow$ all 10 item-by-item feedback cards $\rightarrow$ Decision Card **at the bottom after Question 10**, nudging retry as primary whenever `attempts === 1` (even if $>80\%$) or `score <= 80%`, and switching to equal emphasis once `attempts >= 2 && bestScore > 80% && currentScore > 80%`.

---

## 5. Rebuilding Locally on macOS (Only Needed If You Edit Source Files Later)

If you deploy as-is, **no rebuild is needed**—just run `bash deploy/scripts/deploy-cta-from-local.sh --seed-cta-study`.

If you later edit TypeScript/React or course JSON on macOS (`arm64`), rebuild the Linux x86_64 glibc bundle before deploying so `hcii-simon-02` receives Linux native `sharp` binaries:
```bash
# 1. Optional: recompile lib/courses/theoretical-cta-v1.json from source
python3 scripts/cta-compiler/build_learnlab_cta_json.py

# 2. Run checks
npm ci
npx tsc --noEmit && npm run lint && npm test

# 3. Prepare Linux x64 glibc node_modules in a clean side directory (required on macOS!)
mkdir -p /private/tmp/learnlab-linux-deps
cp package.json package-lock.json /private/tmp/learnlab-linux-deps/
(cd /private/tmp/learnlab-linux-deps && npm ci --os=linux --cpu=x64 --libc=glibc --ignore-scripts)

# 4. Build standalone Next.js with /researchexperimentation basePath and package
NEXT_PUBLIC_BASE_PATH=/researchexperimentation \
NEXT_PUBLIC_APP_ENV=production \
NEXT_PUBLIC_APP_URL=https://learnlab.org/researchexperimentation \
APP_HOSTING=cmu \
npm run build
npm run verify:production-bundle

bash deploy/scripts/package-hcii-cta-release.sh \
  "$(pwd)/build/cta-v1.1/cta-native-payload.tar.gz" \
  /private/tmp/learnlab-linux-deps/node_modules

# 5. Update build/cta-v1.1/SHA256SUMS, then run deploy-cta-from-local.sh
(
  printf '%s  cta-native-payload.tar.gz\n' "$(shasum -a 256 build/cta-v1.1/cta-native-payload.tar.gz | awk '{print $1}')"
  printf '%s  update-hcii-cta-native-course.sh\n' "$(shasum -a 256 deploy/scripts/update-hcii-cta-native-course.sh | awk '{print $1}')"
  printf '%s  set-hcii-research-collection.sh\n' "$(shasum -a 256 deploy/scripts/set-hcii-research-collection.sh | awk '{print $1}')"
) > build/cta-v1.1/SHA256SUMS
```
