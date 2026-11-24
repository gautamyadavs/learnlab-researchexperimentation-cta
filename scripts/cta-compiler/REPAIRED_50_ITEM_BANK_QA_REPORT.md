# 50-Item Post-Module Quiz Bank — Repair & MCQ Quality Coach QA Report

**Date:** 22 November 2026  
**Scope:** All 50 banked post-quiz candidates (`881276`, `881325`–`881377`) across 10 target pools (`5 variants × 10 targets = 50`).

## Summary of Audit Findings & Completed Repairs

- **Pool tags completed (10/10 missing tags applied):** Added target tags `881388` (`CTA-Q08`), `881389` (`CTA-Q09`), `881422` (`CTA-Q10`), `881423` (`CTA-Q11`), and `881424` (`CTA-Q12`) to resources `881368`–`881377`. All 10 pools now have exactly **5 eligible items**.
- **Additional hidden feedback defects caught & repaired (20 items total):** Beyond the 10 untagged items (`881368`–`881377`), forensic inspection of the saved OLI JSON uncovered **10 already-tagged items** with broken or duplicate distractor feedback:
  - `881276` (`CTA-Q01A`): Empty string (`""`) on targeted distractor `1424754697` and generic placeholder on catch-all `{.*}`.
  - `881360` (`CTA-Q02D`), `881361` (`CTA-Q02E`), `881362` (`CTA-Q03D`), `881363` (`CTA-Q03E`): Pool-tagged in OLI, but missing targeted distractor rules so both distractors fell through to a single catch-all.
  - `881327` (`CTA-Q02A`), `881328` (`CTA-Q02B`), `881329` (`CTA-Q02C`), `881330` (`CTA-Q03A`), `881332` (`CTA-Q03C`): Had targeted rules, but both incorrect options displayed identical copy-pasted text rather than addressing each distractor's specific misconception.
- **Deterministic `validate.py` pre-check:** **0 Flagged** across all 50 items (1 benign heuristic minor-risk note on `881326` `CTA-Q01C` where parallel passive noun phrases begin with words ending in `-ing` vs `-tion`).
- **Feedback QA check:** **50/50 pass** — every incorrect option has a unique, misconception-specific explanation starting with `Not quite.`, quoting the exact correct option text, strictly ≤ 55 words, plus a complete-attempt `explanation` covering all three options.
- **Collision check:** Zero stem or scenario overlap with the 7 Common Formative Checks (`F01`–`F07`) or the 23 teaching activities (`T01`–`T12d`).

## Per-Item Verification Ledger

| Resource ID | Item Title | Pool Tag ID | Primary KC Objective | Correct FB Words | D1 FB Words | D2 FB Words | Deterministic Flagged | Status |
|---|---|---|---|---:|---:|---:|---:|---|
| `881276` | CTA-Q01A - Task endpoints | `881277` | `880450` | 27 | 40 | 43 | 0 | Repaired & Ready |
| `881325` | CTA-Q01B - Task endpoints | `881277` | `880450` | 28 | 29 | 27 | 0 | Verified Ready |
| `881326` | CTA-Q01C - Task endpoints | `881277` | `880450` | 29 | 26 | 28 | 0 | Verified Ready |
| `881358` | CTA-Q01D - Task endpoints | `881277` | `880450` | 28 | 31 | 29 | 0 | Verified Ready |
| `881359` | CTA-Q01E - Task endpoints | `881277` | `880450` | 28 | 29 | 31 | 0 | Verified Ready |
| `881327` | CTA-Q02A - Entering knowledge | `881354` | `880451` | 28 | 40 | 39 | 0 | Repaired & Ready |
| `881328` | CTA-Q02B - Entering knowledge | `881354` | `880451` | 24 | 40 | 39 | 0 | Repaired & Ready |
| `881329` | CTA-Q02C - Entering knowledge | `881354` | `880451` | 23 | 36 | 38 | 0 | Repaired & Ready |
| `881360` | CTA-Q02D - Entering knowledge | `881354` | `880451` | 24 | 39 | 37 | 0 | Repaired & Ready |
| `881361` | CTA-Q02E - Entering knowledge | `881354` | `880451` | 26 | 39 | 35 | 0 | Repaired & Ready |
| `881330` | CTA-Q03A - Rule boundary | `881355` | `880452` | 26 | 39 | 42 | 0 | Repaired & Ready |
| `881331` | CTA-Q03B - Rule boundary | `881355` | `880452` | 27 | 40 | 34 | 0 | Verified Ready |
| `881332` | CTA-Q03C - Rule boundary | `881355` | `880452` | 28 | 39 | 37 | 0 | Repaired & Ready |
| `881362` | CTA-Q03D - Rule boundary | `881355` | `880452` | 28 | 43 | 42 | 0 | Repaired & Ready |
| `881363` | CTA-Q03E - Rule boundary | `881355` | `880452` | 28 | 39 | 37 | 0 | Repaired & Ready |
| `881333` | CTA-Q04A - Conditional prediction | `881356` | `880454` | 27 | 36 | 37 | 0 | Verified Ready |
| `881334` | CTA-Q04B - Conditional prediction | `881356` | `880454` | 28 | 37 | 36 | 0 | Verified Ready |
| `881335` | CTA-Q04C - Conditional prediction | `881356` | `880454` | 29 | 36 | 35 | 0 | Verified Ready |
| `881364` | CTA-Q04D - Conditional prediction | `881356` | `880454` | 29 | 35 | 36 | 0 | Verified Ready |
| `881365` | CTA-Q04E - Conditional prediction | `881356` | `880454` | 28 | 36 | 37 | 0 | Verified Ready |
| `881336` | CTA-Q05A - Record mapping | `881357` | `880453` | 26 | 29 | 29 | 0 | Verified Ready |
| `881337` | CTA-Q05B - Record mapping | `881357` | `880453` | 24 | 29 | 29 | 0 | Verified Ready |
| `881338` | CTA-Q05C - Record mapping | `881357` | `880453` | 26 | 34 | 32 | 0 | Verified Ready |
| `881366` | CTA-Q05D - Record mapping | `881357` | `880453` | 28 | 30 | 32 | 0 | Verified Ready |
| `881367` | CTA-Q05E - Record mapping | `881357` | `880453` | 30 | 31 | 33 | 0 | Verified Ready |
| `881339` | CTA-Q08A - Targeted instruction | `881388` | `880455` | 27 | 33 | 29 | 0 | Verified Ready |
| `881340` | CTA-Q08B - Targeted instruction | `881388` | `880455` | 24 | 32 | 28 | 0 | Verified Ready |
| `881341` | CTA-Q08C - Targeted instruction | `881388` | `880455` | 28 | 33 | 29 | 0 | Verified Ready |
| `881368` | CTA-Q08D - Targeted instruction | `881388` | `880455` | 26 | 34 | 35 | 0 | Repaired & Ready |
| `881369` | CTA-Q08E - Targeted instruction | `881388` | `880455` | 27 | 35 | 35 | 0 | Repaired & Ready |
| `881342` | CTA-Q09A - Evidence-based revision | `881389` | `880454` | 30 | 33 | 35 | 0 | Verified Ready |
| `881343` | CTA-Q09B - Evidence-based revision | `881389` | `880454` | 30 | 33 | 35 | 0 | Verified Ready |
| `881344` | CTA-Q09C - Evidence-based revision | `881389` | `880454` | 30 | 32 | 34 | 0 | Verified Ready |
| `881370` | CTA-Q09D - Evidence-based revision | `881389` | `880454` | 31 | 41 | 38 | 0 | Repaired & Ready |
| `881371` | CTA-Q09E - Evidence-based revision | `881389` | `880454` | 29 | 41 | 39 | 0 | Repaired & Ready |
| `881345` | CTA-Q10A - Distinguishing evidence | `881422` | `880453` | 26 | 29 | 28 | 0 | Verified Ready |
| `881346` | CTA-Q10B - Distinguishing evidence | `881422` | `880453` | 25 | 28 | 29 | 0 | Verified Ready |
| `881347` | CTA-Q10C - Distinguishing evidence | `881422` | `880453` | 30 | 28 | 29 | 0 | Verified Ready |
| `881372` | CTA-Q10D - Distinguishing evidence | `881422` | `880453` | 30 | 37 | 37 | 0 | Repaired & Ready |
| `881373` | CTA-Q10E - Distinguishing evidence | `881422` | `880453` | 30 | 39 | 34 | 0 | Repaired & Ready |
| `881348` | CTA-Q11A - Limits of silence | `881423` | `880453` | 30 | 33 | 35 | 0 | Verified Ready |
| `881349` | CTA-Q11B - Limits of silence | `881423` | `880453` | 25 | 33 | 35 | 0 | Verified Ready |
| `881350` | CTA-Q11C - Limits of silence | `881423` | `880453` | 31 | 32 | 34 | 0 | Verified Ready |
| `881374` | CTA-Q11D - Limits of silence | `881423` | `880453` | 28 | 39 | 39 | 0 | Repaired & Ready |
| `881375` | CTA-Q11E - Limits of silence | `881423` | `880453` | 32 | 40 | 42 | 0 | Repaired & Ready |
| `881351` | CTA-Q12A - Missing transition | `881424` | `880451` | 24 | 34 | 34 | 0 | Verified Ready |
| `881352` | CTA-Q12B - Missing transition | `881424` | `880451` | 26 | 34 | 34 | 0 | Verified Ready |
| `881353` | CTA-Q12C - Missing transition | `881424` | `880451` | 25 | 35 | 35 | 0 | Verified Ready |
| `881376` | CTA-Q12D - Missing transition | `881424` | `880451` | 29 | 37 | 39 | 0 | Repaired & Ready |
| `881377` | CTA-Q12E - Missing transition | `881424` | `880451` | 28 | 38 | 36 | 0 | Repaired & Ready |
