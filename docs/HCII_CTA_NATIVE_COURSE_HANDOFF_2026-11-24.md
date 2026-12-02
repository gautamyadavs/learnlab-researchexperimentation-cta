# START HERE (Local Operator & Codex Runbook) — Native Theoretical CTA (`v1.2.0`) + Study `AI 01` Quantitative CTA: DFA (`dfa_ai01_v1@1.3.0`) on `learnlab.org/researchexperimentation`

**Updated:** December 1, 2026  
**Target Production URL:** `https://learnlab.org/researchexperimentation`  
**Seeded Native Studies (`1,000` seats = `500` per arm each):**
1. **Theoretical CTA (`theoretical_cta_v1@1.2.0`):** Study ID `7d649ecf-27a2-4133-bfe1-95ac4902e7bf` (`500` Passive Emphasis + `500` Active Emphasis)
2. **Study `AI 01` — Quantitative CTA: Difficulty Factors Assessment (`dfa_ai01_v1@1.3.0`):** `500` `early_worked` (1-turn Gemini `2.5 Flash` diagnosis + immediate Worked Redesign) + `500` `socratic` (up to 3 single-question Socratic turns + Worked Redesign) under a server-authoritative, latency-paused `20:00` practice clock  
**HCII Server:** `gyadav@hcii-simon-02.andrew.cmu.edu` (RHEL 8.10 x86_64, MariaDB 10.11.18, socket `/var/lib/mysql/mysql.sock`, production schema `learnlab_research`)  
**Pre-Built Linux x86_64 Payload:** `build/cta-v1.1/cta-native-payload.tar.gz` (checksum-pinned in `build/cta-v1.1/SHA256SUMS`)

> [!IMPORTANT]
> **Assessment Security:** `lib/courses/theoretical-cta-v1.json`, `lib/courses/dfa-ai01-v1.json`, and `build/cta-v1.1/cta-native-payload.tar.gz` contain psychometrically matched assessment items, server-side answer keys (`Form_A` through `Form_F`), and hidden AI tutor rubrics. Keep this repository **strictly PRIVATE** (`isPrivate: true`) and never push raw course JSONs to any public repository.

---

## 1. 1-Command Turnkey Update on HCII Over Cisco AnyConnect VPN

Once **Cisco AnyConnect VPN** is connected on your machine:

```bash
git pull origin main
shasum -a 256 build/cta-v1.1/cta-native-payload.tar.gz deploy/scripts/update-hcii-cta-native-course.sh deploy/scripts/set-hcii-research-collection.sh
cat build/cta-v1.1/SHA256SUMS
bash deploy/scripts/deploy-cta-from-local.sh --seed-all-studies
```

*(You can also pass `--seed-ai01-study` or `--seed-cta-study`; `--seed-all-studies` is the default and is idempotent — it never duplicates an existing study.)*

What `deploy/scripts/deploy-cta-from-local.sh --seed-all-studies` executes automatically:
1. Verifies local SHA-256 checksums against `build/cta-v1.1/SHA256SUMS`.
2. Uploads the pre-built Linux x86_64 release archive + HCII installer scripts to `/home/gyadav/learnlab-research-stage/production/` on `gyadav@hcii-simon-02.andrew.cmu.edu` and verifies remote SHA-256 checksums.
3. Rehearses encrypted HCII staging backup/restore (`prepare-hcii-synthetic-restore.cjs` + `mysql-backup-verify.cjs`) if `/home/gyadav/learnlab-research-stage/stage.env` is present.
4. Runs `sudo bash .../update-hcii-cta-native-course.sh ... --seed-all-studies`, which:
   - Verifies MariaDB root access up front before stopping `learnlab-app.service` (zero downtime on password typo), then takes a fresh encrypted production backup (`systemctl start learnlab-mysql-backup.service` under `/var/backups/learnlab-mysql`).
   - Stops `learnlab-app.service`, runs `migrate.cjs` with `/etc/learnlab/migration.env` (applying **`010_assessment_answer_timing.sql`** and **`011_ai_tutor_telemetry.sql`**), verifies their SHA-256 checksums in `schema_migrations`, and applies **`deploy/mysql-grants-009-cta-telemetry.sql`** + **`deploy/mysql-grants-011-ai-tutor.sql`** so `'learnlab_app'@'localhost'` has runtime permissions on `course_practice_timers`, append-only `course_ai_tutor_turns`, and `research_course_practice_timers` / `research_course_ai_tutor_turns` views while `UPDATE`/`DELETE` remain denied on `course_ai_tutor_turns`.
   - Atomically switches `/opt/learnlab/current` to the new release, restarts `learnlab-app.service`, and verifies `/researchexperimentation/api/health` (`status: "ok"`, `irbVersion: "1.3"`, `consentRevision: 13`), static video serving (`topic1.mp4`), `cta-production-check.cjs` (`dfaAi01CoursePackage: "dfa_ai01_v1@1.3.0"`, `aiTutorGrantsVerified: true`), and `mail-check.cjs`.
   - Seeds Study `AI 01` (*05-823 Module 9 — Quantitative Cognitive Task Analysis: Difficulty Factors Assessment*, `dfa_ai01_v1`, `1,000` seats = `500` `early_worked` + `500` `socratic`) in `draft` mode if not already present, and grants dashboard access to all approved IRB protocol personnel.

---

## 2. Configuring `GEMINI_API_KEY` on HCII Before Launching Study `AI 01`

Before launching Study `AI 01` to learners, configure your Gemini API key inside `/etc/learnlab/studies.env` on `hcii-simon-02.andrew.cmu.edu` and verify outbound HTTPS reachability to Google's Generative Language API:

```bash
ssh -t gyadav@hcii-simon-02.andrew.cmu.edu '
  curl -fsSI --max-time 8 https://generativelanguage.googleapis.com | head -n 5
  sudo editor /etc/learnlab/studies.env
'
```

Add (or update) these lines in `/etc/learnlab/studies.env` (keep permissions `0640` `root:learnlab`, never prefixed with `NEXT_PUBLIC_`):

```ini
GEMINI_API_KEY=<your-gemini-api-key>
GEMINI_MODEL=gemini-2.5-flash
# Optional if hcii-simon-02 blocks direct egress to generativelanguage.googleapis.com:443:
# GEMINI_API_BASE_URL=https://<approved-cmu-or-gateway-relay>
# Or with campus forward proxy on Node 22:
# HTTPS_PROXY=http://<campus-proxy>:<port>
# NODE_USE_ENV_PROXY=1
```

> [!NOTE]
> **HCII Outbound Egress Check:** During the Oct 27 host audit (`docs/HCII_SERVER_STATUS_2026-10-27.md`), direct outbound HTTPS from `hcii-simon-02` to external Google endpoints was firewall-restricted unless routed via an approved campus proxy or gateway. Run the `curl -fsSI https://generativelanguage.googleapis.com` check above first; if refused, either request outbound TCP `443` to `generativelanguage.googleapis.com` from HCII Computing or set `GEMINI_API_BASE_URL` / `HTTPS_PROXY` + `NODE_USE_ENV_PROXY=1` in `/etc/learnlab/studies.env` (no rebuild required). Even if unreachable or rate-limited, `lib/courses/gemini-tutor.ts` fails open to deterministic rubric evaluation (`fallback_used = 1`) so learners are never blocked.

Then restart `learnlab-app.service` and confirm `"geminiKeyConfigured": true` via `cta-production-check.cjs`:

```bash
ssh -t gyadav@hcii-simon-02.andrew.cmu.edu '
  sudo chown root:learnlab /etc/learnlab/studies.env &&
  sudo chmod 640 /etc/learnlab/studies.env &&
  sudo systemctl restart learnlab-app.service &&
  cd /opt/learnlab/tools &&
  sudo /opt/learnlab/runtime/bin/node --env-file=/etc/learnlab/studies.env --env-file=/etc/learnlab/mysql-backup.env cta-production-check.cjs
'
```

---

## 3. What Is Included in This Release (`dfa_ai01_v1@1.3.0` + `theoretical_cta_v1@1.2.0` + Migrations `008`–`011`)

1. **Study `AI 01` — Quantitative CTA: Difficulty Factors Assessment (`dfa_ai01_v1@1.3.0`):**
   - **Strict 2-KC Isomorphic Design (`Zero-Breadth-Confound`):** 100% of assessed KCs (`DFA_Factorial_Contrast_Isolation` and `DFA_Qualitative_Hypothesis_Extraction`) are practiced in Scenario 1 (`Cycle 1`); Scenarios `S02`–`S06` are purely isomorphic transfer scenarios across varied STEM/UX domains.
   - **Latency-Paused `20:00` Server-Authoritative Practice Arena:** Active clock pauses automatically during Gemini `2.5 Flash` API round-trips (`thinking` state) and tab backgrounding so LLM latency never penalizes either condition.
   - **LE Agent `v0.5.0` (`100/100`) & `MCQ-Quality-Coach` `19-IWF` (`0/40 Flagged`) Audited:** Silent 10-item `Form_A` Pre-Test + randomized `Form_B..Form_D` Post-Quiz (`5` items x `2` KCs per form; `0` stem-to-key word echoes; length-balanced options; `"Correct. ..."` / `"Not quite. ..."` diagnostic feedback).
   - **Zero-PII Gemini Telemetry & DataShop Export (`Migration 011`):** Append-only `course_ai_tutor_turns` (`no_delete` / `no_update` triggers), `course_practice_timers`, `AI Tutor Turns CSV` export on the Researcher Dashboard, and CMU DataShop v4 XML turn logging (`quantitative_cta_dfa_ai01_v1`).
2. **Assessment Answer Timing Provenance (`Migration 010`):**
   - Persists per-item `answer_timing_json` across reloads on `course_quiz_attempts` and records `answer_time_source` + `answer_sequence` on `course_item_interactions`.
3. **Theoretical CTA (`theoretical_cta_v1@1.2.0`) Preserved Intact:**
   - Unchanged `lib/courses/theoretical-cta-v1.json`, narrated `topic1.mp4`–`topic3.mp4` media assets, `1,000`-seat enrollment cap, and IRB `v1.3` (`revision 13`) compliance.

---

## 4. Enabling Learner Research Collection & Launching Studies When Ready

```bash
ssh -t gyadav@hcii-simon-02.andrew.cmu.edu \
  "sudo bash /home/gyadav/learnlab-research-stage/production/set-hcii-research-collection.sh true"
```
Then verify `researchCollectionEnabled: true` at `https://learnlab.org/researchexperimentation/api/health`, review optional Pre/Post Survey items on `https://learnlab.org/researchexperimentation/dashboard`, and click **Launch** on each study you are ready to open.
