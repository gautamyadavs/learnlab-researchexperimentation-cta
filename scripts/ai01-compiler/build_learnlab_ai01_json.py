#!/usr/bin/env python3
"""
Compiles and audits lib/courses/ab-debugging-ai01-v1.json for Study AI 01
(05-823 Module 19 + 05-738 Module 11: Designing & Debugging Online A/B Learning Experiments).

Enforces both Psychometric (19-IWF) & Global KLI Fixed-Time KC Scope Invariants:
1. Max 2 focal KCs (KC1, KC2) for a 20:00 open-ended AI practice arena.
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
OUT_PATH = ROOT / "lib" / "courses" / "ab-debugging-ai01-v1.json"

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
        "Study the 2 Core Principles of A/B Experimentation: A focused 3-minute guide to (1) isolating a single variable with equal study exposure and (2) measuring unassisted transfer on fair unseen tasks.",
        "Complete the 20-Minute AI Debugging Arena: Practice diagnosing and fixing those two core flaws across real-world scenarios. Every scenario reinforces the exact same two skills, so thoughtful depth matters more than rushing through extra items. Your 20:00 timer pauses automatically while the AI tutor responds.",
        "Complete the Post-Quiz: Take a 10-question closed-book transfer assessment (5 questions on each of the 2 core skills) with full item explanations and parallel retry forms.",
    ]

    pretraining_blocks = [
        {
            "kind": "paragraph",
            "text": (
                "Online A/B learning experiments let learning engineers test instructional ideas with real learners. "
                "In this module, we focus deeply on the two foundational validity skills that make or break an A/B study: "
                "(1) isolating one manipulated variable with equal study exposure, and (2) measuring unassisted learning transfer fairly."
            ),
        },
        {
            "kind": "concept_cards",
            "title": "Two Core Principles for Valid Online A/B Learning Experiments",
            "cards": [
                {
                    "badge": "Principle 1 (KC 19.1)",
                    "title": "Isolate One Variable & Equate Study Exposure",
                    "body": (
                        "Change only the single target instructional feature between Condition A and Condition B. "
                        "Hold total study time, media format (text vs. audio/animation), reference aids, instructor/peer support, and base problem difficulty identical across randomized arms so bundled extras never confound the cause."
                    ),
                    "example": (
                        "Flawed: 25 min silent problems vs. 45 min narrated animated worked examples. "
                        "Clean: 30 min silent problems vs. 30 min silent worked-example/problem pairs."
                    ),
                },
                {
                    "badge": "Principle 2 (KC 19.2)",
                    "title": "Measure Unassisted Transfer on Fair Unseen Tasks",
                    "body": (
                        "Evaluate both conditions individually and closed-book on the exact same unseen transfer problems. "
                        "Never rely on 1-5 clarity/satisfaction surveys, UI click speed, accuracy while hints are still active, shared group tests, verbatim-leaked practice items, or condition-specific jargon."
                    ),
                    "example": (
                        "Flawed: Concluding a lesson taught better from a 4.7/5 clarity rating or 95% hint-aided practice score. "
                        "Clean: Scoring both arms unaided and individually on unseen transfer problems."
                    ),
                },
            ],
        },
        {
            "kind": "comparison_grid",
            "title": "Two-Step Audit Checklist: Spotting & Fixing Both Flaws",
            "columns": ["Audit Question", "Common Flaw Signal", "Clean Redesign Fix"],
            "rows": [
                {
                    "label": "1. Input Control (KC 19.1)",
                    "cells": [
                        "One arm bundles extra minutes, richer media, extra cheat sheets, live TA/peer chat, or easier/harder tasks alongside the focal feature.",
                        "Match time caps, media modality, reference sheets, and base tasks across arms so only the single target variable differs.",
                    ],
                },
                {
                    "label": "2. Outcome Test (KC 19.2)",
                    "cells": [
                        "Measuring 1-5 fluency/liking surveys, UI clicks, scaffold-aided training speed, partner-assisted tests, verbatim practice items, or coined arm jargon.",
                        "Administer the exact same individual, closed-book post-test of neutral, unseen transfer tasks aligned to the target skill.",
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
                        "Welcome! In this focused module (adapted from CMU's E-Learning Design Principles and Educational Goals courses), "
                        "you will master two core skills for designing and debugging online A/B learning experiments."
                    ),
                },
                {
                    "kind": "ordered_list",
                    "items": [
                        "Complete the 10-question Pre-Test: Share your starting intuitions before instruction begins (scores and item feedback are withheld on this baseline check).",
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
                        "Welcome! In this focused module (adapted from CMU's E-Learning Design Principles and Educational Goals courses), "
                        "you will master two core skills for designing and debugging online A/B learning experiments."
                    ),
                },
                {
                    "kind": "ordered_list",
                    "items": [
                        "Complete the 10-question Pre-Test: Share your starting intuitions before instruction begins (scores and item feedback are withheld on this baseline check).",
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
                        "Answer these 10 baseline scenario questions using your current intuition. "
                        "Scores and item explanations are not shown on the Pre-Test so you can approach the upcoming lessons fresh."
                    ),
                }
            ],
            "primaryAction": {
                "targetSlug": "how_ab_experiments_work",
                "label": "Continue to Core Principles",
                "trigger": "finish_pre_test",
            },
            "optionalAction": None,
            "optionalDrawer": None,
        },
        "how_ab_experiments_work": {
            "slug": "how_ab_experiments_work",
            "title": "Two Core Principles of Online A/B Experiments",
            "routeKind": "pretraining",
            "containerLabel": "Conceptual Foundation",
            "blocks": pretraining_blocks,
            "primaryAction": {
                "targetSlug": "practice_arena",
                "label": "Enter 20-Minute Debugging Arena",
                "description": "Practice diagnosing and fixing both flaw types with interactive AI feedback.",
                "trigger": "enter_practice_arena",
            },
            "optionalAction": None,
            "optionalDrawer": None,
        },
        "practice_arena": {
            "slug": "practice_arena",
            "title": "A/B Experiment Debugging Arena",
            "routeKind": "primary_topic",
            "topicNumber": 1,
            "containerLabel": "Timed AI Debugging Practice",
            "blocks": [
                {
                    "kind": "callout",
                    "paragraphs": [
                        "Depth over speed: Every scenario below practices the exact same two core principles in a new domain: (1) Variable Isolation & Equal Exposure (KC 19.1) and (2) Fair, Unassisted Transfer Measurement (KC 19.2). Take time to diagnose both flaws thoroughly rather than rushing through extra scenarios. Your 20:00 active timer pauses automatically whenever the AI tutor is generating feedback."
                    ],
                },
                {
                    "kind": "timed_ai_arena",
                    "arenaId": "ab_debugging_arena_v1",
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
                        "Complete this 10-question closed-book assessment (5 questions on Variable Isolation & Exposure, 5 questions on Unassisted Transfer Measurement) on unseen scenarios. "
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
            "oliResourceId": f"ai01_scenario_{idx:02d}",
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
        "packageId": "ab_debugging_ai01_v1",
        "version": "1.1.0",
        "compiledAt": "2026-12-01T20:25:00Z",
        "datasetName": "ab_debugging_ai01_study_v1",
        "title": "Designing & Debugging Online A/B Learning Experiments",
        "practiceFeedbackMode": "end_of_question",
        "contactEmail": "gyadav@andrew.cmu.edu",
        "routes": {
            "early_worked": {
                "variantId": "early_worked",
                "label": "Condition A: Early Personalized Diagnosis + Worked Redesign",
                "entryPageSlug": "welcome_early_worked",
                "primarySequence": [
                    "welcome_early_worked",
                    "pre_test",
                    "how_ab_experiments_work",
                    "practice_arena",
                    "post_quiz",
                ],
            },
            "socratic": {
                "variantId": "socratic",
                "label": "Condition B: Multi-Turn Socratic Error Probing + Worked Redesign",
                "entryPageSlug": "welcome_socratic",
                "primarySequence": [
                    "welcome_socratic",
                    "pre_test",
                    "how_ab_experiments_work",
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
        f"Compiled {OUT_PATH.relative_to(ROOT)} (v1.1.0, 2-KC Isomorphic Scope): "
        f"{len(SCENARIOS)} AI scenarios (KC coverage: {dict(kc_scenario_counts)}, 100% in P01), "
        f"40 MCQs across Form_A..Form_D (5 KC1 + 5 KC2/form; strictly-longest-key: {longest_is_correct_count}/40 = {longest_ratio:.1%}), "
        f"0 em-dashes."
    )


if __name__ == "__main__":
    main()
