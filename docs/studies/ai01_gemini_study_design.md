# `AI 01` Study & Gemini Build Specification — Quantitative CTA: Difficulty Factors Assessment (`05-823` Module 9)

**Locked-In Settings (`v1.2.0` — Zero-Ceiling 2-KC Isomorphic DFA Edition):**
- **Study Contrast (`AI 01`, Paper Shortlist #4, AIED 2027):** Fixed `20:00` active practice clock comparing **Condition A (`early_worked` — Personalized 1-Turn Diagnosis + Worked DFA Redesign + Extra Isomorphic Scenarios)** vs. **Condition B (`socratic` — Up to 3 Single-Question Socratic Error-Probing Turns + Worked DFA Redesign)**.
- **Why `05-823` Module 9 (`DFA`) Eliminates Ceiling Compression:** Unlike general single-variable A/B common sense (where intuitive novices score `70%–85%` at baseline), `2x2` Difficulty Factors Assessment requires exact structural cell matching, Latin-square form counterbalancing, marginal main-effect calculation, and difference-of-differences interaction math (`[E11 - E01] - [E10 - E00]`) that frequently overturns "expert blind spot" intuition (Koedinger & Nathan, 2004; Heffernan & Koedinger, 1997; Baker, Corbett & Koedinger, 2007) — yielding an expected Pre-Test baseline of `~25%–35%` and Post-Test mean of `~60%–75%` with zero math prerequisite beyond arithmetic/percentages.
- **Programmatic Research Arc:** Pairs directly with the live `No API 01` study (`theoretical_cta_v1`, `05-823` Module 8 *Theoretical CTA*) under IRB-approved course #1 (`05-823 E-Learning Design Principles and Methods`).
- **KLI Fixed-Time KC Scope Guarantee (`Zero Breadth Confound`):** Targets **strictly `2` pure Knowledge Components (`KC1 = 9.1`, `KC2 = 9.2`)**. **100% of assessed KCs (`{KC1, KC2}`) are practiced starting in Scenario 1 (`P01`)**, and Scenarios `P02..P12` introduce **zero new KCs** (purely isomorphic transfer across 12 domains).
- **Baseline Pre-Test:** **Included (`Form_A`, 10 items: `5 KC1 + 5 KC2`)** — silently scored server-side with zero score or item feedback shown to learners, matching `theoretical_cta_v1`.
- **Gemini Model:** **`gemini-2.5-flash`** (`temperature: 0.2`, `responseMimeType: "application/json"`, strict `responseSchema`, `thinkingBudget: 0`, zero PII transmitted; `20:00` active practice clock pauses automatically while awaiting Gemini HTTP responses).

---

## 1. Content & KLI Scope Architecture (`05-823` Module 9: Quantitative CTA — DFA)

### The 2 Pure Focal Knowledge Components (`KC1` & `KC2`)

| KC ID | Code & Title | Cognitive Operation Practiced in Every Scenario (`P01..P12`) | Classic Novice Blind Spot (Triggers Gemini Tutoring & Prevents Pre/Post Ceiling) |
| :--- | :--- | :--- | :--- |
| **`KC1`** | **`9.1`: Construct unconfounded 2x2 factorial DFA task contrasts** | Verify single-factor changes across rows (`Factor A`) and columns (`Factor B`) while holding numbers (whole vs. decimal), algebraic variables, operator count/precedence, unknown position (`start-unknown` vs. `result-unknown`), semantic animacy, and visual scaffolds constant; rotate 4 matched cover stories across 4 Latin-square forms. | Missing subtle Cell `11` structural shifts (e.g., switching `6, 66, 84` to decimals `\$6.50, \$85.90`, dropping variable `m` for constant `\$12`, writing `4 3/4 - 1 1/3` where `9/12 > 4/12` requires zero borrowing, crossing `v = 0` on velocity graphs) or repeating 1 cover story across all 4 cells on the same student form. |
| **`KC2`** | **`9.2`: Diagnose main effects, interactions, and targeted instruction from 2x2 DFA error tables** | Compute Marginal Main Effect `A = (E10 + E11)/2 - (E00 + E01)/2`, Marginal Main Effect `B = (E01 + E11)/2 - (E00 + E10)/2`, and `2x2` Interaction `= (E11 - E01) - (E10 - E00)`, then select instruction targeting the empirical bottleneck rather than near-zero intuitive factors. | Subtracting diagonal extremes (`E11 - E00`) as a "main effect", reading only baseline simple effects (`E10 - E00`), mistaking two purely additive main effects (`+18%` and `+20%`, `0%` interaction) for a synergistic interaction, or recommending expert-blind-spot drills on `+2%` null factors instead of `+34%` bottlenecks. |

### 12 Isomorphic Two-Flaw Scenarios (`P01..P12`)
Every scenario (`P01` Algebra Story vs. Equation x Start-Unknown; `P02` 2-Op Symbolizing x Reading Hint; `P03` Scatterplot Nominal vs. Quant Distractors; `P04` Python Loop Bounds x Nesting; `P05` SQL `LEFT JOIN` x `WHERE` Null-Trap; `P06` Isosceles Orientation x Angle Role; `P07` Bayesian Natural Frequencies x Rare Base Rate; `P08` Fraction Subtraction LCD x Borrowing; `P09` Stoichiometry Grams x Limiting Reactant; `P10` Kinematics Graph x Negative Slope; `P11` Object-Relative Clause x Passive Voice; `P12` Accounting Accrual x Partial-Year Proration) embeds **`1 KC1` task/form confound + `1 KC2` error-table/instructional misinterpretation**.

---

## 2. Psychometric Pre/Post Assessment Bank (`40` Items = `4` Matched Forms x `10` Items)

- **`Form_A` (`DFA-Q01A..DFA-Q10A`, `5 KC1 + 5 KC2` strictly alternating):** Closed-book **Baseline Pre-Test** (`routeKind: 'pre_test'`, silent server scoring, zero score or item feedback shown to learner).
- **`Form_B`, `Form_C`, `Form_D` (`DFA-Q01B..DFA-Q10D`, `10` items each: `5 KC1 + 5 KC2` strictly alternating):** Closed-book **Post-Quiz** (`routeKind: 'post_quiz'`), with `Form_B` Attempt 1 serving as the primary AIED 2027 transfer endpoint.
- **Verified Option-Length Symmetry (`build_learnlab_ai01_json.py`):**
  - Mean correct-option length = **`78.8` chars** vs. mean distractor length = **`78.8` chars** (`15.0%` strictly longest, `25.0%` strictly shortest — zero length testwiseness).
  - Balanced answer keys (`a/b/c/d` each `2–3` times per form), strict `KC1/KC2` alternation, and `0` em-dashes.

---

## 3. Repository File Map (`gautamyadavs/learnlab-researchexperimentation-cta`)

- **Global Design Rules:** [`AGENTS.md`](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/AGENTS.md) and [`LEARNLAB_STUDY_DESIGN_RULES.md`](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/docs/LEARNLAB_STUDY_DESIGN_RULES.md)
- **Compiler & Item Bank:** [`scenarios_data.py`](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/scripts/ai01-compiler/scenarios_data.py), [`quiz_items_ab.py`](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/scripts/ai01-compiler/quiz_items_ab.py), [`quiz_items_cd.py`](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/scripts/ai01-compiler/quiz_items_cd.py), [`build_learnlab_ai01_json.py`](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/scripts/ai01-compiler/build_learnlab_ai01_json.py) -> [`dfa-ai01-v1.json`](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/lib/courses/dfa-ai01-v1.json) (`packageId: 'dfa_ai01_v1'`, `datasetName: 'quantitative_cta_dfa_ai01_v1'`)
- **Gemini 2.5 Flash Client:** [`gemini-tutor.ts`](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/lib/courses/gemini-tutor.ts)
- **Database Migration & Grants:** [`011_ai_tutor_telemetry.sql`](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/mysql/migrations/011_ai_tutor_telemetry.sql), [`mysql-grants-011-ai-tutor.sql`](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/deploy/mysql-grants-011-ai-tutor.sql)
- **Course Engine & Exports:** [`registry.ts`](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/lib/courses/registry.ts), [`engine.ts`](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/lib/courses/engine.ts), [`datashop-xml.ts`](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/lib/courses/datashop-xml.ts), [`oli-course.ts`](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/lib/oli-course.ts)
- **UI & Seeding:** [`TimedAiPracticeArena.tsx`](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/components/course/TimedAiPracticeArena.tsx), [`NativeCoursePlayer.tsx`](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/components/course/NativeCoursePlayer.tsx), [`seed-local-ai01-preview.ts`](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/scripts/seed-local-ai01-preview.ts), [`seed-production-ai01-study.ts`](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/deploy/tools/seed-production-ai01-study.ts)
- **Integration Tests:** [`ai01-gemini-course.test.ts`](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/tests/ai01-gemini-course.test.ts)
