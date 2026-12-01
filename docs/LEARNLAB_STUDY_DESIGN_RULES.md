# LearnLab KLI Study Design & GitHub Persistence Rules

> **Scope:** Mandatory global engineering & learning-science rules across all `gautamyadavs` repositories and LearnLab A/B experiments.

---

## 1. Fixed-Time KC Scope & Zero-Breadth-Confound Law

In fixed-duration A/B experiments (such as a `20:00` active practice arena comparing *Early Worked Examples* vs. *Multi-Turn Socratic Probing*, *Self-Explanation*, or *Productive Failure*), **faster completion of more scenarios must never expose one arm to additional Knowledge Components (`KCs`) that slower, deeper-processing learners never reach.**

### Mandatory Invariants
1. **Strict Focal-KC Budget:**
   - `<= 15 min` active practice: **`1–2` focal KCs**
   - `15–25 min` active practice (`20:00` arena) with open-ended / AI dialogue turns: **`2` focal KCs** (`<= 3` only for rapid `< 45s` MCQ drills)
   - `30–45 min` active practice: **`3–4` focal KCs**
2. **Cycle-1 Complete KC Coverage:**
   - **100% of assessed KCs must appear in Cycle 1** (Scenario 1 when `2` KCs/scenario, or Scenarios 1–2 when `1` KC/scenario), guaranteed to be reached within the first `5–7` minutes even by the slowest condition.
3. **Isomorphic Spiral Only (`Zero New KCs After Cycle 1`):**
   - Scenarios `2..N` must target the **exact same focal KCs** across fresh surface domains (`assessed_kcs == cycle_1_kcs`).
   - This ensures the experimental contrast cleanly tests **more opportunities per KC** vs. **deeper deliberation time per KC**, eliminating KC-coverage confounding.
4. **Anti-Rushing Framing & High-Density Measurement:**
   - Inform learners in the UI that every scenario reinforces the same core KCs so thoughtful reasoning matters more than rushing.
   - Allocate **`4–5+` items per focal KC** on each 10-item Pre-Test and Post-Quiz form (`Form_A..Form_D`), enforced automatically by package compiler assertions.

---

## 2. GitHub-First Persistence Policy (`gautamyadavs`)

1. **Everything Versioned in `gautamyadavs` GitHub Repositories:**
   - All study catalogs, API shortlists, study design specs (`docs/studies/`), item/scenario compilers (`scripts/*-compiler/`), database migrations, and UI/server code must be committed and pushed to `https://github.com/gautamyadavs/*` so work is never stranded in temporary VM or chat storage.
2. **Strict Repository Privacy for Live Assessments:**
   - Any repository holding live assessment items, answer keys (`Form_A..Form_F`), hidden grading rubrics, or HCII operational configs must remain **private** (`gh repo view --json isPrivate` -> `true`) and pass `npm run verify:production-bundle` before deployment.
