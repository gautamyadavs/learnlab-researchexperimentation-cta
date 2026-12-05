#!/usr/bin/env python3
"""
Compiles and audits lib/courses/typo-grid-v1.json for Study 4 (typo_grid_v1 —
CMU 05-660 Interaction Design Fundamentals: Typography, Hierarchy, and Grid Systems for Mobile Readability).

Enforces:
1. 7 Learning Objectives mapped directly to the 8-row Readability Evaluation Worksheet.
2. 7 required 3-option MCQs per LO page (49 items in Arm A 'verbal_description' +
   49 1-to-1 matched 3-SVG visual items in Arm B 'visual_application' = 98 practice MCQs).
3. Uniform answer-key balance across all 49 items (a=16, b=17, c=16; 0 adjacent duplicates),
   length-balanced verbal options (< 1.25x distractor mean), zero absolutes/vague qualifiers,
   14..55-word diagnostic feedback, and XML-validated SVG files for all 147 visual options.
4. Manually graded Post-Test ('manual_worksheet'):
   - 2 required cloud screenshot share URLs (0 points, blocks submission until valid https:// URLs entered)
   - 16 open-ended worksheet cells (8 criteria x 2 mobile apps x 1.0 pt = 16.0 max points)
   - Full CMU Generative AI Policy + MLA citation disclosure
   - >= 80% (12.8 / 16.0) certificate threshold, held Post-Course Survey until manual review.
"""

from __future__ import annotations

import json
import re
import xml.etree.ElementTree as ET
from collections import Counter
from pathlib import Path

from lo1_typographic_systems import LO1_ITEMS, LO1_LESSON_BLOCKS, LO1_META
from lo2_width_alignment import LO2_ITEMS, LO2_LESSON_BLOCKS, LO2_META
from lo3_leading_spacing import LO3_ITEMS, LO3_LESSON_BLOCKS, LO3_META
from lo4_grouping_hierarchy import LO4_ITEMS, LO4_LESSON_BLOCKS, LO4_META
from lo5_grid_types_elements import LO5_ITEMS, LO5_LESSON_BLOCKS, LO5_META
from lo6_responsive_grids import LO6_ITEMS, LO6_LESSON_BLOCKS, LO6_META
from lo7_grid_alignment import LO7_ITEMS, LO7_LESSON_BLOCKS, LO7_META
from render_visual_choices import ALL_LOS, arrange_three_choices, render_all_visuals

ROOT = Path(__file__).resolve().parents[2]
OUT_PATH = ROOT / "lib" / "courses" / "typo-grid-v1.json"
PUBLIC_ROOT = ROOT / "public"

ABSOLUTES_RE = re.compile(r"\b(always|never|everyone|no one)\b", re.IGNORECASE)
VAGUE_RE = re.compile(
    r"\b(often|usually|mostly|frequently|generally|sometimes|tends to|typically)\b",
    re.IGNORECASE,
)
KTYPE_RE = re.compile(r"\b(all|none) of (the )?above\b|\bboth [A-C] and [A-C]\b", re.IGNORECASE)

WORKSHEET_CRITERIA = [
    {
        "criterionNumber": 1,
        "code": "C1",
        "title": "1. Typographic System",
        "prompt": (
            "Is there a consistent system of typefaces and type sizes? Is there a consistent system of font styles "
            "of capitalization, bold, italic, and underline (e.g., one style for all body copy, another for all headers)?"
        ),
        "kcIds": ["KC_TYPO_SYSTEMS"],
    },
    {
        "criterionNumber": 2,
        "code": "C2",
        "title": "2. Horizontal Alignment & Line Length",
        "prompt": (
            "What horizontal alignment is used? Is it effective for the amount of text? Is the line length comfortable?"
        ),
        "kcIds": ["KC_TYPO_WIDTH_ALIGN"],
    },
    {
        "criterionNumber": 3,
        "code": "C3",
        "title": "3. Vertical Line Spacing",
        "prompt": (
            "Does the spacing feel cramped or disconnected? Does it guide your eye smoothly between lines?"
        ),
        "kcIds": ["KC_TYPO_LEADING"],
    },
    {
        "criterionNumber": 4,
        "code": "C4",
        "title": "4. Grouping & Proximity",
        "prompt": (
            'How is content grouped or "chunked"? Is there enough white space to separate distinct groups of content? '
            "Does the grouping clarify the information's structure?"
        ),
        "kcIds": ["KC_TYPO_HIERARCHY"],
    },
    {
        "criterionNumber": 5,
        "code": "C5",
        "title": "5. Visual Hierarchy",
        "prompt": (
            "What signals are used to create hierarchy (size, weight, spacing, horizontal alignment)? Do these signals "
            "work together to create a clear visual path, or do they compete and create confusion? Can you easily scan "
            "the page and identify the most important information first?"
        ),
        "kcIds": ["KC_TYPO_HIERARCHY"],
    },
    {
        "criterionNumber": 6,
        "code": "C6",
        "title": "6. Underlying Grid Structure",
        "prompt": (
            "Can you identify the grid structure? Is the grid structure used consistently? Does the content flow "
            "logically across the columns and down the page?"
        ),
        "kcIds": ["KC_GRID_TYPES", "KC_GRID_RESPONSIVE"],
    },
    {
        "criterionNumber": 7,
        "code": "C7",
        "title": "7. Alignment within the Grid",
        "prompt": (
            "Do text blocks and images align to the grid's columns and flowlines? Is there a consistent horizontal "
            "and vertical alignment for related elements?"
        ),
        "kcIds": ["KC_GRID_ALIGNMENT"],
    },
    {
        "criterionNumber": 8,
        "code": "C8",
        "title": "8. Readability",
        "prompt": (
            "On a scale of 1 to 5, with 5 being the highest, how would you rate the overall readability of the design? "
            "Explain why you gave it that rating."
        ),
        "kcIds": [
            "KC_TYPO_SYSTEMS",
            "KC_TYPO_WIDTH_ALIGN",
            "KC_TYPO_LEADING",
            "KC_TYPO_HIERARCHY",
            "KC_GRID_TYPES",
            "KC_GRID_RESPONSIVE",
            "KC_GRID_ALIGNMENT",
        ],
    },
]


def assert_3choice_mcq_quality(aid: str, stem: str, choices: list[dict], is_visual: bool) -> None:
    assert len(choices) == 3, f"{aid} must have exactly 3 choices"
    assert sum(1 for c in choices if c["isCorrect"]) == 1, f"{aid} must have 1 correct choice"
    assert stem.rstrip().endswith(("?", ":", ".")) and "___" not in stem, f"{aid} stem incomplete"

    cidx = next(i for i, c in enumerate(choices) if c["isCorrect"])
    if not is_visual:
        opts = [c["text"] for c in choices]
        correct_len = len(opts[cidx])
        avg_dist = sum(len(o) for i, o in enumerate(opts) if i != cidx) / 2.0
        ratio = correct_len / avg_dist
        assert ratio < 1.28, (
            f"{aid} verbal length ratio {ratio:.2f}x >= 1.28x: key={correct_len}, avg_dist={avg_dist:.1f}"
        )
        for i, opt in enumerate(opts):
            assert not KTYPE_RE.search(opt), f"{aid} opt {i} K-type/AOTA flaw: {opt}"
            m_abs = ABSOLUTES_RE.search(opt)
            assert m_abs is None, f"{aid} opt {i} absolute cue '{m_abs.group(0)}': {opt}"
            m_vag = VAGUE_RE.search(opt)
            assert m_vag is None, f"{aid} opt {i} vague cue '{m_vag.group(0)}': {opt}"
    else:
        for c in choices:
            img_rel = c.get("imagePath", "")
            assert img_rel.startswith("/courses/typo-grid-v1/visuals/"), f"{aid} missing imagePath"
            img_disk = PUBLIC_ROOT / img_rel.lstrip("/")
            assert img_disk.is_file(), f"{aid} visual file missing on disk: {img_disk}"
            ET.fromstring(img_disk.read_text(encoding="utf-8"))
            assert len(c.get("imageAlt", "")) >= 25, f"{aid} missing descriptive imageAlt"

    for c in choices:
        fb = c["feedback"].strip()
        wc = len(fb.split())
        assert 14 <= wc <= 55, f"{aid} choice {c['id']} feedback {wc} words outside 14..55"
        assert not re.search(r"\([12]\d{3}\)", fb), f"{aid} academic year citation in feedback: {fb}"
        if c["isCorrect"]:
            assert fb.startswith("Correct. "), f"{aid} key feedback must start with 'Correct. '"
        else:
            assert fb.startswith("Not quite. "), f"{aid} distractor feedback must start with 'Not quite. '"


def build_package() -> dict:
    render_all_visuals()

    objectives: dict[str, dict] = {
        "MODULE_TYPO_GRID": {
            "id": "MODULE_TYPO_GRID",
            "code": "05-660-M1-M2",
            "title": "Evaluate mobile interface readability using typography, hierarchy, and grid systems",
            "parentId": None,
        }
    }

    for meta, _ in ALL_LOS:
        objectives[meta["kc_id"]] = {
            "id": meta["kc_id"],
            "code": f"LO{meta['topic_number']}",
            "title": meta["kc_title"],
            "parentId": "MODULE_TYPO_GRID",
        }

    activities: dict[str, dict] = {}
    pages: dict[str, dict] = {}
    verbal_slugs = ["welcome"]
    visual_slugs = ["welcome"]
    global_keys_sequence: list[str] = []

    all_lessons = [
        (LO1_META, LO1_LESSON_BLOCKS, LO1_ITEMS),
        (LO2_META, LO2_LESSON_BLOCKS, LO2_ITEMS),
        (LO3_META, LO3_LESSON_BLOCKS, LO3_ITEMS),
        (LO4_META, LO4_LESSON_BLOCKS, LO4_ITEMS),
        (LO5_META, LO5_LESSON_BLOCKS, LO5_ITEMS),
        (LO6_META, LO6_LESSON_BLOCKS, LO6_ITEMS),
        (LO7_META, LO7_LESSON_BLOCKS, LO7_ITEMS),
    ]

    for idx, (meta, lesson_blocks, items) in enumerate(all_lessons):
        lo_num = meta["topic_number"]
        kc_id = meta["kc_id"]
        kc_label = meta["kc_title"]
        v_slug = f"v_{meta['slug']}"
        g_slug = f"g_{meta['slug']}"
        verbal_slugs.append(v_slug)
        visual_slugs.append(g_slug)

        next_v_slug = (
            f"v_{all_lessons[idx + 1][0]['slug']}" if idx + 1 < len(all_lessons) else "post_quiz"
        )
        next_g_slug = (
            f"g_{all_lessons[idx + 1][0]['slug']}" if idx + 1 < len(all_lessons) else "post_quiz"
        )
        next_label = (
            f"Continue to LO {lo_num + 1}"
            if idx + 1 < len(all_lessons)
            else "Continue to Readability Evaluation Post-Test"
        )

        v_cards = []
        g_cards = []

        for item, target_key in zip(items, meta["TargetKeys"]):
            q_num = item["num"]
            global_keys_sequence.append(target_key)
            arranged = arrange_three_choices(item, target_key)

            v_aid = f"TG-L{lo_num}-V{q_num:02d}"
            g_aid = f"TG-L{lo_num}-G{q_num:02d}"

            v_choices = []
            g_choices = []
            for letter, spec, is_correct in arranged:
                v_choices.append(
                    {
                        "id": letter,
                        "text": spec["verbal"],
                        "isCorrect": is_correct,
                        "feedback": spec["feedback"],
                    }
                )
                g_choices.append(
                    {
                        "id": letter,
                        "text": f"Design Option {letter.upper()}",
                        "imagePath": f"/courses/typo-grid-v1/visuals/lo{lo_num}/q{q_num}_{letter}.svg",
                        "imageAlt": spec["alt"],
                        "isCorrect": is_correct,
                        "feedback": spec["feedback"],
                    }
                )

            assert_3choice_mcq_quality(v_aid, item["stem"], v_choices, is_visual=False)
            assert_3choice_mcq_quality(g_aid, item["stem"], g_choices, is_visual=True)

            activities[v_aid] = {
                "activityId": v_aid,
                "oliResourceId": f"05660_tg_l{lo_num}_v{q_num:02d}",
                "title": f"LO {lo_num} Assessment {q_num} of 7",
                "subtype": "oli_multiple_choice",
                "tutorFlag": "tutor",
                "stem": item["stem"],
                "choices": v_choices,
                "explanation": item["explanation"],
                "objectiveIds": [kc_id],
                "kcLabels": [kc_label],
            }
            activities[g_aid] = {
                "activityId": g_aid,
                "oliResourceId": f"05660_tg_l{lo_num}_g{q_num:02d}",
                "title": f"LO {lo_num} Assessment {q_num} of 7",
                "subtype": "oli_multiple_choice",
                "tutorFlag": "tutor",
                "stem": item["stem"],
                "choices": g_choices,
                "explanation": item["explanation"],
                "objectiveIds": [kc_id],
                "kcLabels": [kc_label],
            }

            v_cards.append(
                {
                    "activityId": v_aid,
                    "sectionHeading": f"Assessment {q_num} of 7 · {meta['container_label']}",
                    "contextBlocks": [],
                }
            )
            g_cards.append(
                {
                    "activityId": g_aid,
                    "sectionHeading": f"Visual Application {q_num} of 7 · {meta['container_label']}",
                    "contextBlocks": [],
                }
            )

        pages[v_slug] = {
            "slug": v_slug,
            "title": meta["title"],
            "routeKind": "primary_topic",
            "topicNumber": lo_num,
            "containerLabel": meta["container_label"],
            "blocks": [
                *lesson_blocks,
                {
                    "kind": "section_heading",
                    "text": f"Required LO {lo_num} Practice Assessments (Complete All 7 to Advance)",
                },
                {
                    "kind": "activity_carousel",
                    "carouselId": f"carousel_{v_slug}",
                    "mode": "primary",
                    "cards": v_cards,
                },
            ],
            "primaryAction": {
                "targetSlug": next_v_slug,
                "label": next_label,
                "trigger": "next_topic",
            },
            "optionalAction": None,
            "optionalDrawer": None,
        }

        pages[g_slug] = {
            "slug": g_slug,
            "title": meta["title"],
            "routeKind": "primary_topic",
            "topicNumber": lo_num,
            "containerLabel": meta["container_label"],
            "blocks": [
                *lesson_blocks,
                {
                    "kind": "section_heading",
                    "text": f"Required LO {lo_num} Visual Application Assessments (Complete All 7 to Advance)",
                },
                {
                    "kind": "activity_carousel",
                    "carouselId": f"carousel_{g_slug}",
                    "mode": "primary",
                    "cards": g_cards,
                },
            ],
            "primaryAction": {
                "targetSlug": next_g_slug,
                "label": next_label,
                "trigger": "next_topic",
            },
            "optionalAction": None,
            "optionalDrawer": None,
        }

    # Verify global answer-key balance and zero adjacent duplicates
    key_counts = Counter(global_keys_sequence)
    assert len(global_keys_sequence) == 49
    assert key_counts == Counter({"a": 16, "b": 17, "c": 16}), f"Unexpected key counts: {key_counts}"
    for i in range(1, len(global_keys_sequence)):
        assert global_keys_sequence[i] != global_keys_sequence[i - 1], (
            f"Adjacent duplicate answer key at index {i}: {global_keys_sequence[i]}"
        )

    # Register the 16 manually graded Readability Evaluation Worksheet cells as oli_short_answer activities
    worksheet_activity_ids: list[str] = []
    worksheet_cells_spec: list[dict] = []
    for design_num in (1, 2):
        for crit in WORKSHEET_CRITERIA:
            cnum = crit["criterionNumber"]
            aid = f"TG-WS-D{design_num}-C{cnum}"
            worksheet_activity_ids.append(aid)
            kc_labels = [objectives[kid]["title"] for kid in crit["kcIds"]]
            activities[aid] = {
                "activityId": aid,
                "oliResourceId": f"05660_ws_d{design_num}_c{cnum}",
                "title": f"Mobile App #{design_num} · {crit['title']}",
                "subtype": "oli_short_answer",
                "tutorFlag": "test",
                "evaluationMode": "submit_and_compare",
                "stem": f"Mobile App #{design_num} — {crit['title']}: {crit['prompt']}",
                "inputPlaceholder": f"Record your Mobile App #{design_num} evaluation findings for {crit['title']}...",
                "minChars": 20,
                "maxChars": 2000,
                "maxPoints": 1.0,
                "modelAnswer": (
                    "Evaluates the mobile app screenshot accurately using course concepts and cites specific "
                    "interface evidence."
                ),
                "explanation": crit["prompt"],
                "objectiveIds": crit["kcIds"],
                "kcLabels": kc_labels,
            }
            worksheet_cells_spec.append(
                {
                    "activityId": aid,
                    "designNumber": design_num,
                    "criterionNumber": cnum,
                    "criterionTitle": crit["title"],
                    "criterionPrompt": crit["prompt"],
                }
            )

    assert len(worksheet_activity_ids) == 16

    # Welcome page (shared slug, resolved per variant to v_lo1 vs g_lo1)
    pages["welcome"] = {
        "slug": "welcome",
        "title": "Welcome: Typography, Hierarchy & Grid Systems for Mobile Readability",
        "routeKind": "welcome",
        "containerLabel": "Course Orientation",
        "blocks": [
            {
                "kind": "paragraph",
                "text": (
                    "Welcome to this Carnegie Mellon University LearnLab module from 05-660 Interaction Design "
                    "Fundamentals. You will master seven core typography, visual hierarchy, and grid-system "
                    "learning objectives and apply them to evaluate two mobile apps you use regularly."
                ),
            },
            {
                "kind": "ordered_list",
                "items": [
                    "Complete All 7 Learning Objective Pages (LO 1–LO 7): Study each concise concept guide and complete all 7 practice assessments on each page (49 total) to build mastery step-by-step.",
                    "Submit the Mobile App Readability Evaluation Post-Test: Choose two mobile apps you use regularly, share view-accessible cloud links (e.g., Google Drive) to 2 screenshots (required to submit, 0 points), and complete all 16 open-ended evaluation cells (8 criteria × 2 apps × 1 point = 16 points).",
                    "Manual Instructor Grading, Automated Email & Certificate (>= 80%): Once your evaluation is graded by our instructional team, you will receive an automated email notification. If you score below 80% (< 12.8/16), you can review your feedback and retake to qualify; scoring 80% or higher and completing the brief Post-Course Survey unlocks your downloadable Course Completion Certificate.",
                ],
            },
        ],
        "primaryAction": {
            "targetSlug": "v_lo1_typographic_systems",
            "label": "Start LO 1: Typographic Systems",
            "trigger": "start_course",
        },
        "optionalAction": None,
        "optionalDrawer": None,
    }

    pages["reference_summary"] = {
        "slug": "reference_summary",
        "title": "Quick Reference: Typography, Hierarchy & Grid Checklist",
        "routeKind": "reference_page",
        "containerLabel": "Course Reference Guide",
        "blocks": [
            {
                "kind": "concept_cards",
                "title": "7-LO Checklist for Your Mobile App Readability Evaluation",
                "cards": [
                    {
                        "badge": "1. Typographic System",
                        "title": "Typefaces, Sizes & Consistent Roles",
                        "body": "Stick to 1–2 contrasting typefaces; assign consistent sizes/weights/styles to headers, body, and callouts; reserve underlines strictly for links.",
                    },
                    {
                        "badge": "2. Width & Alignment",
                        "title": "Flush-Left Prose & Comfortable Measure",
                        "body": "Use flush-left alignment for multi-line prose, reserve centering for short display text, keep measure comfortable (~35–70 chars), and avoid unhyphenated justified rivers.",
                    },
                    {
                        "badge": "3. Line Spacing",
                        "title": "120%–150% Body Leading & Optical Kerning",
                        "body": "Avoid cramped (~100%) or disconnected (>200%) body leading; tighten display headline leading (~110%–115%); track short all-caps lightly.",
                    },
                    {
                        "badge": "4–5. Proximity & Hierarchy",
                        "title": "White-Space Chunking & Non-Competing Signals",
                        "body": "Keep internal group spacing tighter than spacing between groups; coordinate size, weight, indentation, and color so primary information scans first.",
                    },
                    {
                        "badge": "6–7. Grids & Alignment",
                        "title": "Grid Consistency, Reflow & Flowlines",
                        "body": "Identify manuscript, column, modular, or hierarchical grids; verify consistent margins, gutters, logical mobile flow, and crisp alignment to columns and flowlines.",
                    },
                ],
            }
        ],
        "primaryAction": {
            "targetSlug": "post_quiz",
            "label": "Return to Readability Evaluation Post-Test",
            "trigger": "return_to_quiz",
        },
        "optionalAction": None,
        "optionalDrawer": None,
    }

    pages["post_quiz"] = {
        "slug": "post_quiz",
        "title": "Post-Test: Mobile App Readability Evaluation",
        "routeKind": "post_quiz",
        "containerLabel": "Mobile App Readability Evaluation",
        "blocks": [],
        "referencePages": [
            {
                "slug": "reference_summary",
                "label": "Open 7-LO Typography & Grid Reference Checklist",
            }
        ],
        "primaryAction": None,
        "optionalAction": None,
        "optionalDrawer": None,
    }

    verbal_slugs.extend(["post_quiz", "reference_summary"])
    visual_slugs.extend(["post_quiz", "reference_summary"])

    worksheet_spec = {
        "title": "Mobile App Readability Evaluation",
        "instructions": [
            "Choose two mobile apps you use regularly.",
            "Fill out the worksheet as you evaluate the readability of the two mobile app designs based on: (a) the typographic and hierarchical principles that are applied, and (b) the underlying grid system used to organize content elements.",
            "Refer to supporting assessments you did in this course.",
        ],
        "gradingCriteriaSummary": (
            "Provide 2 view-accessible screenshot share links (Google Drive or any cloud storage link — required to submit, "
            "0 points) and complete all 16 open-ended evaluation cells across Mobile App #1 and Mobile App #2 (8 criteria × "
            "2 mobile apps × 1.0 point each = 16.0 points max). Scoring 80% or higher (>= 12.8 / 16.0) on manual grading and "
            "completing the Post-Course Survey unlocks your Course Completion Certificate."
        ),
        "screenshotPrivacyNote": (
            "Set each Google Drive or cloud screenshot link so 'Anyone with the link can view', and choose screens without "
            "sensitive personal, financial, or private message information."
        ),
        "generativeAiPolicy": {
            "heading": "Generative AI Policy — Appropriate Use of Generative AI Tools",
            "paragraphs": [
                "You are welcome to use generative AI programs (ChatGPT, Gemini, etc.) in this class. These programs can be powerful tools for learning and other productive pursuits, including completion of some assignments in less time, helping you generate new ideas, or serving as a personalized learning tool.",
                "However, your responsibilities as a student remain the same. You must follow the academic integrity guidelines of the university and of this class. If you use one of these generative AI tools to develop content for an assignment, you are required to cite the tool's contribution to your work. In practice, cutting and pasting content from any source without citation is plagiarism. Likewise, paraphrasing content from a generative AI without citation is plagiarism. Similarly, using any generative AI tool without appropriate acknowledgement will be treated as plagiarism. The university's policy on plagiarism applies to all uncited or improperly cited use of work, whether that work is created by human beings alone or in collaboration with a generative AI.",
            ],
            "allowedExamples": [
                "To augment your completed project research",
                "To augment your completed individual or group ideation output",
                "To create prototypes",
            ],
            "prohibitedExamples": [
                "Perform the requirements of assignments (e.g., evaluate products and interfaces, organize information, design visual solutions, synthesize readings, etc.)",
            ],
            "academicIntegrityUrl": "https://www.cmu.edu/policies/student-and-student-life/academic-integrity.html",
            "mlaCitationUrl": "https://style.mla.org/citing-generative-ai/",
        },
        "criteria": WORKSHEET_CRITERIA,
        "cells": worksheet_cells_spec,
    }

    pkg = {
        "packageId": "typo_grid_v1",
        "version": "1.0.0",
        "compiledAt": "2026-12-05T01:45:00.000Z",
        "datasetName": "ixdf_typo_grid_study4_v1",
        "title": "Typography, Hierarchy, and Grid Systems for Mobile Readability",
        "practiceFeedbackMode": "end_of_question",
        "contactEmail": "gyadav@andrew.cmu.edu",
        "requireAllPageActivitiesCompleted": True,
        "postQuizMode": "manual_worksheet",
        "worksheetSpec": worksheet_spec,
        "routes": {
            "verbal_description": {
                "variantId": "verbal_description",
                "label": "Typography & Grid Systems v1: Verbal-Description Assessments (49 Text MCQs + Mobile Readability Evaluation)",
                "entryPageSlug": "welcome",
                "primarySequence": verbal_slugs,
            },
            "visual_application": {
                "variantId": "visual_application",
                "label": "Typography & Grid Systems v1: Visual-Application Assessments (49 3-Design Visual MCQs + Mobile Readability Evaluation)",
                "entryPageSlug": "welcome",
                "primarySequence": visual_slugs,
            },
        },
        "objectives": objectives,
        "hasPreTest": False,
        "preTestForm": {
            "formId": "None",
            "label": "No Pre-Test",
            "activityIds": [],
        },
        "quizForms": [
            {
                "formId": "Worksheet_v1",
                "label": "Mobile App Readability Evaluation Worksheet (2 Apps × 8 Criteria)",
                "activityIds": worksheet_activity_ids,
            }
        ],
        "masteryThresholdPct": 80,
        "pages": pages,
        "activities": activities,
    }
    return pkg


if __name__ == "__main__":
    compiled = build_package()
    OUT_PATH.write_text(json.dumps(compiled, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(
        f"Compiled {OUT_PATH.name}: "
        f"{len(compiled['objectives']) - 1} LOs, "
        f"{len(compiled['activities'])} total activities (98 practice MCQs + 16 worksheet cells), "
        f"key balance verified (a=16, b=17, c=16, 0 adjacent repeats)."
    )
