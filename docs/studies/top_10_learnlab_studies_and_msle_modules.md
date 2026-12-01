# Top 10 Next LearnLab A/B Studies & Top 3 MSLE/METALS Modules per Study

Grounded in the [LearnLab A/B study catalog and 2027 paper priorities](https://docs.google.com/spreadsheets/d/1xrklYQ94fSEByNcPmVDj8uw0tk8ZFrL2nJUgNJriKjI/edit), the approved family IRB protocol `STUDY2026_00000371` ([irb.ts](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/lib/irb.ts#L12-L20), [protocol.txt](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/docs/irb/approved/2026-11-04/protocol.txt#L27-L60)), the native course engine powering Theoretical CTA v1.2.0 ([registry.ts](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/lib/courses/registry.ts#L139-L191), [engine.ts](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/lib/courses/engine.ts#L114-L160), [NativeCoursePlayer.tsx](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/components/course/NativeCoursePlayer.tsx#L1160-L1325)), and the OLI/Torus alignment spreadsheets across all MSLE/METALS courses.

> [!IMPORTANT]
> **Reference Benchmark (`Study #0` — Already Staged):** Catalog item **`No API 01` (*CTA Default Path: Passive Emphasis vs. Active Emphasis*)** is already built and staged as `theoretical_cta_v1` (`500` + `500` seats, L@S 2027 target) using **05-823 Module 8 (*Think-Alouds & Theoretical CTA*)**. Below are the **Top 10 new studies (`#1`–`#10`)** from the remaining 82 catalog entries (`56` No-Live-API + `26` Live-AI-API), plus **2 Zero-API Swap-Ins** in case you want all 10 new studies to run with zero LLM API dependencies.

---

## 1. Selection Criteria & Course Eligibility Guardrails

To run cleanly on `learnlab.org/researchexperimentation` like `theoretical_cta_v1`, candidate studies and modules were filtered against five criteria:

1. **Single-Session Asynchronous Volunteer Fit (`30` or `60` min):** Avoids multi-day return-rate attrition (which penalizes `No API 03` delayed quiz retakes and `No API 46` multi-session spacing in unpaid adult volunteer recruitment) and requires zero browser extensions, cameras, or external installs.
2. **Native LearnLab Engine & DataShop v4 Telemetry Compatibility:** Prioritizes designs that leverage existing or near-turnkey capabilities in [NativeCoursePlayer.tsx](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/components/course/NativeCoursePlayer.tsx) and [datashop-xml.ts](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/lib/courses/datashop-xml.ts) (single login without OLI email-matching drop-off, microsecond `course_events` ledger, isomorphic quiz forms, and automatic DataShop XML export).
3. **2027 Paper Shortlist & Venue Alignment:** Captures **all 7 remaining studies on the `Paper shortlist` tab** (Ranks `#2`–`#8` targeting **L@S 2027** [Jan 22/29], **AIED 2027** [Jan 22/Feb 1], and **EDM 2027** [Feb 8/15]) plus the **3 highest-leverage No-API studies** that directly isolate causal mechanisms left open by `No API 01`.
4. **IRB `STUDY2026_00000371` Appendix A Course Priority:**
   - **Immediate Launch (Zero IRB Amendment):** Modules from the **4 IRB-approved MSLE/METALS core courses** — **05-823** (*E-Learning Design Principles and Methods*, 20 OLI modules + 7 Certificate courses), **05-840** (*Tools for Online Learning*, 12 OLI modules + 4 Certificate courses), **05-738** (*Evidence-Based Educational Design*, 11 OLI modules), and **05-660** (*Interaction Design Fundamentals*, 12 active Fall 2026 OLI modules + 2 live Certificate courses).
   - **MSLE/METALS Electives Created on Torus (Require Appendix A Addition):** **05-832** (*Personalized Online Learning*, 14 units + 4 Certificate courses) and **LAEDS** (*Learning Analytics & Educational Data Science*, 13 OLI modules + 2 Certificate courses) are noted only as optional bonus fits because adding them requires an IRB Appendix A modification.
   - **Conditional Fallback Only:** **Learnvia Calculus I & II** (already in Appendix A, adapted into LearnLab/OLI) are recommended **only** where an MSLE topic hits a specific psychometric or modeling constraint.
5. **Existing Assessment Bank Depth:** Prioritizes MSLE modules with large verified inline + quiz banks in Google Drive (`05-840` M9 = `120` items; `05-738` M2 = `132` items; `05-840` M11 = `112` items; `05-738` M5 = `70+` items; `05-660` M7 = `50` items; `05-823` M20 = `44` items).

```mermaid
flowchart LR
    subgraph Tier1["Tier A: Zero Code Changes in Native Player (Ready Now)"]
        S1["#1 No API 02: Feedback Timing (EDM)"]
        S2["#2 No API 04/12: Varied vs Repeated Practice (EDM/L@S)"]
        S4["#4 No API 13: Required Do-First vs Explain-First (L@S)"]
        S6["#6 No API 11: Wrong-Choice vs Right-Answer Feedback (L@S)"]
    end
    subgraph Tier2["Tier B: Lightweight Deterministic UI/Engine Rules (No LLM API)"]
        S3["#3 No API 05: Refined Split KC Loop (EDM)"]
        S5["#5 No API 07: Proactive Hint Offer on Stall (L@S/EDM)"]
        S7["#7 No API 55/06: Feedforward Rule Timing & BKT (EDM)"]
        S8["#8 No API 08: Error-Only vs Every-Item Rationale Menu (L@S)"]
    end
    subgraph Tier3["Tier C: Approved CMU LLM Endpoint Needed (Shortlist #3 & #4)"]
        S9["#9 AI 02: AI-Selected Expert vs AI-Written Feedback (AIED)"]
        S10["#10 AI 01: Fixed-Clock Socratic vs Early Worked Answer (AIED)"]
    end
    Tier1 --> Tier2 --> Tier3
```

---

## 2. Executive Summary Matrix

| # | Catalog ID & Shortlist Rank | Study Contrast (Condition A vs. Condition B) | Target Venue | LearnLab Build Effort | Top 3 MSLE/METALS Modules (All Appendix A Approved) | Calculus Fallback Needed? |
| :- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **`No API 02`** *(Shortlist #2)* | **Immediate** per-item explanatory feedback vs. **End-of-Topic/Block** batch feedback release (format & stakes fixed) | **EDM 2027** | **Zero code** (`practiceFeedbackMode` already built!) | 1. `05-738` M2 (*Restatement vs. Implication*)<br>2. `05-840` M9 (*Guided Discovery*)<br>3. `05-823` M20 (*KLI Principle Matching*) | **No** |
| **2** | **`No API 04` + `12`** *(Shortlist #6)* | **Exact token repetition** (or fixed context) vs. **Varied isomorphic scenarios** (or varied context) across matched exposures | **EDM / L@S 2027** | **Zero code** (JSON route/carousel authoring) | 1. `05-738` M5 (*6-Way Goal Classification*)<br>2. `05-660` M7 (*IxD Laws, Affordances & Signifiers*)<br>3. `05-823` M16 (*Modality & Redundancy*) | **No** |
| **3** | **`No API 05`** *(Shortlist #5)* | Practice selected via **Legacy KC map** vs. **Refined Split KC map** (`LLM vs LE KC Review` splits) | **EDM 2027** | **Low** (static split-balanced sequence or ~40-line mastery counter) | 1. `05-823` M20 (*KLI Match*, ΔBIC = `96.66`)<br>2. `05-823` M19 (*Good Experiments*, ΔBIC = `48.69`)<br>3. `05-823` M13 (*Worked Examples & Control*, ΔBIC = `15.36`) | **No** (KC splits already exist in `05-823`!) |
| **4** | **`No API 13`** *(CTA Companion)* | **Required Explanation → Practice** vs. **Required Practice → Explanation** (100% exposure-matched) | **L@S / EDM 2027** | **Zero code** (2 fixed `primarySequence` routes) | 1. `05-823` M18 (*Segmenting & Pretraining*)<br>2. `05-840` M8 (*Scaffolding & Fading*)<br>3. `05-660` M4 (*Gestalt Principles*) | **No** |
| **5** | **`No API 07`** *(Shortlist #7)* | **On-demand Hint button** vs. **Proactive Hint Offer** (Accept/Dismiss) after error stall | **L@S / EDM 2027** | **Low** (~40-line offer banner + 2 telemetry events; no API) | 1. `05-840` M10 (*Fostering Help-Seeking*)<br>2. `05-823` M9 (*Difficulty Factors Assessment*)<br>3. `05-840` M11 (*Cooperative Learning*) | **Optional** (`Calc I 2.4` / `3.5` only if multi-step algebra stalls wanted) |
| **6** | **`No API 11`** *(Feedback Content)* | Length-matched **Correct-Solution Rationale** vs. **Wrong-Reasoning Misconception Diagnosis** | **L@S / AIED 2027** | **Zero code** (`explanation` vs. `choice.feedback` already in engine) | 1. `05-738` M7 (*Perceived vs. Actual Learning & WEIRD*)<br>2. `05-823` M15/M17 (*Multimedia, Contiguity & Coherence*)<br>3. `05-660` M10 (*Problem Reframing & Ideation*) | **No** |
| **7** | **`No API 55` → `06`** *(Shortlist #8)* | **Feedforward** rule/example shown *just before* attempt (fixed `55` or BKT-triggered `06`) vs. **Attempt-First Feedback** | **EDM 2027** | **Zero code** for `55`; **Low** (~50-line BKT state) for `06` | 1. `05-738` M6/M10 (*ICAP Engagement Classification*)<br>2. `05-823` M3/M4 (*KLI KCs & ABCD/Bloom Goals*)<br>3. `05-660` M2/M5 (*Grid Systems & Color Theory*) | **Conditional** (`Calc I 3.4–3.5` if Phase 2 BKT needs dense 10-item homogeneous rule curves) |
| **8** | **`No API 08`** *(Self-Explanation)* | Rationale menu prompted **After Every Item** vs. **Only After First Error** under a fixed clock | **L@S / EDM 2027** | **Low** (conditional follow-up MCQ card + timer; no API) | 1. `05-840` M1 (*Properties of Tools & SALT Rubric*)<br>2. `05-823` M6 / `05-840` M3 (*Assessment & 19 MCQ Flaws*)<br>3. `05-738` M11 (*Evaluation Research & Validity*) | **Optional** (`Calc I 3.4` only for 1:1 domain match to `arXiv:2604.00142`) |
| **9** | **`AI 02`** *(Shortlist #3; Zero-API twin `No API 35`)* | Same LLM diagnoses error → selects **Expert-Written Template** vs. **Live AI-Written Feedback** | **AIED 2027** | **Medium** (`short_text` card + CMU-approved zero-PII LLM route) | 1. `05-738` M2/M8 (*Writing Design Implications*)<br>2. `05-823` M6 / `05-840` M3 (*Rewriting Flawed MCQs*)<br>3. `05-823` M8 (*Theoretical CTA Production Rules*) | **Yes, if classifier precision < 85%** on prose → `Calc I 2.4` (*Algebraic Limits*) or `3.4–3.5` |
| **10** | **`AI 01`** *(Shortlist #4)* | Fixed practice clock: **Early Worked Answer + More Analogous Problems** vs. **Multi-Turn Socratic Error Probing** | **AIED 2027** | **Medium** (practice clock + multi-turn dialogue/branching + CMU LLM) | 1. `05-823` M9 (*Designing a DFA Experiment*)<br>2. `05-823` M19 (*Debugging A/B Confounds*)<br>3. `05-738` M8 (*Assessment Triangle & Rubric Alignment*) | **Yes, for direct replication** of `arXiv:2611.20061` → `Calc I 4.8` (*Applied Optimization*) |

---

## 3. Detailed Study Plans & Top 3 MSLE/METALS Module Selections

### Study 1: Feedback Timing with Item & Quiz Format Held Fixed (`No API 02` — Shortlist Rank #2)
- **Research Question & Paper Contribution (EDM 2027):** In your Spring 2021 Chemistry mixed-effects analysis ([Chemistry replication guide](https://docs.google.com/document/d/1tTXGPOhOO0nptaD6INP72G0RHogNel8oTHFp02F_0rk/edit)), prior delayed-feedback steps strongly predicted later quiz accuracy (`prior_delayed:quiz` = `0.04884` vs. `prior_immediate:quiz` = `0.00837`, z = `8.70`), but checkpoint quiz stakes/context coincided with delayed timing. Randomizing immediate per-item release vs. end-of-block release inside the **exact same interface, stakes, and item sequence** cleanly isolates the causal effect of feedback timing on unseen same-KC transfer.
- **Why It Runs Like Theoretical CTA on LearnLab:** **Already implemented in your codebase!** [NativeCoursePlayer.tsx](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/components/course/NativeCoursePlayer.tsx#L1162-L1325) and [registry.ts](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/lib/courses/registry.ts#L5) already support `practiceFeedbackMode: 'end_of_question' | 'end_of_topic'` with an `"End-of-Topic Feedback Reveal"` button and microsecond release timestamps.
- **Top 3 MSLE/METALS Modules:**
  1. **`05-738` OLI Module 2 — *Perspectives on Educational Design (Restatement vs. Actionable Implication)*:** Contains **`98` inline items and `34` quiz items** across 4 tightly parallel sub-KCs (Goals `18/11`, Assessment `24/9`, Instruction `38/11`, Evaluation `18/3` in [Alignment Spreadsheet - Evidence-Based Educational Design](https://docs.google.com/spreadsheets/d/1J_xr24Id1-kaaVzHUcs02siWoli4bO6SuesiJm-4qYA/edit)). Ideal for 3 practice blocks of 4–6 items followed by a 12-item unseen transfer quiz.
  2. **`05-840` OLI Module 9 — *Guided Discovery*:** Features **`12` inline + `108` quiz bank items** (`90` on boundary conditions + `18` on feedback design in [Alignment Spreadsheet - Tools for Online Learning](https://docs.google.com/spreadsheets/d/1mzrXXuyGC2cla5MVBf5gOZzE7QgkhjiFW0YunUxcPT8/edit)), providing effortless multi-form random draws (`Form_A..Form_F`) with zero item reuse.
  3. **`05-823` OLI Module 20 — *Applying the Guidelines & KLI Synthesis*:** `18` inline + `26` quiz bank items requiring multi-feature coordination (KC type → learning process → instructional principle), where premature immediate feedback can short-circuit integrative comparison across consecutive problems.
- **Calculus Fallback:** **Not needed.** MSLE modules provide deep shared-KC banks and zero math-prerequisite screening loss.

---

### Study 2: Exact Item Repetition vs. Isomorphic & Contextual Variation (`No API 04` + `No API 12` — Shortlist Rank #6)
- **Research Question & Paper Contribution (EDM / L@S 2027):** Causal adult-volunteer RCT follow-up to Yadav, Carvalho, McLaughlin & Koedinger (`arXiv:2405.09655`) and Paulo's token-vs.-context hypothesis. Tests whether practicing `k = 4` varied scenarios per KC (`No API 04`) — or repeating an identical target scenario surrounded by varied vs. fixed neighboring cases (`No API 12`) — improves first-attempt accuracy on genuinely unseen transfer items, scored separately from exact-item memory.
- **Why It Runs Like Theoretical CTA on LearnLab:** **Zero code changes.** Condition A and Condition B are simply two `activity_carousel` sequences in a JSON course package leading to a common two-part post-quiz (unseen transfer block + familiar-item memory block).
- **Top 3 MSLE/METALS Modules:**
  1. **`05-738` OLI Module 5 — *Targeting Explicit Goals (Cognitive vs. Metacognitive × Knowledge / Skills / Dispositions)*:** `40+` inline + `30+` bank goal-classification items across diverse subject domains, making it straightforward to hold the structural KC constant while varying surface domain context (or repeating exact goal tokens).
  2. **`05-660` OLI Module 7 — *Interaction Design Principles (IxD Laws, Affordances, Signifiers & Feedforward)*:** **`50` bank items across `7` LOs** ([Alignment Spreadsheet - IxDF](https://docs.google.com/spreadsheets/d/1laOI4gKk54NpRHDEea_rGQ9q4lF5xVnZLtkG0epYFy4/edit), also polished in the *Core Principles of Interaction Design* Certificate course), allowing rich visual/scenario variation across everyday mobile, web, and physical interfaces.
  3. **`05-823` OLI Module 16 — *Modality & Redundancy Principles*:** `15` inline + `25` bank items where `05-823` DataShop curves (`16.4` / `16.5`) explicitly show students memorizing canonical phrases without generalizing to unfamiliar instructional screens.
- **Calculus Fallback:** **Not needed.**

---

### Study 3: Closing the Loop on a Refined Knowledge-Component Model (`No API 05` — Shortlist Rank #5)
- **Research Question & Paper Contribution (EDM 2027):** A KC model with a better statistical fit (lower AIC/BIC) matters instructionally only if changing practice allocation under the new KC map improves student learning on held-out transfer. Directly executes Paulo's "close-the-loop" design using your empirical KC refinement work.
- **Why It Runs Like Theoretical CTA on LearnLab:** Requires zero external AI API. Under a fixed 12-item practice budget, Arm A allocates items evenly under the coarse legacy LO tag (over-practicing easy recognition items), whereas Arm B allocates dedicated practice slots (or mastery checks) to both sub-skills uncovered by the split KC model, followed by a balanced unseen post-quiz.
- **Top 3 MSLE/METALS Modules (Directly Backed by `05-823` `LLM vs LE KC Review` Data):**
  1. **`05-823` OLI Module 20 — *Applying the Guidelines (KLI Principle Selection)*:** Change `#10` in [Alignment Spreadsheet - E-learning](https://docs.google.com/spreadsheets/d/1bNnzVej4ISU40arZHtk5OJc2iQvqUOqMpaVMsKMI7bM/edit) (`LLM vs LE KC Review` tab) splits `20.2 use_kli_choose_ip_match_kc_lp` into routine matching vs. `20.2a resolve_novel_or_confusable_ip_match` (**`17` steps moved, ΔBIC = `96.66`**; `44` items available).
  2. **`05-823` OLI Module 19 — *In-Vivo Experimentation & A/B Testing*:** Change `#6` splits `19.1 identify_charctrstcs_good_exprmt` into explicit feature recognition vs. `evaluate_causal_validity_of_experiment` (**`13` steps moved, ΔBIC = `48.69`**), alongside Change `#17` on `19.4` (*optimizing near-term performance vs. learning*, ΔBIC = `14.64`).
  3. **`05-823` OLI Module 13 — *Leveraging Examples in E-Learning & Learner Control*:** Change `#4` splits `13.3b ewe_use_vc_design_far_trans` into routine far-transfer vs. `multicue_design_discrimination` (**`16` steps moved, ΔBIC = `15.36`**), paired with the flat learning curve on `13.2` (*adding self-explanation to worked examples*). *(Bonus non-823 option: `05-823` Module 11 where `11.3` and `11.1` splits yield ΔBIC = `73.08` and `60.98`.)*
- **Calculus Fallback:** **Not needed** — `05-823` already contains the exact historical DataShop ΔBIC split evidence required to motivate an EDM 2027 paper! *(Note: `LAEDS` Module 7/8 or `05-832 POL` also teach KC modeling, though `05-823` requires zero IRB amendment.)*

---

### Study 4: Pure Required Ordering — Explain-First vs. Practice-First with Exposure Fixed (`No API 13`)
- **Research Question & Paper Contribution (L@S / EDM 2027):** In `No API 01` (*CTA Default Path*), optional drawers turn resource use into an endogenous learner choice. Reviewers inevitably ask whether any difference between Active-Emphasis and Passive-Emphasis stems from **cognitive ordering** (productive failure / preparation for future learning before watching explanations) or **differential total exposure** (learners skipping optional videos/practice). `No API 13` requires **both** the explanation and the matched practice in every topic while randomizing their order (`Explain → Practice` vs. `Practice → Explain`), forming a two-study programmatic story with `No API 01`.
- **Why It Runs Like Theoretical CTA on LearnLab:** **Zero code changes** in [registry.ts](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/lib/courses/registry.ts#L148-L155) — just wire `primarySequence` as `p1 → a1 → check1` vs. `a1 → p1 → check1` with `optionalDrawer: null`.
- **Top 3 MSLE/METALS Modules:**
  1. **`05-823` OLI Module 18 — *Segmenting & Pretraining Principles*:** Short chunked videos + concrete before/after e-learning examples + `18` aligned practice/quiz items; highly accessible to general adult learners in a single 45-minute session.
  2. **`05-840` OLI Module 8 — *Scaffolding & Fading in Course Design*:** Already packaged as a standalone LearnLab Certificate course (*Scaffolding and Fading in Course Design*) with `20` inline + `30` bank items across Zones of Ability, Scaffolding Mechanisms, and Freeing/Fuzzing/Furthering.
  3. **`05-660` OLI Module 4 — *Gestalt Principles*:** Visual, fast-paced UI grouping/hierarchy module (`35` bank items across `7` LOs, deployed in *Core Principles of Interaction Design* Certificate course), ideal for testing whether attempting visual UI critiques *before* lecture sharpens perception of Gestalt cues.
- **Calculus Fallback:** **Not needed.**

---

### Study 5: Proactive Hint Offer After Error Stalls vs. On-Demand Hint Button (`No API 07` — Shortlist Rank #7)
- **Research Question & Paper Contribution (L@S / EDM 2027):** Directly tests Ken's November 19 help-seeking hypothesis: novices often fail to request available hints when stuck due to poor metacognitive calibration. Holding hint text and earliest eligibility constant, Arm A shows a passive `"Request Hint"` button while Arm B proactively offers `"Would you like a hint on the key distinction here? [View Hint] [Dismiss]"` after a predefined error trigger, measuring **unaided next-problem transfer**, completion, uptake, and dismissal.
- **Why It Runs Like Theoretical CTA on LearnLab:** Fast deterministic rule (~40 lines in [NativeCoursePlayer.tsx](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/components/course/NativeCoursePlayer.tsx) + two `course_events` tags), **zero live AI API**.
- **Top 3 MSLE/METALS Modules:**
  1. **`05-840` OLI Module 10 — *Fostering Help-Seeking*:** `23` inline + `30` bank items covering help-seeking stages, executive vs. instrumental help-seeking, and tool design — high novice error rates on subtle scenario diagnoses.
  2. **`05-823` OLI Module 9 — *Quantitative CTA: Difficulty Factors Assessment (DFA)*:** Multi-step experimental factor-design problems (including ordering/multi-part items akin to `T04` in `theoretical_cta_v1`) where novices frequently stall on isolating a single difficulty factor.
  3. **`05-840` OLI Module 11 — *Cooperative Learning*:** `9` inline + **`103` quiz bank items** (`22` Jigsaw + `47` group size/composition + `34` data-based interventions for free-riding/isolation) providing ample multi-item chains to measure immediate vs. next-problem unaided transfer.
- **Calculus Fallback (Optional):** If reviewers specifically want **multi-step symbolic input stalls** (2+ failed algebraic steps inside one problem rather than MCQ/ordering retries), use **Learnvia Calculus I `2.4 Evaluating limits algebraically` or `3.5 Chain rule`**.

---

### Study 6: Misconception-Diagnostic Feedback vs. Correct-Solution Rationale (`No API 11`)
- **Research Question & Paper Contribution (L@S / AIED 2027):** Tests Ken's July MuFIN question and Paulo/Michael's precomposed error-category hypothesis without any LLM variance: when a learner selects a lure distractor, does explaining **why that specific reasoning fails + how to spot the cue next time** improve transfer on new misconception-lure items compared to an equally detailed, length-matched explanation of **why the correct answer is right**?
- **Why It Runs Like Theoretical CTA on LearnLab:** **Zero code changes!** [engine.ts](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/lib/courses/engine.ts#L125-L141) already evaluates `McqChoiceSpec` with both per-choice `feedback` and item-level `explanation`. Arm A renders the length-matched `explanation` on errors; Arm B renders distractor-specific `choice.feedback`.
- **Top 3 MSLE/METALS Modules:**
  1. **`05-738` OLI Module 7 — *Educational Technology, Perceived vs. Actual Learning & WEIRD Generalizability*:** `12` inline + `32` bank items targeting entrenched intuitive misconceptions (e.g., fluency/feeling-of-learning illusions from Deslauriers et al. 2019).
  2. **`05-823` OLI Modules 15 & 17 — *Multimedia, Contiguity, Coherence & Personalization Principles*:** Classic seductive-details and "more media = better engagement = better learning" misconceptions (`30+` inline/bank items).
  3. **`05-660` OLI Module 10 — *Problem Reframing & Ideation*:** **`45` bank items** where novices systematically select frames that smuggle in premature UI solutions rather than user needs.
- **Calculus Fallback:** **Not needed.**

---

### Study 7: Feedforward Rule-Before-Attempt vs. Feedback-After-Attempt & BKT-Triggered Feedforward (`No API 55` → `No API 06` — Shortlist Rank #8)
- **Research Question & Paper Contribution (EDM 2027):** Implements Ken, Gillian, and Paulo's feedforward research arc in the exact two-stage sequence recommended in `Paper shortlist` Rank `#8`:
  - **Stage 1 (`No API 55`, Zero Code):** Show the compact discrimination rule / worked micro-example **immediately before** each confusable practice item (`Feedforward`) vs. **immediately after** the learner's attempt (`Feedback`), keeping total rule exposures and final solutions identical, tested on unprompted transfer items.
  - **Stage 2 (`No API 06`, ~50-line Offline-Calibrated BKT Rule):** Trigger the feedforward rule card *only* when the learner's estimated `P(correct)` on that KC falls below a target threshold (balancing productive effort with success motivation) vs. an exposure-matched fixed schedule.
- **Top 3 MSLE/METALS Modules:**
  1. **`05-738` OLI Modules 6 & 10 — *ICAP Framework (Passive, Active, Constructive, Interactive)*:** `23` inline + `41` bank items across M6/M10; discriminating *Active* vs. *Constructive* and *Constructive* vs. *Interactive* verb/activity pairs has crisp overt-output decision rules ideal for compact feedforward cards.
  2. **`05-823` OLI Modules 3 & 4 — *KLI Knowledge Components & ABCD/Bloom Goal Alignment*:** High initial error rates when classifying variable-vs.-constant condition/response KCs without an explicit rule table.
  3. **`05-660` OLI Modules 2 & 5 — *Grid Systems (`36` bank items) & Color Theory (`34` bank items)*:** Concrete layout/contrast decision rules applied across visual interface cases (also live in *Designing Information* Certificate course).
- **Calculus Fallback (Recommended Only for Stage 2 Adaptive BKT `No API 06` if KC Chains Are Too Short):** If historical DataShop fits show an MSLE module has fewer than 6–8 homogeneous items per micro-KC to separate BKT trajectories cleanly, **Learnvia Calculus I `3.4 Product and quotient rules` + `3.5 Chain rule`** (or **Calculus II `1.5 Integration strategies`**) is the ideal Appendix A fallback.

---

### Study 8: Error-Contingent vs. Every-Item Menu Self-Explanation in Fixed Time (`No API 08`)
- **Research Question & Paper Contribution (L@S / EDM 2027):** Direct portal extension of Chen, Koedinger et al. (`arXiv:2604.00142`, 92-participant self-explanation study). Prompting menu-based self-explanation after *every* item builds conceptual understanding but slows problem throughput; prompting the exact same rationale menu **only after an error** inside a fixed 30-minute practice budget tests whether selective self-explanation preserves conceptual transfer while increasing total practice coverage.
- **Why It Runs Like Theoretical CTA on LearnLab:** Uses structured rationale menus (`oli_multiple_choice` — **zero live AI API, zero manual grading**), requiring only a conditional follow-up prompt gate in [NativeCoursePlayer.tsx](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/components/course/NativeCoursePlayer.tsx).
- **Top 3 MSLE/METALS Modules:**
  1. **`05-840` OLI Module 1 — *Properties of Learning Tools & SALT Rubric*:** `19` inline + `22` bank items where learners first judge tool suitability and then select the governing SALT criterion rationale.
  2. **`05-823` OLI Module 6 / `05-840` OLI Module 3 — *Assessment Design & 19 MCQ Item-Writing Flaws*:** Learners judge whether a candidate MCQ is valid or flawed, then select *which psychometric flaw* applies (directly leveraging your `RUBRIC_CANDIDATE_MCQs` / `MCQ-Quality-Coach` item bank).
  3. **`05-738` OLI Module 11 — *Evaluation Research & Experimental Designs*:** `17` inline + `18` bank items evaluating educational studies and selecting the threats-to-validity rationale.
- **Calculus Fallback:** **Not needed**, unless you specifically want a 1-to-1 domain bridge to `arXiv:2604.00142` (**Learnvia Calculus I `3.4 Product rule`**).

---

### Study 9: AI Error Diagnosis — Expert-Written Template vs. Live AI-Written Feedback (`AI 02` — Shortlist Rank #3)
- **Research Question & Paper Contribution (AIED 2027):** Your highest-priority AI study (`Paper shortlist` Rank `#3`). Learners submit a short 1–3 sentence critique or rule; the **same reviewed LLM classifier** labels the error in both arms, then Arm A returns a **vetted expert-written feedback message** for that error label while Arm B has the **same LLM generate bespoke prose** grounded in the lesson reference. Tells course teams whether live generative prose outperforms zero-hallucination expert templates once AI handles diagnosis. *(Can also run first with **zero live API** as **`No API 35`**: human-authored vs. expert-reviewed AI-drafted feedback frozen before launch!)*
- **LearnLab Requirements:** Add a `short_text` tutor card + server-side route calling an institutionally approved CMU LLM processor with all PII (`name`, `email`, `account_id`) stripped per Appendix B, logging latency, cost, and `unknown_label` fallbacks.
- **Top 3 MSLE/METALS Modules:**
  1. **`05-738` OLI Module 2 / M8 Consulting Challenge — *Writing Actionable Design Implications vs. Restatements*:** You already have historical student responses, Ken's grading rubric, and LLM-graded CSV benchmarks (`consulting_challenge_graded.csv`) documenting recurring error categories (e.g., *"missing observe-phase evidence"*, *"goal stated as instructional activity rather than transfer skill"*).
  2. **`05-823` OLI Module 6 / `05-840` OLI Module 3 — *Diagnosing & Revising Flawed Assessment Items*:** Tightly bounded 1–2 sentence stem/distractor repairs mapped to the finite 19-flaw rubric.
  3. **`05-823` OLI Module 8 — *Theoretical CTA (Writing If-Then Production Rules & Subgoals)*:** Extends `theoretical_cta_v1` with open-text production-rule authoring backed by historical `05-823` `OE answers.docx` student error patterns.
- **Calculus Fallback (Keep Ready):** Open-ended MSLE design prose can occasionally combine multiple partial flaws, reducing single-label classification agreement. **If pilot classifier precision is `< 85%` on MSLE prose**, switch to **Learnvia Calculus I `2.4 Evaluating limits algebraically` or `3.4–3.5 Derivative rules`**, where algebraic errors partition cleanly into high-precision discrete categories.

---

### Study 10: Fixed-Clock Socratic Error Correction vs. Early Worked Answer + More Practice (`AI 01` — Shortlist Rank #4)
- **Research Question & Paper Contribution (AIED 2027):** Directly tests Ken's time-budget critique of Asher, Cao & Carvalho's Nov 2026 4-arm Socratic trial (`arXiv:2611.20061`): when total session time is strictly fixed (e.g., `25` min practice + `15` min unaided transfer test), does spending 3–4 guided Socratic turns repairing a single error beat showing a clear worked model solution after the first failed attempt and completing **more analogous problems** in the saved time?
- **LearnLab Requirements:** Fixed practice countdown timer in [NativeCoursePlayer.tsx](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/components/course/NativeCoursePlayer.tsx) + multi-turn guided dialogue card (via approved zero-PII CMU LLM endpoint, or structured 3-turn pre-authored Socratic menu if run without an API).
- **Top 3 MSLE/METALS Modules:**
  1. **`05-823` OLI Module 9 — *Designing a Difficulty Factors Assessment (DFA)*:** Multi-constraint design scenarios (isolating one hypothesized cognitive factor across matched items) where Socratic repair takes several turns while worked-answer + extra-scenario practice exposes wider factor variety.
  2. **`05-823` OLI Module 19 — *In-Vivo Experimentation & Debugging A/B Confounds*:** Rich multi-step experimental-design troubleshooting cases (`20` inline/bank items + project scenarios).
  3. **`05-738` OLI Module 8 — *Assessment Triangle & Analytic Rubric Design*:** Aligning cognition, observation, and interpretation across novel educational consulting cases.
- **Calculus Fallback (Keep Ready for Direct Preprint Continuity):** Because `arXiv:2611.20061` used **optimization constraint-equation word problems**, **Learnvia Calculus I `4.8 Applied optimization` (or `4.1 Related rates`)** is the exact fallback if co-authors want direct item-bank continuity with the 400-adult preprint.

---

## 4. Two Pure Zero-API Swap-Ins (If Deferring All Live-AI Studies `#9` & `#10`)

If you prefer **all 10 studies** to run 100% offline on HCII without provisioning any live LLM endpoint yet, swap `#9` (`AI 02`) and `#10` (`AI 01`) for:

- **Swap-In A — `No API 17` (*Progressively Faded Worked Examples vs. Permanent Step-by-Step Support*, L@S 2027):**
  - *Zero-API Native Fit:* Uses existing `reference_panel` + `activity_carousel` blocks in [registry.ts](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/lib/courses/registry.ts#L36-L65) and directly isolates the fading component from your original Representative CTA IRB submission ([materials-index.txt](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/docs/irb/approved/2026-11-04/materials-index.txt#L27-L30)).
  - *Top 3 MSLE/METALS Modules:* (1) **`05-840` M8 *Scaffolding & Fading***, (2) **`05-823` M9 *Difficulty Factors Assessment***, (3) **`05-823` M10 *Quantitative CTA via Data Mining (Learning Curve Diagnosis)***. *(No Calculus needed.)*
- **Swap-In B — `No API 32` (*Side-by-Side Contrasting Cases vs. Sequential Annotated Examples*, L@S 2027):**
  - *Zero-API Native Fit:* Uses `comparison_grid` already built into [registry.ts](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/lib/courses/registry.ts#L55) vs. sequential `callout`/`slides` blocks!
  - *Top 3 MSLE/METALS Modules:* (1) **`05-660` M1 & M2 *Typography, Hierarchy & Grid Systems*** (`36+` bank items + visual evaluation case studies), (2) **`05-660` M4 *Gestalt Principles*** (`35` bank items), (3) **`05-823` M15 & M17 *Multimedia, Contiguity & Coherence Violation Pairs***. *(No Calculus needed.)*

---

## 5. Recommended Execution Order for 2027 Deadlines

> [!TIP]
> **Fastest Path to 3 Submissions Using Existing Code:**
> 1. **Now – Dec 2026 (L@S 2027, Jan 22/29):** Launch staged **`No API 01` (`theoretical_cta_v1`)** first, and clone its JSON package structure for **Study #4 (`No API 13`: Required Explain→Practice vs. Practice→Explain)** on **`05-823` M18** or **`05-840` M8** (0 lines of code).
> 2. **Dec 2026 – Jan 2027 (EDM 2027, Feb 8/15):** Package **Study #1 (`No API 02`: Immediate vs. End-of-Topic Feedback)** on **`05-738` M2 (*Restatement vs. Implication*, `132` items)** or **`05-840` M9 (*Guided Discovery*, `120` items)** — flipping only `"practiceFeedbackMode": "end_of_question"` vs. `"end_of_topic"` — alongside **Study #3 (`No API 05`: Refined Split KC Loop)** on **`05-823` M20** (`ΔBIC = 96.66`).
> 3. **Parallel AIED Track (Jan 22 / Feb 1) or Summer 2027:** Run offline error-bank validation on **`05-738` M2** (with **Learnvia Calculus I `2.4`/`4.8`** as standby) for **Study #9 (`AI 02`)** or run its zero-API twin **`No API 35`** immediately.
