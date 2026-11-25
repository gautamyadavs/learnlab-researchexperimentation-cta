# START HERE (Local Operator & Codex Runbook) — Native Theoretical CTA Course v1.2.0 on `learnlab.org/researchexperimentation`

**Updated:** November 25, 2026  
**Target Production URL:** `https://learnlab.org/researchexperimentation`  
**Live Draft Study ID:** `7d649ecf-27a2-4133-bfe1-95ac4902e7bf` (`1,000` total seats: `500` Passive Emphasis + `500` Active Emphasis)  
**HCII Server:** `gyadav@hcii-simon-02.andrew.cmu.edu` (RHEL 8.10 x86_64, MariaDB 10.11.18, socket `/var/lib/mysql/mysql.sock`, production schema `learnlab_research`)  
**Pre-Built Linux x86_64 Payload:** `build/cta-v1.1/cta-native-payload.tar.gz` (checksum-pinned in `build/cta-v1.1/SHA256SUMS`)

> [!IMPORTANT]
> **Assessment Security:** `lib/courses/theoretical-cta-v1.json` and `build/cta-v1.1/cta-native-payload.tar.gz` contain all 60 psychometrically matched assessment items and server-side answer keys (`Form_A` through `Form_F`). Keep this repository **strictly PRIVATE** (`isPrivate: true`) and never push raw `theoretical-cta-v1.json` to any public repository.

---

## 1. 1-Command Turnkey Update on HCII Over Cisco AnyConnect VPN

Once **Cisco AnyConnect VPN** is connected on your machine:

```bash
git pull origin main
shasum -a 256 build/cta-v1.1/cta-native-payload.tar.gz deploy/scripts/update-hcii-cta-native-course.sh deploy/scripts/set-hcii-research-collection.sh
cat build/cta-v1.1/SHA256SUMS
bash deploy/scripts/deploy-cta-from-local.sh --seed-cta-study
```

What `deploy/scripts/deploy-cta-from-local.sh --seed-cta-study` executes automatically:
1. Verifies local SHA-256 checksums against `build/cta-v1.1/SHA256SUMS`.
2. Uploads the pre-built Linux x86_64 release archive + HCII installer scripts to `/home/gyadav/learnlab-research-stage/production/` on `gyadav@hcii-simon-02.andrew.cmu.edu` and verifies remote SHA-256 checksums.
3. Rehearses encrypted HCII staging backup/restore (`prepare-hcii-synthetic-restore.cjs` + `mysql-backup-verify.cjs`) if `/home/gyadav/learnlab-research-stage/stage.env` is present.
4. Runs `sudo bash .../update-hcii-cta-native-course.sh ... --seed-cta-study`, which:
   - Takes a fresh encrypted production backup (`systemctl start learnlab-mysql-backup.service` under `/var/backups/learnlab-mysql`).
   - Stops `learnlab-app.service`, runs `migrate.cjs` with `/etc/learnlab/migration.env` (applying **`009_cta_telemetry_and_capacity.sql`**), and applies **`deploy/mysql-grants-009-cta-telemetry.sql`** so `'learnlab_app'@'localhost'` has runtime `SELECT`/`INSERT` privileges on append-only `course_events` and refreshed `research_course_page_views` / `research_course_events` views.
   - Upgrades any `draft` `theoretical_cta_v1` study (`7d649ecf-27a2-4133-bfe1-95ac4902e7bf`) from `50` seats/arm (`0/100`) to **`500` seats/arm (`0/1000` total)**.
   - Atomically switches `/opt/learnlab/current` to the new release, restarts `learnlab-app.service`, and verifies `/researchexperimentation/api/health` (`status: "ok"`, `irbVersion: "1.3"`, `consentRevision: 13`), static video serving (`topic1.mp4`), `cta-production-check.cjs`, and `mail-check.cjs`.

---

## 2. What Changed in v1.2.0 + Migration 009

1. **`1,000`-Seat Enrollment Capacity (`500` per Condition) + Inline Seat-Cap Editor:**
   - Default capacity upgraded to `500` per arm (`1,000` total within IRB `STUDY2026_00000371`'s `100,000` family limit) so MOOC-like post-enrollment drop-off never prematurely blocks new learners.
   - Researchers can also adjust per-condition seat caps directly in `/dashboard/studies/<id>/conditions` (`PATCH /api/conditions`).
2. **CMU DataShop v4 XML (`tutor_message_v4.xsd`) 100% Schema Compliance:**
   - **Zero-participant / empty studies:** Emits a schema-valid `<message>` status block satisfying `minOccurs="1"` without creating synthetic student rows.
   - **`<= 255`-char `<input>` enforcement:** Clamps `<event_descriptor><input>` (and `<name>`/`<value>`/`<selection>`) to `<= 255` characters while preserving all 7 ordered steps on `oli_ordering` (`T04`) and emitting full untruncated feedback inside `<tutor_advice>` (`xsd:string`) when `customFields=true`.
3. **Append-Only Course Interaction Timestamp Ledger (`course_events`), Multi-Visit Page Time, & Video Watch Telemetry:**
   - Logs microsecond-timestamped `course_events` rows (`page_open`, `nav_continue_click`, `nav_previous_click`, `course_finish_click`, `optional_open`, `optional_close`, `carousel_nav_click`, `ordering_reorder`, `practice_option_select`, `ordering_check_click`, `pretest_start_click`, `pretest_option_select`, `pretest_submit_click`, `quiz_start_click`, `quiz_option_select`, `quiz_submit_click`, `quiz_attempt_review_switch`, `video_play`, `video_pause`, `video_seek`, `video_progress`, `video_ended`, `page_exit`) protected by `no_delete` / `no_update` MariaDB triggers.
   - Computes multi-visit interaction-bounded page time per `(student_id, page_slug)` by summing `(COALESCE(exit_button_clicked_at, last_interaction_at) - entered_at)` across View 1 + View 2 + ..., alongside foreground `active_visible_ms` and merged unique watched video seconds (`video_unique_seconds`, `video_coverage_pct`, `video_watch_ms`, play/pause/seek counts).
4. **Zero-Friction OLI Practice MCQs (`MultipleChoiceTutorCard`):**
   - Selecting any radio option immediately evaluates and displays diagnostic feedback inline (no extra `"Check Answer"` click; `"Check Sequence"` retained only on `T04` 7-step ordering).
5. **Mayer Pre-Training Redesign (`What is Cognitive Task Analysis?`) & Novice-Welcoming Worked Examples:**
   - `what_is_cta` uses 5 segmented building-block cards with Mandarin everyday micro-examples plus two signaled comparison tables (`Task Endpoints vs. Learning Growth` and `Theoretical vs. Empirical CTA`).
   - Active Practice (`a1..a3`) and Passive Context (`p1..p3`) present warm novice framing, a structured 3-column Golf Prize-Money variable table (`money`, `tour`, `rank`), and full conceptual equivalence across all three topics.
6. **100% Narrated Topic 1–3 Videos (`0` Dead-Air Mute Cards):**
   - Trimmed `163s` of silent synthetic intro/outro cards so 100% of `topic1.mp4` (`4:20`), `topic2.mp4` (`3:11`), and `topic3.mp4` (`6:19`) features Ken Koedinger's spoken narration with retimed `.en.vtt` captions.
7. **Learner-Friendly `"Quiz"` Naming, Single Upfront No-AI Request, Clean Active Quiz Header, & Zero Em-Dashes (`—`):**
   - Replaced learner-facing `"Post-Test"` labels with `"Quiz"` (`"Start Quiz →"`), removed redundant top `"Quiz Attempt 1 / Answered 0 of 10"` bars, kept the `"no external aids such as AI tools"` request once in `Welcome`, and removed all `—` characters across course content, captions, and UI.
8. **Researcher Dashboard Visual Analytics + 12 Exports:**
   - Added live visual cards on `/dashboard/studies/<id>/participants` (Condition Stage Funnel, Pre-Test -> Quiz Attempt 1 -> Best Quiz Learning Gains, and Multi-Visit Page Dwell & Video Coverage table) plus **`Page Time Summary CSV`** and **`Course Event Log CSV`** downloads.

---

## 3. Enabling Learner Research Collection & Launching When Ready

```bash
ssh -t gyadav@hcii-simon-02.andrew.cmu.edu \
  "sudo bash /home/gyadav/learnlab-research-stage/production/set-hcii-research-collection.sh true"
```
Then verify `researchCollectionEnabled: true` at `https://learnlab.org/researchexperimentation/api/health`, review optional Pre/Post Survey items on `https://learnlab.org/researchexperimentation/dashboard`, and click **Launch**.
