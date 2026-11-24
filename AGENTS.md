<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## LearnLab Research Experimentation (`learnlab.org/researchexperimentation`) — Local HCII Handoff

- **Read first:** `docs/HCII_CTA_NATIVE_COURSE_HANDOFF_2026-11-24.md` and `docs/HCII_MYSQL_DEPLOYMENT.md`.
- **Pre-built Linux x86_64 glibc HCII Release:** `build/cta-v1.1/cta-native-payload.tar.gz` (verified against `build/cta-v1.1/SHA256SUMS`).
- **Deploy to HCII over local Cisco AnyConnect VPN (`gyadav@hcii-simon-02.andrew.cmu.edu`):**
  Run `bash deploy/scripts/deploy-cta-from-local.sh --seed-cta-study` in an interactive local terminal so SSH/sudo/MariaDB root prompts stay local.
- **Security:** Keep this repository **strictly private** (`lib/courses/theoretical-cta-v1.json` contains all 60 assessment items and answer keys `Form_A..Form_F`). Do not alter `lib/irb.ts` or `lib/irb-data.json` without PI authorization.
