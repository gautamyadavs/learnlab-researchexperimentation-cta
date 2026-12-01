# `AI 01` Study & Gemini Build Specification — Designing & Debugging Online A/B Experiments (`05-823` M19 + `05-738` M11)

**Locked-In Settings (`v1.1.0` — KLI Fixed-Time 2-KC Isomorphic Edition):**
- **Study Contrast (`AI 01`, Paper Shortlist #4, AIED 2027):** Fixed `20:00` active practice clock comparing **Condition A (`early_worked` — Personalized 1-Turn Diagnosis + Worked Redesign + Extra Isomorphic Scenarios)** vs. **Condition B (`socratic` — Up to 3 Single-Question Socratic Error-Probing Turns + Worked Redesign)**.
- **KLI Fixed-Time KC Scope Guarantee (`Zero Breadth Confound`):** Targets **strictly `2` pure Knowledge Components (`KC1`, `KC2`)**. **100% of assessed KCs (`{KC1, KC2}`) are practiced starting in Scenario 1 (`P01`)**, and Scenarios `P02..P12` introduce **zero new KCs** (purely isomorphic transfer across 12 domains). Learners who invest deeper Socratic deliberation per KC are never disadvantaged by unseen-KC breadth compared to learners who complete more scenarios.
- **Baseline Pre-Test:** **Included (`Form_A`, 10 items: `5 KC1 + 5 KC2`)** — silently scored server-side with zero score or item feedback shown to learners, matching `theoretical_cta_v1`.
- **Gemini Model:** **`gemini-2.5-flash`** (`temperature: 0.2`, `responseMimeType: "application/json"`, strict `responseSchema`, `thinkingBudget: 0`, zero PII transmitted; `20:00` active practice clock pauses automatically while awaiting Gemini HTTP responses).
- **Study #2 Queued Next (`AI 02`):** **05-738 Consulting Challenge Practice Exercises** on the same Gemini backend (also bound by the Fixed-Time 2-KC Isomorphic Rule).

---

## 1. Content & KLI Scope Architecture (`05-823` Module 19 + `05-738` Module 11)

### The 2 Pure Focal Knowledge Components (`KC1` & `KC2`)

| KC ID | Code & Title | Cognitive Operation Practiced in Every Scenario (`P01..P12`) | Classic Novice Blind Spot (Triggers Gemini Tutoring) |
| :--- | :--- | :--- | :--- |
| **`KC1`** | **`19.1`: Isolate a single manipulated variable and equate study exposure** | Hold total study time, media format (text vs. audio/video), reference sheets, TA/peer chat, and base problem difficulty identical across randomized arms so only the single target instructional variable varies. | Spotting obvious feature differences while missing **unequal time-on-task** (`45` vs. `25` min), extra practice count, or bundled reference aids/TA support. |
| **`KC2`** | **`19.2`: Measure unassisted learning transfer on fair unseen tasks** | Evaluate every learner individually and closed-book on neutral, unseen transfer problems rather than `1-5` clarity/liking surveys, UI click speed, hint-aided training accuracy, shared partner tests, verbatim-leaked practice items, or coined arm jargon. | Treating higher in-practice accuracy under active hints, faster UI clicks, or high fluency/satisfaction ratings as proof of durable learning (`performance != learning`). |

### Why 2 Pure KCs Eliminates the Fixed-Time Coverage Confound
- In a `20:00` open-ended arena, a 3-turn Socratic learner (`Arm B`) typically completes **`3–5` scenarios** (~`4–6` min/scenario), whereas a 1-turn Early-Worked learner (`Arm A`) completes **`6–10` scenarios** (~`2–3` min/scenario).
- Because **every scenario `P01..P12` embeds `1 KC1 flaw + 1 KC2 flaw`**, both arms achieve **100% coverage of all assessed KCs on Scenario 1 (`P01`)**, and `Arm B` gets `3–5` deep self-repair cycles on **each** KC while `Arm A` gets `6–10` worked-example cycles on **those exact same 2 KCs**.
- **Anti-Rushing Framing:** Both the arena callout and sticky header explicitly inform learners that every scenario reinforces the same 2 core KCs, encouraging thoughtful quality over rushing.

---

## 2. Psychometric Pre/Post Assessment Bank (`40` Items = `4` Matched Forms × `10` Items)

- **`Form_A` (`10` items: `5 KC1 + 5 KC2`, strictly alternating `KC1, KC2, ...`):** Closed-book **Baseline Pre-Test** (`routeKind: 'pre_test'`, silent server scoring, zero score or item feedback shown to learner).
- **`Form_B`, `Form_C`, `Form_D` (`10` items each: `5 KC1 + 5 KC2`, strictly alternating):** Closed-book **Post-Quiz** (`routeKind: 'post_quiz'`).
  - **Attempt 1 (`Form_B`)** is the primary AIED 2027 transfer endpoint (`5` items per KC provides high subscale reliability and clean DataShop AFM/BKT learning curves).
  - `Form_C` and `Form_D` support mastery retries.
- **Compiler Assertions (`scripts/ai01-compiler/build_learnlab_ai01_json.py`):** Enforces `<= 2` focal KCs, `100%` KC coverage in `P01`, `0` late-queue new KCs across `P02..P12`, `5 KC1 + 5 KC2` per form, balanced answer keys (`a/b/c/d`), `27.5%` strictly-longest-key ratio (`<= 40%` bound), and `0` em-dashes.

---

## 3. Repository File Map (`gautamyadavs/learnlab-researchexperimentation-cta`)

- **Global Design Rules:** `AGENTS.md` and `docs/LEARNLAB_STUDY_DESIGN_RULES.md`
- **Compiler & Item Bank:** `scripts/ai01-compiler/{scenarios_data.py,quiz_items_ab.py,quiz_items_cd.py,build_learnlab_ai01_json.py}` → `lib/courses/ab-debugging-ai01-v1.json`
- **Gemini 2.5 Flash Client:** `lib/courses/gemini-tutor.ts`
- **Database Migration & Grants:** `mysql/migrations/011_ai_tutor_telemetry.sql`, `deploy/mysql-grants-011-ai-tutor.sql`
- **Course Engine & Exports:** `lib/courses/{registry.ts,engine.ts,datashop-xml.ts}`, `lib/oli-course.ts`, `app/api/{course-interaction,export-course-telemetry}/route.ts`
- **UI & Seeding:** `components/course/{TimedAiPracticeArena.tsx,NativeCoursePlayer.tsx}`, `scripts/seed-local-ai01-preview.ts`, `deploy/tools/seed-production-ai01-study.ts`
- **Integration Tests:** `tests/ai01-gemini-course.test.ts`
