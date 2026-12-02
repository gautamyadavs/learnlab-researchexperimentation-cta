<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## LearnLab Research Experimentation (`learnlab.org/researchexperimentation`) — Local HCII Handoff

- **Read first:** `docs/CODEX_DEPLOY_AI01_DFA_SECOND_STUDY.md`, `docs/HCII_CTA_NATIVE_COURSE_HANDOFF_2026-11-24.md`, and `docs/HCII_MYSQL_DEPLOYMENT.md`.
- **Pre-built Linux x86_64 glibc HCII Release:** `build/cta-v1.1/cta-native-payload.tar.gz` (verified against `build/cta-v1.1/SHA256SUMS`; do **not** rebuild on macOS).
- **Deploy to HCII over local Cisco AnyConnect VPN (`gyadav@hcii-simon-02.andrew.cmu.edu`):**
  Run `bash deploy/scripts/deploy-cta-from-local.sh --seed-ai01-study` (or `--seed-all-studies`) in an interactive local terminal, then configure & probe Gemini `2.5 Flash` via `set-hcii-gemini-key.sh` before launching Study `AI 01`.
- **Security:** Keep this repository **strictly private** (`lib/courses/theoretical-cta-v1.json` and `lib/courses/dfa-ai01-v1.json` contain live assessment items and answer keys). Do not alter `lib/irb.ts` or `lib/irb-data.json` without PI authorization.

## Global KLI Study Design & GitHub Persistence Rules (Apply Across All Projects)

1. **Fixed-Time KC Scope & Zero-Breadth-Confound Rule (`docs/LEARNLAB_STUDY_DESIGN_RULES.md`):**
   - For any time-boxed practice activity (e.g., `20:00` fixed clock), cap target KCs strictly (`1–2` focal KCs for `<= 25` min open-ended/AI tasks; max `3` for rapid selected-response).
   - **100% of assessed KCs MUST be covered in Cycle 1** (Scenario 1 or Scenarios 1–2, completed by even the slowest condition within the first `25–35%` of the clock). Later scenarios (`Cycles 2..N`) must be **purely isomorphic instances of those exact same KCs** (zero new KCs introduced later in the queue) so learners who finish more items are never advantaged by extra KC breadth over learners who invest deeper time per KC.
   - Pre/Post quiz forms must test **only** those Cycle-1 KCs at high item density (`>= 4–5` items per KC per 10-item form).
2. **GitHub-First Persistence (`gautamyadavs`):**
   - Design and store all study catalogs, shortlists, study design specs (`docs/studies/`), compilers, and code directly in repositories under `https://github.com/gautamyadavs` (committed and pushed so nothing is ever stranded in ephemeral session storage), keeping assessment/IRB repositories strictly private.

