# Live-AI-API Deployment Shortlist (December 2026 → January 2027 Sprint)

With today at **December 1, 2026**, live API access expiring in **January 2027**, and **AIED 2027** (Jan 22 abstract / Feb 1 paper) + **L@S 2027** (Jan 22 abstract / Jan 29 paper) right at the end of that window, all `26` rows in the `Live AI API` tab of [LearnLab A/B study catalog and 2027 paper priorities](https://docs.google.com/spreadsheets/d/1xrklYQ94fSEByNcPmVDj8uw0tk8ZFrL2nJUgNJriKjI/edit) were filtered for **fast build time, existing MSLE item/rubric assets, auto-scored primary transfer outcomes (no late-January human grading bottleneck), and clean IRB `STUDY2026_00000371` compliance**.

> [!IMPORTANT]
> **What Was Screened Out for December:**
> - **Media-generation studies (`AI 16` error plotting, `AI 17` live video generation):** High rendering failure risk and extra processor review.
> - **Unbounded essay-only outcome studies (`AI 06`, `AI 07`, `AI 13`, `AI 25`):** Require custom stopping-rule calibration plus full manual blind-scoring right before Jan 22 / Feb 1 deadlines.
> - **Unmodified replications (`AI 03`, `AI 04`, `AI 05`, `AI 24`):** Already covered by recent preprints (`arXiv:2604.00142`, `arXiv:2611.20061`, `isls/13144`) unless upgraded with a novel contrast (`AI 01`, `AI 02`, `AI 09`).

---

## 1. Top 5 Shortlisted Live-AI Studies (Ranked for Immediate Deployment)

| Rank | ID & Priority | Live-AI Contrast (Arm A vs. Arm B) | UI Pattern Needed | Primary Outcome (Fast Analysis) | Best Ready-to-Build MSLE/METALS Modules | API Utilization |
| :- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **`AI 02`** *(Shortlist #3 — AIED 2027)* | Same LLM classifies written error → **Arm A:** vetted expert template for that label vs. **Arm B:** live LLM-written feedback grounded in lesson | **1-Turn** (`short_text` → inline feedback) | **Auto-scored** unseen MCQ transfer quiz | 1. **`05-738` M2 / Consulting Challenge** (*Design Implications*, `132` MCQs + graded CSV bank ready)<br>2. **`05-823` M6 / `05-840` M3** (*Flawed MCQ repair*)<br>3. **`05-823` M8** (*Theoretical CTA rules*)<br>*(Fallback: Calc I `2.4` / `3.4`)* | **Both arms** call live API (1 call in A, 2 calls in B) |
| **2** | **`AI 01`** *(Shortlist #4 — AIED 2027)* | Fixed 25-min practice clock → **Arm A:** early worked solution after error + more analogous items vs. **Arm B:** 2–4 turn Socratic error probing | **Multi-Turn** chat card + countdown clock | **Auto-scored** unseen transfer test after timer | 1. **`05-823` M19** (*Debugging A/B Confounds*)<br>2. **`05-823` M9** (*DFA Experimental Design*)<br>3. **`05-738` M8** (*Assessment Alignment*)<br>*(1:1 Preprint Fallback: Calc I `4.8 Optimization`)* | **High** (multi-turn Socratic generation + error checks) |
| **3** | **`AI 09`** *(Fastest 2nd Study — AIED / L@S)* | **Arm A:** concise live AI error feedback (~45 words: cue + rule + next step) vs. **Arm B:** elaborated live AI feedback (~140 words, same 3 elements) | **1-Turn** (**100% identical code to `AI 02`!**) | **Auto-scored** parallel transfer MCQs + effort item | 1. **`05-840` M8** (*Scaffolding & Fading*)<br>2. **`05-823` M16** (*Modality & Redundancy*)<br>3. **`05-660` M7** (*Affordances & Feedforward*) | **Both arms** call live API on every practice item |
| **4** | **`AI 20`** *(Reuses `MCQ-Quality-Coach` — L@S / AIED)* | Draft an MCQ → **Arm A:** self-review with 19-flaw rubric & worked example vs. **Arm B:** live LLM stem/distractor critique before revising | **1-Turn** structured stem/4-option form → critique | Unseen flaw-ID quiz + unaided new MCQ (LLM + 20% human audit in Jan) | 1. **`05-823` M6** (*Online Assessment Design*)<br>2. **`05-840` M3** (*Course Authoring*)<br>3. **`05-738` M8** (*Progress Assessments*) | **High** (long rubric-audit prompts + Jan batch scoring) |
| **5** | **`AI 14`** *(Gautam & Ken Crossover — AIED / L@S)* | Fixed 20-min study window → **Arm A:** active reading of research excerpt vs. **Arm B:** excerpt-grounded conversational AI tutor | **Multi-Turn** grounded tutor chat | **Auto-scored** novel design-case application quiz | 1. **`05-738` M7** (*Deslauriers et al. Active Learning*)<br>2. **`05-823` M20** (*Koedinger et al. 2023 KLI*)<br>3. **`05-840` M10** (*Help-Seeking Calibration*) | **Very High** (15–20 min multi-turn RAG/context chat) |

---

## 2. Two Recommended Deployment Bundles (Pick One to Build First)

```mermaid
flowchart TD
    Engine["Shared Core Build (2-3 Days):<br/>Zero-PII /api/student-course/ai-tutor + Migration 010 + Rate Limiter"]
    Engine --> B1["Option A: Maximum Speed (3 Live-AI Studies on 1 UI)<br/>1. AI 02 on 05-738 M2 (Design Implications)<br/>2. AI 09 on 05-840 M8 (Scaffolding & Fading)<br/>3. Optional AI 20 on 05-823 M6 (19-Flaw MCQ Coach)"]
    Engine --> B2["Option B: Flagship AIED 2027 Pair (Shortlist #3 + #4)<br/>1. AI 02 (1-Turn Classifier + Generation) on 05-738 M2<br/>2. AI 01 (Fixed-Clock Socratic Chat vs Early Worked) on 05-823 M19 or Calc I 4.8"]
```

### Option A: "Build 1 UI, Launch 2–3 Studies Immediately" (`AI 02` + `AI 09` [+ `AI 20`])
- **Why choose this:** `AI 02` and `AI 09` use the **exact same 1-turn `oli_ai_short_answer` component** in [NativeCoursePlayer.tsx](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/components/course/NativeCoursePlayer.tsx) and [engine.ts](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/lib/courses/engine.ts). Once `AI 02` works, spinning up `AI 09` is purely authoring a JSON course file and a prompt template — giving you **two simultaneous randomized live-AI trials** in the first half of December.
- **Recommended Module Pair:**
  - **`AI 02`** → **`05-738` M2 (*Restatement vs. Actionable Implication*)**: Learners read 6 short educational scenarios, write a 1–2 sentence actionable implication, receive AI-selected expert feedback vs. AI-written feedback, then take a 10-item unseen transfer quiz drawn from `05-738` M2's `132`-item bank.
  - **`AI 09`** → **`05-840` M8 (*Scaffolding & Fading*)**: Learners diagnose 6 scaffolding/fading tool scenarios in 1–2 sentences, receive concise vs. elaborated AI feedback, then take a 10-item unseen transfer quiz from `05-840` M8's `50`-item bank + approved post-survey cognitive-load/manageability items (`QUESTION_BANK` in [irb.ts](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/lib/irb.ts#L35)).

### Option B: "Flagship AIED 2027 Shortlist Pair" (`AI 02` + `AI 01`)
- **Why choose this:** Directly executes Ranks `#3` and `#4` from your `Paper shortlist` tab — giving you one crisp engineering/deployment paper (`AI 02`: templates vs. live generation) and one marquee learning-theory paper (`AI 01`: Socratic depth vs. problem-solving breadth under a fixed clock).
- **Recommended Module Pair:**
  - **`AI 02`** → **`05-738` M2 (*Restatement vs. Actionable Implication*)** (or **`05-823` M6 *MCQ Flaws***).
  - **`AI 01` (Locked-In & Built: `dfa_ai01_v1`)** → **`05-823` M9 (*Quantitative CTA: Difficulty Factors Assessment*)** (selected over M19 to eliminate Pre/Post ceiling compression under the `20:00` 2-KC isomorphic scope rule).

---

## 3. High-Leverage Way to Spend Leftover API Credits Before Expiry

> [!TIP]
> **Pre-Generate Frozen Banks for Post-January Studies (`No API 25` & `No API 35`):**
> In early January (before your API key expires), run an offline batch script to generate and expert-screen:
> 1. Parallel AI-authored formative question banks for **`No API 25`** (*Expert-authored vs. expert-screened AI-authored practice items* on `05-823` M18 or `05-840` M1).
> 2. Distractor-specific AI-drafted explanations for **`No API 35`** (*Human-authored vs. reviewed AI-authored feedback* on `05-660` M7).
> Because those outputs are frozen in JSON *before* learner enrollment, you can run `No API 25` and `No API 35` in **February–Spring 2027 after the API expires** at \$0 runtime cost!

---

## 4. 4-Step Pre-Flight Checklist on LearnLab (`hcii-simon-02`)

1. **Verify Outbound API Reachability from HCII:** `hcii-simon-02.andrew.cmu.edu` restricts some outbound traffic ([HCII_MYSQL_DEPLOYMENT.md](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/docs/HCII_MYSQL_DEPLOYMENT.md#L17)). Run a quick `curl` check from `hcii-simon-02` over VPN to confirm the target LLM API host is reachable from the standalone Node service.
2. **Confirm Institutional Processor Coverage & Zero-PII Prompting:** Per IRB `STUDY2026_00000371` Appendix B ([protocol.txt](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/docs/irb/approved/2026-11-04/protocol.txt#L59)), confirm the API provider is covered under CMU/project terms and strip all `name`, `email`, and `student_auth_id` fields server-side before every API request.
3. **Protect Your Quota with Per-Enrollment Budgets:** Enforce server-side caps in [rate-limit.ts](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/lib/rate-limit.ts) (e.g., max `1,200` input chars per turn, max `1` submission per item in `AI 02`/`AI 09` or `4` turns per item in `AI 01`, plus deterministic fallback text on timeout/5xx).
4. **Append-Only Telemetry (`010_ai_tutor_interactions.sql`):** Log `participant_id`, `activity_id`, `condition_arm`, `classifier_label`, `prompt_version`, `latency_ms`, `input_tokens`, `output_tokens`, and `fallback_used` alongside DataShop v4 `<tutor_advice>` export in [datashop-xml.ts](file:///home/antigravity/gautamyadavs/learnlab-researchexperimentation-cta/lib/courses/datashop-xml.ts).
