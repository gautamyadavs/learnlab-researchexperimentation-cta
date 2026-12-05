# Study 4 Design Specification — Typography, Hierarchy, and Grid Systems (`typo_grid_v1`)

- **IRB Protocol:** `STUDY2026_00000371` (v1.3 — `05-660 Interaction Design Fundamentals`)
- **Course Package:** `typo_grid_v1@1.0.0` (`lib/courses/typo-grid-v1.json`)
- **DataShop Dataset:** `ixdf_typo_grid_study4_v1`
- **Target Enrollment:** `1,000` participants (`500` per arm, `1:1` randomized assignment)
- **Active Time & Access:** `60 minutes` (`1 session`, self-paced), `1 month` material access window

## 1. Research Question & Hypothesis

Does practicing typography, visual hierarchy, and grid-system concepts through **3-choice visual UI design application assessments (`visual_application`)** produce stronger transfer to an open-ended, real-world **Mobile App Readability Evaluation** post-test than practicing the exact same 49 decision scenarios through **3-choice verbal-description assessments (`verbal_description`)**?

- **Directional Hypothesis ($H_1$):** Learners randomized to **Arm B (`visual_application`)** will achieve higher manually graded post-test scores (`0–16.0` points across 8 criteria × 2 mobile apps) and steeper within-LO learning curves across Opportunities `1..7` on perceptual/spatial KCs than learners randomized to **Arm A (`verbal_description`)**, because perceptual discrimination on authentic mobile interface geometry trains the exact visual recognition operators required during real-world interface critique.
- **No-Pretest Learning-Curve Identification:** Because no baseline pre-test is administered, **every learner in both arms is required to complete all 7 practice assessments on every LO page (`7 LOs × 7 opportunities = 49 items`)** in strict sequential order (`LO 1 -> LO 2 -> ... -> LO 7 -> Post-Test`). Within-KC Opportunity `1` provides an unconfounded baseline prior-knowledge covariate ($\theta_0$), while Opportunities `1 -> 7` estimate AFM/BKT learning slope ($\gamma_k$) per condition before learners enter the identical Post-Test.
- **Zero-Breadth-Confound Compliance:** Both arms are untimed/self-paced and require 100% completion of the exact same 7 LOs (`49` items/arm) prior to unlocking the Post-Test, guaranteeing zero KC breadth confound between conditions.

## 2. Learning Objectives & Knowledge Components (7 LOs -> 8 Worksheet Rows)

Extracted from CMU `05-660 Interaction Design Fundamentals` (*Designing Information: Typography, Hierarchy, and Grid Systems*):

| LO Page | KC ID | Learning Objective | Mapped Post-Test Worksheet Row(s) | Practice Opportunities |
| :--- | :--- | :--- | :--- | :--- |
| **LO 1** | `KC_TYPO_SYSTEMS` | **Typographic Systems: Typefaces, Sizes & Consistent Style Roles** — Limit to 1–2 contrasting typefaces; maintain consistent sizes, weights, capitalization, and italic/bold roles across headers, body, and metadata; reserve underlines strictly for links. | Row 1 (*Typographic System*) & Row 8 (*Readability*) | 7 required 3-option MCQs (`TG-L1-V01..07` vs `TG-L1-G01..07`) |
| **LO 2** | `KC_TYPO_WIDTH_ALIGN` | **Horizontal Alignment & Comfortable Line Length** — Use flush-left alignment for multi-line prose, reserve centered alignment for short titles/badges, maintain ~35–70 character measure, and avoid unhyphenated justified rivers on narrow viewports. | Row 2 (*Horizontal Alignment & Line Length*) & Row 8 | 7 required 3-option MCQs (`TG-L2-V01..07` vs `TG-L2-G01..07`) |
| **LO 3** | `KC_TYPO_LEADING` | **Vertical Line Spacing (Leading), Tracking & Kerning** — Apply ~120%–145% body leading so lines neither collide nor drift apart, tighten multi-line display leading (~105%–115%), add slight positive tracking to ALL-CAPS labels, and preserve proportional kerning. | Row 3 (*Vertical Line Spacing*) & Row 8 | 7 required 3-option MCQs (`TG-L3-V01..07` vs `TG-L3-G01..07`) |
| **LO 4** | `KC_TYPO_HIERARCHY` | **Grouping, Proximity & Visual Hierarchy** — Chunk related items with tighter intra-group spacing than inter-group whitespace, and coordinate size, weight, color contrast, and alignment to create an unambiguous focal scan path. | Row 4 (*Grouping & Proximity*), Row 5 (*Visual Hierarchy*) & Row 8 | 7 required 3-option MCQs (`TG-L4-V01..07` vs `TG-L4-G01..07`) |
| **LO 5** | `KC_GRID_TYPES` | **Grid Types & Structural Elements** — Distinguish manuscript, column, modular, and hierarchical/baseline grids along with margins, columns, gutters, flowlines, and spatial zones. | Row 6 (*Underlying Grid Structure*) & Row 8 | 7 required 3-option MCQs (`TG-L5-V01..07` vs `TG-L5-G01..07`) |
| **LO 6** | `KC_GRID_RESPONSIVE` | **Responsive Mobile Grids & Logical Content Flow** — Organize mobile screens using multi-column spans (e.g., 4-column mobile grid) that reflow cleanly down the viewport without horizontal clipping or broken reading order. | Row 6 (*Underlying Grid Structure*) & Row 8 | 7 required 3-option MCQs (`TG-L6-V01..07` vs `TG-L6-G01..07`) |
| **LO 7** | `KC_GRID_ALIGNMENT` | **Alignment within the Grid: Columns & Flowlines** — Align text blocks, icons, thumbnails, and metadata to shared vertical column edges and horizontal flowlines across related UI elements. | Row 7 (*Alignment within the Grid*) & Row 8 | 7 required 3-option MCQs (`TG-L7-V01..07` vs `TG-L7-G01..07`) |

## 3. Experimental Conditions (`1:1` Randomized)

1. **Arm A (`verbal_description`):**
   - Route: `welcome -> v_lo1_typographic_systems -> v_lo2_width_alignment -> v_lo3_leading_spacing -> v_lo4_grouping_hierarchy -> v_lo5_grid_types_elements -> v_lo6_responsive_grids -> v_lo7_grid_alignment -> post_quiz` (`reference_summary` available once LOs complete).
   - Each MCQ presents a scenario stem and 3 length-balanced verbal descriptions (`a`, `b`, `c`) of typographic or grid-system decisions with immediate explanatory feedback.
2. **Arm B (`visual_application`):**
   - Route: `welcome -> g_lo1_typographic_systems -> g_lo2_width_alignment -> g_lo3_leading_spacing -> g_lo4_grouping_hierarchy -> g_lo5_grid_types_elements -> g_lo6_responsive_grids -> g_lo7_grid_alignment -> post_quiz`.
   - Exact same instructional lesson blocks, stems, correct-choice letters (`a=16, b=17, c=16`, zero adjacent duplicate keys), and diagnostic feedback as Arm A, but each choice presents a precision `360x270` vector mobile UI design (`public/courses/typo-grid-v1/visuals/lo{1..7}/q{1..7}_{a,b,c}.svg`, `147` SVGs total) with click-to-enlarge inspection.

## 4. Manually Graded Post-Test, Email Notification & Certificate (`>= 80%`)

- **Mobile App Readability Evaluation (`Worksheet_v1`):**
  - **2 Required Cloud Screenshot Share Links (`0 points`, blocks submission until valid & distinct `https://` URLs entered):** `__app1_screenshot_url` and `__app2_screenshot_url` (e.g., Google Drive `"Anyone with the link can view"`), avoiding binary image storage on the HCII server.
  - **16 Open-Ended Worksheet Cells (`1.0 point` each = `16.0 points` max):** `TG-WS-D1-C1..C8` (Mobile App #1) and `TG-WS-D2-C1..C8` (Mobile App #2).
  - **CMU Generative AI Policy & MLA Citation Disclosure:** Full policy text + required radio declaration (`__genai_used` + `__genai_mla_citation`).
- **Blind Manual Grading & Held Post-Survey:**
  - Submissions enter `course_quiz_attempts.status = 'pending_review'`, holding `course_complete` and `post_survey`.
  - Researchers grade submissions in the **Manual Post-Test Grading Queue** (`Blind Condition Mode: ON` by default, hiding condition arm and learner email), recording append-only rows in `course_manual_grade_reviews` and `16` `manual_rubric` rows in `course_item_interactions` (exported in CMU DataShop v4 XML).
  - Saving a grade queues an encrypted notification in `auth_mail_outbox` (`learnlab-auth-mail.timer`):
    - **`< 80%` (`< 12.8 / 16.0`):** Invites the learner to review criterion-by-criterion feedback and retake/revise their worksheet to qualify for the certificate (or proceed to the Post-Survey without retaking).
    - **`>= 80%` (`>= 12.8 / 16.0`):** Notifies the learner that they met the certificate threshold and invites them to complete the Post-Course Survey to claim their verifiable `LL-CERT-YYYY-...` Course Completion Certificate.
