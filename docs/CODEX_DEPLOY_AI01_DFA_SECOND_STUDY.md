# Codex Playbook — Deploy Study `AI 01` (`dfa_ai01_v1@1.3.0`) as the 2nd Study on `learnlab.org/researchexperimentation`

**Repository:** `https://github.com/gautamyadavs/learnlab-researchexperimentation-cta` (`PRIVATE`, branch `main`)  
**Target Server:** `gyadav@hcii-simon-02.andrew.cmu.edu` (RHEL 8.10 `x86_64`, MariaDB `10.11.18`, production database `learnlab_research`)  
**Public Base URL:** `https://learnlab.org/researchexperimentation`

---

## 0. Hard Rules for Codex (Read Before Running Any Command)

1. **DO NOT run `npm run build` or repackage `cta-native-payload.tar.gz` on macOS.**  
   `build/cta-v1.1/cta-native-payload.tar.gz` is already pre-built on Linux `x86_64` glibc with Linux `x64` `@img/sharp-linux-x64` binaries and pinned in `build/cta-v1.1/SHA256SUMS`. Rebuilding on macOS would overwrite Linux binaries with Darwin binaries.
2. **Preserve Study 1 (`theoretical_cta_v1@1.2.0`) 100% intact.**  
   Do **not** alter `lib/irb.ts`, `lib/irb-data.json`, or `lib/courses/theoretical-cta-v1.json`. Do **not** reset, truncate, or modify any existing study, participant, consent, or telemetry rows in `learnlab_research`. Use `--seed-ai01-study` (or `--seed-all-studies`, which is also idempotent) so Study 1 stays completely untouched in its current state while Study 2 (`dfa_ai01_v1`) is added in `draft` mode.
3. **Zero Secret Leakage.**  
   Never print, echo, or log SSH passwords, `sudo` passwords, MariaDB `root` passwords, `/etc/learnlab/*.env` contents, or `GEMINI_API_KEY` in command arguments or chat output. Always use the provided `/dev/tty` or `--from-stdin` helpers.
4. **Respect Institutional Network/Firewall Boundaries.**  
   Never attempt to bypass HCII firewall or proxy controls with unauthorized tunnels. Use only direct HTTPS or an approved CMU/HCII proxy or gateway.

---

## 1. Sync `origin/main` & Verify Pinned SHA-256 Checksums Locally

In Gautam's local clone of `learnlab-researchexperimentation-cta` (with **Cisco AnyConnect VPN** connected):

```bash
git fetch origin
git checkout main
git pull --ff-only origin main
git status -s
```

Verify the 4 release artifacts match `build/cta-v1.1/SHA256SUMS` (`7dbcede2...`, `bf53c826...`, `8214468a...`, `1c0b7bb1...`):

```bash
shasum -a 256 \
  build/cta-v1.1/cta-native-payload.tar.gz \
  deploy/scripts/update-hcii-cta-native-course.sh \
  deploy/scripts/set-hcii-research-collection.sh \
  deploy/scripts/set-hcii-gemini-key.sh
cat build/cta-v1.1/SHA256SUMS
```

Expected `build/cta-v1.1/SHA256SUMS`:
```text
7dbcede2fc43bdab9d9ffb2995f646d59a232b83e53d97decf9c6ce452429950  cta-native-payload.tar.gz
bf53c8266b55a8d7490e193687f496f24ab314517f283f4f09da3faddccbb0e0  update-hcii-cta-native-course.sh
8214468aa83471329b6ddc9731959540cf09ceb9de0771f6b34f44517f76d464  set-hcii-research-collection.sh
1c0b7bb143a5be282c6c87d45fe11c1cf2f0ea69e3bf18e08b8c577ad51ba048  set-hcii-gemini-key.sh
```

---

## 2. Deploy the Release & Seed Study 2 (`dfa_ai01_v1`) on HCII

Run in an interactive PTY terminal (so Gautam can enter SSH, `sudo`, and—if prompted—MariaDB `root` passwords directly into `/dev/tty`):

```bash
bash deploy/scripts/deploy-cta-from-local.sh --seed-ai01-study
```

> **Note for Codex CLI:** If your tool runner does not attach an interactive TTY for SSH/`sudo`/MariaDB password entry, ask Gautam to run `bash deploy/scripts/deploy-cta-from-local.sh --seed-ai01-study` in a regular Terminal tab (or open an SSH ControlMaster first) and tell you once it prints `Deployment complete!`.

What this command performs automatically on `hcii-simon-02.andrew.cmu.edu`:
1. Uploads `cta-v1.1-payload-7dbcede2fc43.tar.gz`, `update-hcii-cta-native-course.sh`, `set-hcii-research-collection.sh`, and `set-hcii-gemini-key.sh` to `/home/gyadav/learnlab-research-stage/production/` and verifies SHA-256 checksums on HCII.
2. Runs the optional staging restore rehearsal if `/home/gyadav/learnlab-research-stage/stage.env` exists.
3. Verifies MariaDB `root` credentials **before** stopping `learnlab-app.service`, then triggers a fresh encrypted production backup (`systemctl start learnlab-mysql-backup.service`).
4. Applies versioned SQL migrations (`010_assessment_answer_timing.sql` and `011_ai_tutor_telemetry.sql` if not yet applied), verifies their `schema_migrations` SHA-256 hashes, and applies `mysql-grants-009-cta-telemetry.sql` + `mysql-grants-011-ai-tutor.sql` (`course_practice_timers`, append-only `course_ai_tutor_turns`, and `research_course_*` views).
5. Atomically switches `/opt/learnlab/current` -> `/opt/learnlab/releases/20261201-cta-dfa-ai01-v1.3-7dbcede2fc43/app`, restarts `learnlab-app.service`, and runs `cta-production-check.cjs` + `mail-check.cjs` + Topic 1 MP4 / IRB `v1.3` health checks.
6. Runs `seed-production-ai01-study.cjs`, creating **Study 2** in `draft` mode (`1,000` total seats = `500` `early_worked` + `500` `socratic`, owner `gyadav@andrew.cmu.edu`, shared with all approved `STUDY_PERSONNEL`) and saving its Study ID to `/opt/learnlab/installation/ai01-dfa-v1.3-study-seed.json`.

---

## 3. Configure `GEMINI_API_KEY` & Verify Live `gemini-2.5-flash` Reachability on HCII

Study `AI 01` calls Google's Gemini API (`gemini-2.5-flash`) server-side via `lib/courses/gemini-tutor.ts` using `GEMINI_API_KEY` from `/etc/learnlab/studies.env`.

### Option A — Interactive Hidden Prompt on HCII (Recommended)
Run in an interactive PTY so Gautam pastes `GEMINI_API_KEY` directly into the hidden `/dev/tty` prompt (never echoed):

```bash
ssh -tt gyadav@hcii-simon-02.andrew.cmu.edu \
  "sudo bash /home/gyadav/learnlab-research-stage/production/set-hcii-gemini-key.sh --model gemini-2.5-flash"
```

### Option B — Pipe from Local Environment Variable Without Printing
If Gautam has already exported `GEMINI_API_KEY` in his local shell or keychain (never hardcode the key in a command string):

```bash
printf '%s\n' "$GEMINI_API_KEY" | ssh -T gyadav@hcii-simon-02.andrew.cmu.edu \
  "sudo -S bash /home/gyadav/learnlab-research-stage/production/set-hcii-gemini-key.sh --from-stdin --model gemini-2.5-flash"
```
*(If `sudo` requires a TTY password prompt on `hcii-simon-02`, use Option A with `ssh -tt`.)*

### Interpreting the JSON Probe Output
`set-hcii-gemini-key.sh` backs up `/etc/learnlab/studies.env`, writes `GEMINI_API_KEY` + `GEMINI_MODEL=gemini-2.5-flash` (`0640` `root:learnlab`), validates via `verify-production-env.mjs`, restarts `learnlab-app.service`, runs `cta-production-check.cjs`, and executes a 5-token live `gemini-2.5-flash` test call:

- **If `"liveGeminiProbeOk": true` (`"httpStatus": 200`):**  
  Live Gemini `2.5 Flash` tutoring is 100% operational from `hcii-simon-02`!
- **If `"liveGeminiProbeOk": false` with a connection refusal / timeout:**  
  Per `docs/HCII_SERVER_STATUS_2026-10-27.md`, `hcii-simon-02` previously restricted direct unproxied outbound HTTPS to external Google IPs.
  1. Check if `hcii-simon-02` has an institutional campus proxy configured (e.g., check `/etc/environment`, `/etc/profile.d/`, or `/etc/dnf/dnf.conf` without printing any secrets). If an institutional proxy URL exists, re-run with `--probe-only` or `--https-proxy http://<campus-proxy>:<port>` (which sets `HTTPS_PROXY`, `NODE_USE_ENV_PROXY=1`, and `NO_PROXY=127.0.0.1,localhost,learnlab.org`).
  2. If an approved CMU HTTPS AI gateway URL is used instead, pass `--api-base-url https://<approved-gateway>`.
  3. If `hcii-simon-02` blocks outbound `generativelanguage.googleapis.com:443` on all sanctioned paths, **stop and report the exact probe JSON to Gautam** so HCII Computing (`help@cs.cmu.edu` / HCII facilities) can allowlist outbound TCP `443` to `generativelanguage.googleapis.com` from `hcii-simon-02.andrew.cmu.edu` before Study `AI 01` is launched to learners. *(Note: Study 1 `theoretical_cta_v1` is 100% unaffected, and `gemini-tutor.ts` also has a deterministic rubric fallback if transient errors occur.)*

---

## 4. Final Verification Checklist to Report Back to Gautam

Run this read-only check on HCII (prints zero secrets or PII):

```bash
ssh gyadav@hcii-simon-02.andrew.cmu.edu '
  sudo cat /opt/learnlab/installation/cta-v1.1-operational.json
  sudo cat /opt/learnlab/installation/ai01-dfa-v1.3-study-seed.json
  sudo bash /home/gyadav/learnlab-research-stage/production/set-hcii-gemini-key.sh --probe-only
'
curl -fsS https://learnlab.org/researchexperimentation/api/health
```

Confirm all of the following before finishing:
1. `https://learnlab.org/researchexperimentation/api/health` returns `"status": "ok"`, `"irbVersion": "1.3"`, `"consentRevision": 13`.
2. `cta-v1.1-operational.json` shows:
   - `"verified": true`
   - `"nativeCoursePackage": "theoretical_cta_v1@1.2.0"`
   - `"dfaAi01CoursePackage": "dfa_ai01_v1@1.3.0"`
   - `"aiTutorGrantsVerified": true`
   - `"geminiKeyConfigured": true`
3. `ai01-dfa-v1.3-study-seed.json` shows `"ok": true` and returns the new `studyId` (`totalSeats: 1000`, `status: "draft"`).
4. Give Gautam the direct Researcher Dashboard link for the new 2nd study:
   `https://learnlab.org/researchexperimentation/dashboard/studies/<studyId>/conditions`
   so he can preview both arms (`early_worked` and `socratic`), review optional Pre/Post Survey items, verify `researchCollectionEnabled: true` (via `set-hcii-research-collection.sh true` if not already enabled from Study 1), and click **Launch** when ready.
