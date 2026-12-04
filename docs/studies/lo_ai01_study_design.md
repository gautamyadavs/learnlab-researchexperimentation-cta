# Study 3 (`writing_los_v1`) Design & Assessment Specification — Writing Measurable Learning Objectives (`05-823` Module 4.1)

**Locked-In Settings (`v1.0.0` — 2-KC Mixed MCQ + 1-Sentence Open-Ended Edition):**
- **Study Contrast (`writing_los_v1`, Replicating Study 2's Fixed `20:00` Clock on an Accessible Topic):**
  - **Condition A (`early_worked`, 500 seats):** 1-turn personalized error diagnosis + immediate Worked Objective Rewrite (enabling practice across more isomorphic scenarios within `20:00`).
  - **Condition B (`socratic`, 500 seats):** Up to 3 single-question Socratic error-probing turns (Carvalho *Generate-Then-Validate* architecture) before unlocking the Worked Objective Rewrite.
  - **Latency-Paused Clock:** The `20:00` (`1,200,000 ms`) active practice timer pauses automatically while awaiting Gemini HTTP responses.
- **IRB Pre-Consent Parameters:** `course_domain: '05-823 E-Learning Design Principles and Methods'`, `learning_topic: 'Writing Measurable Learning Objectives: KLI, Bloom’s Taxonomy, and ABCD'`, `estimated_minutes: 60`, `session_count: 1`, `access_window: '1 month'`.
- **KLI Fixed-Time KC Scope Guarantee (`Zero Breadth Confound`):** Strictly `2` focal Knowledge Components (`KC_LO_4_1A = 4.1a`, `KC_LO_4_1B = 4.1b`). **100% of assessed KCs are practiced starting in Scenario 1 (`LO-P01`)**, and `LO-P02..LO-P12` introduce **zero new KCs**.

---

## 1. Finalized Target Learning Objectives (`LO1` & `LO2`)

| KC ID | Code & Title | Full Measurable Objective (ABCD + KLI + Bloom) | Flaws Diagnosed & Repaired (`05-823` M4.1 Scope) |
| :--- | :--- | :--- | :--- |
| **`KC_LO_4_1A`** | **`4.1a`: Formulate learner-centered, observable, single-skill behaviors** | Given a flawed draft instructional goal, learners will diagnose and replace instructor-centered phrasing, classroom-activity descriptions, covert mental-state verbs, or compound multi-goal sprawl with one learner-centered, overt action verb targeting a single coherent capability. | Instructor actions (*teach, provide, lecture, cover, expose*), classroom activities (*group discussion, watch video, complete worksheet*), covert verbs (*understand, learn, know, comprehend, appreciate, become aware/familiar*), verb-less topics, and 3+ verb compound sprawl. |
| **`KC_LO_4_1B`** | **`4.1b`: Align action verbs, task conditions, and criteria with target KLI and Bloom levels** | Given an instructional brief specifying the intended capability (Fact, Skill, or Principle) and performance context, learners will select an aligned action verb and specify a task-authentic condition (and mastery criterion where needed) so the objective measures the intended cognitive level rather than rote recall, instructional history, or grade proxies. | KLI Fact/Skill/Principle × Revised Bloom level mismatches (including why Category 2 header *Understand* requires observable sub-verbs *explain, classify, infer, paraphrase*), prior-instruction pseudo-conditions (*"After Lecture 3"*), and exam-grade proxies (*"score 80% on Quiz 2"*). |

---

## 2. Parallel Assessment Matrix (`60` Items = `6` Disjoint Forms × `10` Items)

- **Forms:** `Form_A` (closed-book silent **Pre-Test**) + `Forms B, C, D, E, F` (up to **5 unique Post-Quiz attempts**) = **`36` MCQs + `24` brief 1-sentence Open-Ended rewrites**.
- **Per-Form Balance (`10.0` Max Points = `5.0 pts KC_LO_4_1A` + `5.0 pts KC_LO_4_1B`):**
  - `Q01..Q06`: `6` 4-option MCQs (`1.0 pt` each; `3` `4.1a` + `3` `4.1b` strictly alternating; uniform global key counts `a=9, b=9, c=9, d=9`; strictly-longest-key rate `22.2%`; `0` IWF flags).
  - `Q07..Q10`: `4` brief 1-sentence Open-Ended objective rewrites (`1.0 pt` max each via two `0.5`-pt criteria `C1` + `C2` -> `0 / 0.5 / 1.0` partial credit; `2` `4.1a` + `2` `4.1b` strictly alternating).
- **Certificate Mastery Rule (`>= 80%` = `>= 8.0 / 10.0`):** Even with `6/6` MCQs (`60%`), learners must earn at least `2.0 / 4.0` open-ended credit plus Post-Survey completion for automatic Certificate issuance.
- **Hybrid Autograder (`lib/courses/ai-open-grader.ts`):** Combines `gemini-2.5-flash` (`temperature: 0.0`, `thinkingBudget: 0`, JSON schema, PII-scrubbed, prompt-injection guarded) with deterministic `disallowedPatterns` / `requiredConceptGroups` guardrails so banned covert/instructor/rote-recall verbs and prior-instruction pseudo-conditions never receive inflated credit.
