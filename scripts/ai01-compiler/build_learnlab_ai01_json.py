#!/usr/bin/env python3
"""
Compiles and audits lib/courses/dfa-ai01-v1.json for Study AI 01
(CMU 05-823 Module 9: Quantitative CTA - Difficulty Factors Assessment).

Enforces both Psychometric (19-IWF) & Global KLI Fixed-Time KC Scope Invariants:
1. Max 2 focal KCs (KC1 = 9.1, KC2 = 9.2) for a 20:00 open-ended AI practice arena.
2. 100% of assessed KCs appear in Scenario 1 (P01), and Scenarios P02..P12 introduce ZERO new KCs
   (purely isomorphic transfer across domains so faster learners gain no unseen-KC breadth advantage).
3. 40 scenario MCQs across Form_A (silent Pre-Test) and Form_B..Form_D (Post-Quiz),
   10 items per form, strictly 5 KC1 + 5 KC2 interleaved (no adjacent items share a KC).
4. Balanced answer key letters (a/b/c/d each 2-3 times per 10-item form),
   no systematic longest-option cueing (<= 40% strictly longest), and 0 em-dashes (\u2014).
"""

from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

from quiz_items_ab import QUIZ_ITEMS_AB
from quiz_items_cd import QUIZ_ITEMS_CD
from scenarios_data import OBJECTIVES, SCENARIOS

ROOT = Path(__file__).resolve().parents[2]
OUT_PATH = ROOT / "lib" / "courses" / "dfa-ai01-v1.json"

FOCAL_KCS = ["KC1", "KC2"]
MAX_KCS_FOR_20_MIN_ARENA = 2

# Interleave the 5 KC1 items (indices 0..4) and 5 KC2 items (indices 5..9) strictly: KC1, KC2, KC1, KC2...
FORM_ITEM_PERMUTATION = [0, 5, 1, 6, 2, 7, 3, 8, 4, 9]

# Balanced key rotations per 10-item form (each of a,b,c,d appears 2-3 times)
TARGET_KEY_PATTERNS = {
    "Form_A": ["b", "d", "a", "c", "b", "a", "d", "c", "a", "b"],
    "Form_B": ["c", "a", "d", "b", "c", "d", "a", "b", "d", "c"],
    "Form_C": ["a", "c", "b", "d", "a", "b", "c", "d", "b", "a"],
    "Form_D": ["d", "b", "c", "a", "d", "c", "b", "a", "c", "d"],
}


def build_kc_label(kc_id: str) -> str:
    return OBJECTIVES[kc_id]["title"]


def reorder_choices_for_target_key(
    raw_choices: list[tuple[str, str, bool, str]], target_letter: str
) -> list[dict]:
    letters = ["a", "b", "c", "d"]
    target_idx = letters.index(target_letter)
    correct_entries = [c for c in raw_choices if c[2]]
    distractor_entries = [c for c in raw_choices if not c[2]]
    assert len(correct_entries) == 1 and len(distractor_entries) == 3

    arranged = []
    d_iter = iter(distractor_entries)
    for idx, letter in enumerate(letters):
        if idx == target_idx:
            _, text, _, fb = correct_entries[0]
            arranged.append({"id": letter, "text": text, "isCorrect": True, "feedback": fb})
        else:
            _, text, _, fb = next(d_iter)
            arranged.append({"id": letter, "text": text, "isCorrect": False, "feedback": fb})
    return arranged


def build_pages() -> dict:
    welcome_common_tail = [
        "Study the 2 Core Principles of Difficulty Factors Assessment (DFA): A focused 4-minute guide to (1) constructing unconfounded 2x2 factorial task contrasts and Latin-square forms, and (2) diagnosing main effects, interactions, and targeted instruction from 2x2 error tables.",
        "Complete the 20-Minute AI DFA Audit Arena: Practice auditing flawed 2x2 task matrices and error-table conclusions across real-world domains. Every scenario reinforces the exact same two skills, so thoughtful depth matters more than rushing through extra items. Your 20:00 timer pauses automatically while the AI tutor responds.",
        "Complete the Post-Quiz: Take a 10-question closed-book transfer assessment (5 questions on each of the 2 core DFA skills) with full item explanations and parallel retry forms.",
    ]

    pretraining_blocks = [
        {
            "kind": "paragraph",
            "text": (
                "Expert intuition often misjudges why learners struggle ('expert blind spot'). "
                "A Difficulty Factors Assessment (DFA) tests cognitive hypotheses empirically by varying two candidate difficulty factors "
                "in a 2x2 task matrix (Cells 00, 10, 01, 11) and analyzing student error rates to pinpoint what instruction should target."
            ),
        },
        {
            "kind": "concept_cards",
            "title": "Two Core Principles of Quantitative CTA: Difficulty Factors Assessment",
            "cards": [
                {
                    "badge": "Principle 1 (KC 9.1)",
                    "title": "Construct Unconfounded 2x2 Task Contrasts & Forms",
                    "body": (
                        "Cross Factor A (0 vs. 1) with Factor B (0 vs. 1) so moving across a row changes ONLY Factor A and moving down a column changes ONLY Factor B. "
                        "Hold numbers (whole vs. decimal), variables, operator count, unknown position, and visual aids strictly constant. "
                        "Across quiz forms, pair 4 matched cover stories with the 4 cells in a Latin square so no student repeats the same story stem and no story is locked to a single cell."
                    ),
                    "example": (
                        "Confounded Cell 11: Switching 6x + 66 = 84 to a story that also introduces decimals ($6.50, $85.90) or drops variable x. "
                        "Clean Cell 11: Adding the story cover while keeping exact whole numbers 6, 66, and 84 with unknown x."
                    ),
                },
                {
                    "badge": "Principle 2 (KC 9.2)",
                    "title": "Diagnose Main Effects, Interactions & Bottleneck Instruction",
                    "body": (
                        "From equal-sample 2x2 error rates (E00, E10, E01, E11), compute: "
                        "(1) Marginal Main Effect of A = (E10 + E11)/2 - (E00 + E01)/2; "
                        "(2) Marginal Main Effect of B = (E01 + E11)/2 - (E00 + E10)/2; "
                        "(3) Interaction (Difference of Differences) = (E11 - E01) - (E10 - E00). "
                        "Target instruction at the true empirical bottleneck rather than near-zero intuitive factors."
                    ),
                    "example": (
                        "Additive (0% Interaction): E00=12%, E10=30% (+18%), E01=26%, E11=44% (+18%) -> teach both KCs modularly. "
                        "Super-Additive (+38% Interaction): E00=10%, E10=14% (+4%), E01=12%, E11=54% (+42%) -> target the joint combination."
                    ),
                },
            ],
        },
        {
            "kind": "comparison_grid",
            "title": "Two-Step DFA Audit Checklist: Task Contrasts & Error-Table Math",
            "columns": ["DFA Dimension", "Classic Novice Trap", "Rigorous Learning-Engineering Rule"],
            "rows": [
                {
                    "label": "1. 2x2 Task Matrix & Forms (KC 9.1)",
                    "cells": [
                        "Cell 11 sneaks in extra steps (decimals, extra clauses, dropped variable, failed borrow) OR one student gets all 4 cells of the same cover story.",
                        "Verify single-factor change along every row/column edge and rotate 4 matched stories across 4 Latin-square forms (including item position).",
                    ],
                },
                {
                    "label": "2. Error Table & Redesign (KC 9.2)",
                    "cells": [
                        "Subtracting diagonal Cell 11 - Cell 00 as a 'main effect', mistaking two additive main effects for an interaction, or drilling a +2% factor.",
                        "Average across rows/columns for main effects, check (E11 - E01) - (E10 - E00) for interaction, and focus practice/scaffolds on the high-error KC.",
                    ],
                },
            ],
        },
    ]

    return {
        "welcome_early_worked": {
            "slug": "welcome_early_worked",
            "title": "Welcome",
            "routeKind": "welcome",
            "containerLabel": "Early Worked Redesign Guidance",
            "blocks": [
                {
                    "kind": "paragraph",
                    "text": (
                        "Welcome! In this focused module (adapted from CMU's 05-823 E-Learning Design Principles and Methods course), "
                        "you will master Quantitative Cognitive Task Analysis using Difficulty Factors Assessment (DFA)."
                    ),
                },
                {
                    "kind": "ordered_list",
                    "items": [
                        "Complete the 10-question Pre-Test: Share your starting intuitions on 2x2 task design and error-rate tables (scores and item feedback are withheld on this baseline check).",
                        *welcome_common_tail,
                    ],
                },
                {
                    "kind": "callout",
                    "paragraphs": [
                        "Please work independently without external AI tools, search engines, or notes during assessments. Focusing thoughtfully on each scenario builds stronger transfer than rushing."
                    ],
                },
            ],
            "primaryAction": {
                "targetSlug": "pre_test",
                "label": "Start Pre-Test",
                "trigger": "start_pre_test",
            },
            "optionalAction": None,
            "optionalDrawer": None,
        },
        "welcome_socratic": {
            "slug": "welcome_socratic",
            "title": "Welcome",
            "routeKind": "welcome",
            "containerLabel": "Socratic Error-Probing Guidance",
            "blocks": [
                {
                    "kind": "paragraph",
                    "text": (
                        "Welcome! In this focused module (adapted from CMU's 05-823 E-Learning Design Principles and Methods course), "
                        "you will master Quantitative Cognitive Task Analysis using Difficulty Factors Assessment (DFA)."
                    ),
                },
                {
                    "kind": "ordered_list",
                    "items": [
                        "Complete the 10-question Pre-Test: Share your starting intuitions on 2x2 task design and error-rate tables (scores and item feedback are withheld on this baseline check).",
                        *welcome_common_tail,
                    ],
                },
                {
                    "kind": "callout",
                    "paragraphs": [
                        "Please work independently without external AI tools, search engines, or notes during assessments. Focusing thoughtfully on each scenario builds stronger transfer than rushing."
                    ],
                },
            ],
            "primaryAction": {
                "targetSlug": "pre_test",
                "label": "Start Pre-Test",
                "trigger": "start_pre_test",
            },
            "optionalAction": None,
            "optionalDrawer": None,
        },
        "pre_test": {
            "slug": "pre_test",
            "title": "Pre-Test",
            "routeKind": "pre_test",
            "containerLabel": "Baseline Check",
            "blocks": [
                {
                    "kind": "paragraph",
                    "text": (
                        "Answer these 10 baseline Difficulty Factors Assessment questions using your current reasoning. "
                        "Scores and item explanations are withheld on the Pre-Test so you can approach the upcoming module fresh."
                    ),
                }
            ],
            "primaryAction": {
                "targetSlug": "how_dfa_works",
                "label": "Continue to Core DFA Principles",
                "trigger": "finish_pre_test",
            },
            "optionalAction": None,
            "optionalDrawer": None,
        },
        "how_dfa_works": {
            "slug": "how_dfa_works",
            "title": "Two Core Principles of Difficulty Factors Assessment",
            "routeKind": "pretraining",
            "containerLabel": "Conceptual Foundation",
            "blocks": pretraining_blocks,
            "primaryAction": {
                "targetSlug": "practice_arena",
                "label": "Enter 20-Minute DFA Audit Arena",
                "description": "Practice diagnosing 2x2 task confounds and error-table misinterpretations with interactive AI feedback.",
                "trigger": "enter_practice_arena",
            },
            "optionalAction": None,
            "optionalDrawer": None,
        },
        "practice_arena": {
            "slug": "practice_arena",
            "title": "Difficulty Factors Assessment (DFA) Audit Arena",
            "routeKind": "primary_topic",
            "topicNumber": 1,
            "containerLabel": "Timed AI DFA Practice",
            "blocks": [
                {
                    "kind": "callout",
                    "paragraphs": [
                        "Depth over speed: Every scenario below practices the exact same two core skills in a new domain: (1) Unconfounded 2x2 Task Contrasts & Latin-Square Forms (KC 9.1) and (2) Main Effects, Interactions & Bottleneck Instruction from 2x2 Error Tables (KC 9.2). Take time to verify cell contrasts and compute row/column differences carefully rather than rushing through extra scenarios. Your 20:00 active timer pauses automatically whenever the AI tutor is generating feedback."
                    ],
                },
                {
                    "kind": "timed_ai_arena",
                    "arenaId": "dfa_audit_arena_v1",
                    "durationSeconds": 1200,
                    "scenarioIds": [s["activityId"] for s in SCENARIOS],
                },
            ],
            "primaryAction": {
                "targetSlug": "post_quiz",
                "label": "Proceed to Post-Quiz",
                "description": "Available once the 20:00 practice window completes or all 12 scenarios are resolved.",
                "trigger": "finish_practice_arena",
            },
            "optionalAction": None,
            "optionalDrawer": None,
        },
        "post_quiz": {
            "slug": "post_quiz",
            "title": "Post-Quiz",
            "routeKind": "post_quiz",
            "containerLabel": "Mastery Assessment",
            "blocks": [
                {
                    "kind": "paragraph",
                    "text": (
                        "Complete this 10-question closed-book assessment (5 questions on 2x2 Factorial Task Contrasts, 5 questions on 2x2 Error-Table Effects & Instructional Redesign) on unseen scenarios. "
                        "After submitting, you can review full explanations and take fresh 10-item forms to strengthen mastery."
                    ),
                }
            ],
            "primaryAction": None,
            "optionalAction": None,
            "optionalDrawer": None,
        },
    }


def main() -> None:
    # Enforce KLI Fixed-Time KC Scope Invariant
    leaf_kcs = [k for k, v in OBJECTIVES.items() if v["parentId"] is not None]
    assert leaf_kcs == FOCAL_KCS and len(leaf_kcs) <= MAX_KCS_FOR_20_MIN_ARENA, (
        f"20:00 arena may target at most {MAX_KCS_FOR_20_MIN_ARENA} focal KCs; got {leaf_kcs}"
    )

    activities: dict[str, dict] = {}

    # 1. Build 12 isomorphic oli_ai_tutor activities (P01..P12), each covering 100% of FOCAL_KCS
    assert len(SCENARIOS) == 12
    cycle_1_kcs = set(SCENARIOS[0]["objectiveIds"])
    assert cycle_1_kcs == set(FOCAL_KCS), (
        f"Scenario 1 (P01) must cover 100% of focal KCs {FOCAL_KCS}; got {cycle_1_kcs}"
    )

    kc_scenario_counts = Counter()
    for idx, sc in enumerate(SCENARIOS, start=1):
        aid = sc["activityId"]
        obj_ids = sc["objectiveIds"]
        assert obj_ids == FOCAL_KCS, (
            f"{aid} must be strictly isomorphic on {FOCAL_KCS} (no late-queue new KCs); got {obj_ids}"
        )
        crit_kcs = [c["kcId"] for c in sc["rubricCriteria"]]
        assert set(crit_kcs) == set(FOCAL_KCS) and len(crit_kcs) == 2, (
            f"{aid} rubricCriteria must contain 1 KC1 + 1 KC2 criterion; got {crit_kcs}"
        )
        for k in obj_ids:
            kc_scenario_counts[k] += 1
        kc_labels = [build_kc_label(k) for k in obj_ids]
        activities[aid] = {
            "activityId": aid,
            "oliResourceId": f"dfa_ai01_scenario_{idx:02d}",
            "title": sc["title"],
            "subtype": "oli_ai_tutor",
            "tutorFlag": "tutor",
            "domainBadge": sc["domainBadge"],
            "stem": sc["stem"],
            "maxSocraticTurns": 3,
            "rubricCriteria": sc["rubricCriteria"],
            "workedRedesign": sc["workedRedesign"],
            "objectiveIds": obj_ids,
            "kcLabels": kc_labels,
        }

    # 2. Build 40 oli_multiple_choice quiz items across Form_A..Form_D (5 KC1 + 5 KC2 per form)
    all_raw_items = QUIZ_ITEMS_AB + QUIZ_ITEMS_CD
    assert len(all_raw_items) == 40
    by_form: dict[str, list[dict]] = {"Form_A": [], "Form_B": [], "Form_C": [], "Form_D": []}
    for item in all_raw_items:
        assert item["kcId"] in cycle_1_kcs, (
            f"{item['activityId']} assesses {item['kcId']} outside Cycle-1 KCs {cycle_1_kcs}"
        )
        by_form[item["formId"]].append(item)

    longest_is_correct_count = 0
    compiled_forms: dict[str, list[str]] = {}

    for form_id, items in by_form.items():
        assert len(items) == 10, f"{form_id} must have 10 items"
        kc_counts = Counter(i["kcId"] for i in items)
        for kc_id in FOCAL_KCS:
            assert kc_counts[kc_id] == 5, (
                f"{form_id} must have exactly 5 items for {kc_id}, got {kc_counts[kc_id]}"
            )

        ordered_items = [items[i] for i in FORM_ITEM_PERMUTATION]
        target_keys = TARGET_KEY_PATTERNS[form_id]
        ordered_ids: list[str] = []

        for item, target_letter in zip(ordered_items, target_keys):
            aid = item["activityId"]
            kc_id = item["kcId"]
            choices = reorder_choices_for_target_key(item["choices"], target_letter)

            correct_len = next(len(c["text"]) for c in choices if c["isCorrect"])
            distractor_max = max(len(c["text"]) for c in choices if not c["isCorrect"])
            if correct_len > distractor_max:
                longest_is_correct_count += 1

            activities[aid] = {
                "activityId": aid,
                "oliResourceId": f"ai01_{aid.lower().replace('-', '_')}",
                "title": item["title"],
                "subtype": "oli_multiple_choice",
                "tutorFlag": "test",
                "stem": item["stem"],
                "choices": choices,
                "explanation": item["explanation"],
                "objectiveIds": [kc_id],
                "kcLabels": [build_kc_label(kc_id)],
            }
            ordered_ids.append(aid)

        # Verify strict KC1/KC2 alternation so adjacent items never share a KC
        for i in range(len(ordered_ids) - 1):
            kc_curr = activities[ordered_ids[i]]["objectiveIds"][0]
            kc_next = activities[ordered_ids[i + 1]]["objectiveIds"][0]
            assert kc_curr != kc_next, (
                f"Adjacent KC collision in {form_id}: {ordered_ids[i]} & {ordered_ids[i+1]}"
            )

        compiled_forms[form_id] = ordered_ids

    longest_ratio = longest_is_correct_count / 40.0
    assert longest_ratio <= 0.40, (
        f"Longest-option cueing check failed: correct option is strictly longest in {longest_is_correct_count}/40 items ({longest_ratio:.0%})"
    )

    pkg = {
        "packageId": "dfa_ai01_v1",
        "version": "1.2.0",
        "compiledAt": "2026-12-01T21:15:00Z",
        "datasetName": "quantitative_cta_dfa_ai01_v1",
        "title": "Quantitative CTA: Difficulty Factors Assessment",
        "practiceFeedbackMode": "end_of_question",
        "contactEmail": "gyadav@andrew.cmu.edu",
        "routes": {
            "early_worked": {
                "variantId": "early_worked",
                "label": "Condition A: Early Personalized Diagnosis + Worked DFA Redesign",
                "entryPageSlug": "welcome_early_worked",
                "primarySequence": [
                    "welcome_early_worked",
                    "pre_test",
                    "how_dfa_works",
                    "practice_arena",
                    "post_quiz",
                ],
            },
            "socratic": {
                "variantId": "socratic",
                "label": "Condition B: Multi-Turn Socratic Error Probing + Worked DFA Redesign",
                "entryPageSlug": "welcome_socratic",
                "primarySequence": [
                    "welcome_socratic",
                    "pre_test",
                    "how_dfa_works",
                    "practice_arena",
                    "post_quiz",
                ],
            },
        },
        "objectives": OBJECTIVES,
        "preTestForm": {
            "formId": "Form_A",
            "label": "Form A",
            "activityIds": compiled_forms["Form_A"],
        },
        "quizForms": [
            {"formId": "Form_B", "label": "Form B", "activityIds": compiled_forms["Form_B"]},
            {"formId": "Form_C", "label": "Form C", "activityIds": compiled_forms["Form_C"]},
            {"formId": "Form_D", "label": "Form D", "activityIds": compiled_forms["Form_D"]},
        ],
        "masteryThresholdPct": 80,
        "pages": build_pages(),
        "activities": activities,
    }

    serialized = json.dumps(pkg, indent=2, ensure_ascii=False) + "\n"
    assert "\u2014" not in serialized, "Found prohibited em-dash (\\u2014) in compiled package!"

    OUT_PATH.write_text(serialized, encoding="utf-8")
    print(
        f"Compiled {OUT_PATH.relative_to(ROOT)} (v1.2.0, M09 DFA 2-KC Isomorphic Scope): "
        f"{len(SCENARIOS)} AI scenarios (KC coverage: {dict(kc_scenario_counts)}, 100% in P01), "
        f"40 MCQs across Form_A..Form_D (5 KC1 + 5 KC2/form; strictly-longest-key: {longest_is_correct_count}/40 = {longest_ratio:.1%}), "
        f"0 em-dashes."
    )


if __name__ == "__main__":
    main()
