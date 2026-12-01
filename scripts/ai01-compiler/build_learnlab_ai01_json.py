#!/usr/bin/env python3
"""
Compiles and audits lib/courses/dfa-ai01-v1.json for Study AI 01
(CMU 05-823 Module 9: Quantitative CTA - Difficulty Factors Assessment).

Enforces ALL THREE Quality Frameworks on Every Build:
1. Global KLI Fixed-Time KC Scope Law:
   - Max 2 focal KCs (KC1 = 9.1, KC2 = 9.2) for a 20:00 open-ended AI practice arena.
   - 100% of assessed KCs practiced in Scenario 1 (P01); 0 new KCs across P02..P12.
   - 40 scenario MCQs across Form_A (silent Pre-Test) and Form_B..Form_D (Post-Quiz),
     strictly 5 KC1 + 5 KC2 interleaved (KC1, KC2, ...).
2. MCQ-Quality-Coach (19-IWF Deterministic Pre-Check + Learner Feedback Standard):
   - 0 Flagged items across IWF-03 (NOTA), IWF-04 (length ratio < 1.25x), IWF-09 (AOTA),
     IWF-10 (complete stem), IWF-11 (zero absolutes in options), IWF-12 (zero unique
     stem-to-key word echoes), IWF-14 (zero K-type options), IWF-17 (zero cuing qualifiers),
     and IWF-19 (zero unmarked negative stems).
   - Every correct option feedback starts with 'Correct.' (<= 55 words) and every incorrect
     option feedback starts with 'Not quite.' (<= 55 words, option-specific misconception
     repair, 0 inline academic citations).
3. Learning Engineer (LE) Agent Rubric v0.5.0 (Track 4 Full Module + PK-1 Prior Knowledge):
   - Explicit learner-centered LOs (O1-O7), PK-1 notation/concept bridge (00/10/01/11 cell
     codes, Result-Unknown vs. Start-Unknown, 4x4 Latin-square forms), Subgoal-Labeled Worked
     DFA Example (I1, I3, I4), and IF-THEN Diagnostic Decision Grid (I2, M1, M2).
"""

from __future__ import annotations

import json
import re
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

STOP_WORDS = {
    "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
    "of", "in", "on", "at", "to", "for", "with", "by", "from", "about",
    "and", "or", "but", "not", "as", "if", "then", "than", "that", "this",
    "these", "those", "it", "its", "his", "her", "their", "our", "your",
    "which", "what", "how", "why", "when", "where", "who", "whom",
    "do", "does", "did", "have", "has", "had", "can", "could", "should",
    "would", "will", "may", "might", "best", "most", "more", "less",
}

ABSOLUTES_RE = re.compile(
    r"\b(always|never|all|none|every|no one|everyone)\b", re.IGNORECASE
)
KTYPE_PATTERNS = [
    re.compile(r"\b(only|both|all of)\b.*\b(and|,)\b", re.IGNORECASE),
    re.compile(r"\b[A-D]\s+and\s+[A-D]\b", re.IGNORECASE),
    re.compile(r"\b(option|options)\s+[A-D]", re.IGNORECASE),
]
VAGUE_RE = re.compile(
    r"\b(often|usually|mostly|frequently|generally|sometimes|tends to|typically)\b",
    re.IGNORECASE,
)


def tokenize_content_words(text: str) -> set[str]:
    words = re.findall(r"\b[a-zA-Z]{3,}\b", text.lower())
    return {w for w in words if w not in STOP_WORDS}


def assert_mcq_quality_coach_invariants(aid: str, stem: str, choices: list[dict]) -> None:
    opts = [c["text"] for c in choices]
    cidx = next(i for i, c in enumerate(choices) if c["isCorrect"])

    # IWF-03 & IWF-09: No NOTA / AOTA
    for opt in opts:
        assert not re.search(r"\b(none|all) of (the )?above\b", opt, re.I), (
            f"{aid} failed IWF-03/09 (NOTA/AOTA): {opt}"
        )

    # IWF-04: Length ratio < 1.25x (Pass threshold in MCQ-Quality-Coach validate.py)
    correct_len = len(opts[cidx])
    avg_dist = sum(len(o) for i, o in enumerate(opts) if i != cidx) / 3.0
    ratio = correct_len / avg_dist
    assert ratio < 1.25, (
        f"{aid} failed IWF-04 length ratio ({ratio:.2f}x >= 1.25x): key={correct_len}, avg_dist={avg_dist:.1f}"
    )

    # IWF-10: Complete stem ending in ? or : or .
    assert stem.rstrip().endswith(("?", ":", ".")) and "___" not in stem, (
        f"{aid} failed IWF-10 stem completeness"
    )

    # IWF-11: Zero absolute terms in options
    for i, opt in enumerate(opts):
        m = ABSOLUTES_RE.search(opt)
        assert m is None, f"{aid} option {i} failed IWF-11 absolute term '{m.group(0)}': {opt}"

    # IWF-12: Zero unique stem-to-key content word echoes
    stem_words = tokenize_content_words(stem)
    key_words = tokenize_content_words(opts[cidx])
    dist_words = set()
    for i, opt in enumerate(opts):
        if i != cidx:
            dist_words |= tokenize_content_words(opt)
    cuing_words = sorted(stem_words & key_words - dist_words)
    assert not cuing_words, (
        f"{aid} failed IWF-12 stem-to-key word repeat {cuing_words}"
    )

    # IWF-14: Zero K-type combination options
    for i, opt in enumerate(opts):
        for pat in KTYPE_PATTERNS:
            assert not pat.search(opt), f"{aid} option {i} failed IWF-14 K-type pattern: {opt}"

    # IWF-17: Zero vague qualifiers
    for i, opt in enumerate(opts):
        m = VAGUE_RE.search(opt)
        assert m is None, f"{aid} option {i} failed IWF-17 vague qualifier '{m.group(0)}': {opt}"

    # IWF-19: Zero unmarked negative wording in stem
    for match in re.finditer(r"\b(not|except|least)\b", stem, flags=re.I):
        term = match.group(1)
        ctx = stem[max(0, match.start() - 4) : match.end()].lower()
        if term.lower() == "least" and "at least" in ctx:
            continue
        raise AssertionError(f"{aid} failed IWF-19 negative wording '{term}' in stem")

    # FB-M1..M3 & MCQ-Quality-Coach learner-facing feedback standards
    for c in choices:
        fb = c["feedback"].strip()
        word_count = len(fb.split())
        assert 14 <= word_count <= 55, (
            f"{aid} choice {c['id']} feedback length ({word_count} words) outside 14..55 words"
        )
        assert not re.search(r"\([12]\d{3}\)", fb), (
            f"{aid} choice {c['id']} feedback contains academic year citation (keep in item explanation): {fb}"
        )
        if c["isCorrect"]:
            assert fb.startswith("Correct. "), (
                f"{aid} correct choice feedback must start with 'Correct. ': {fb}"
            )
        else:
            assert fb.startswith("Not quite. "), (
                f"{aid} distractor {c['id']} feedback must start with 'Not quite. ': {fb}"
            )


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
    learning_objectives_callout = {
        "kind": "callout",
        "paragraphs": [
            "Target Learning Objectives: By the end of this module, you will be able to (1) audit and construct unconfounded 2x2 factorial Difficulty Factors Assessment (DFA) task sets and counterbalanced quiz forms (KC 9.1), and (2) compute marginal main effects and 2x2 interactions from error-rate tables to select bottleneck-targeted instruction (KC 9.2)."
        ],
    }

    welcome_common_tail = [
        "Study the 2 Core Principles & Worked Example of Difficulty Factors Assessment (DFA): A focused 4-minute guide to 2x2 cell notation, Latin-square form counterbalancing, main-effect and interaction math, and IF-THEN instructional redesign.",
        "Complete the 20-Minute AI DFA Audit Arena: Practice auditing flawed 2x2 task matrices and error-table conclusions across real-world domains. Every scenario reinforces the exact same two skills, so thoughtful depth matters more than rushing through extra items. Your 20:00 timer pauses automatically while the AI tutor responds.",
        "Complete the Post-Quiz: Take a 10-question closed-book transfer assessment (5 questions on each of the 2 core DFA skills) with full option-level explanations and parallel retry forms.",
    ]

    pretraining_blocks = [
        {
            "kind": "paragraph",
            "text": (
                "Domain experts routinely misjudge why beginners struggle ('expert blind spot'). "
                "A Difficulty Factors Assessment (DFA) tests cognitive hypotheses empirically by varying two candidate difficulty factors "
                "independently in a 2x2 task matrix and analyzing student percentage error rates to pinpoint what instruction should target."
            ),
        },
        {
            "kind": "reference_panel",
            "title": "Quick Notation Bridge: Reading 2x2 DFA Cells & Unknown Positions",
            "mono": True,
            "lines": [
                "Each cell code AB has two digits (First digit = Factor A, Second digit = Factor B):",
                "  0 = Baseline (simpler reference version) | 1 = Candidate difficulty factor present",
                "  Cell 00 (E00): A=0, B=0  |  Cell 10 (E10): A=1, B=0 (varies Factor A alone)",
                "  Cell 01 (E01): A=0, B=1  |  Cell 11 (E11): A=1, B=1 (combines Factor A + Factor B)",
                "",
                "Common Algebra Unknown Terms:",
                "  Result-Unknown: answer isolated on one side (e.g., 6 * 3 + 66 = x)",
                "  Start-Unknown:  input x embedded inside operations (e.g., 6x + 66 = 84)",
            ],
        },
        {
            "kind": "concept_cards",
            "title": "Two Core Principles of Quantitative CTA: Difficulty Factors Assessment",
            "cards": [
                {
                    "badge": "Principle 1 (KC 9.1)",
                    "title": "Unconfounded 2x2 Task Contrasts & Counterbalanced Forms",
                    "body": (
                        "Moving across a row (00 -> 10 or 01 -> 11) must change ONLY Factor A, and moving down a column (00 -> 01 or 10 -> 11) must change ONLY Factor B. "
                        "Hold numbers (whole vs. decimal), algebraic letters, operator count/parentheses, unknown position, world-knowledge cues, and visual aids constant. "
                        "Across 4 quiz forms, pair 4 matched cover scenarios (S1-S4) with the 4 cells in a Latin square (and rotate item order 1-4) so no learner repeats a scenario and no scenario is locked to one cell."
                    ),
                    "example": (
                        "4-Form Latin Square: Form 1 [S1-00, S2-10, S3-01, S4-11], Form 2 [S2-10, S3-01, S4-11, S1-00], "
                        "Form 3 [S3-01, S4-11, S1-00, S2-10], Form 4 [S4-11, S1-00, S2-10, S3-01]."
                    ),
                },
                {
                    "badge": "Principle 2 (KC 9.2)",
                    "title": "Marginal Main Effects, 2x2 Interactions & Bottleneck Instruction",
                    "body": (
                        "From equal-sample error rates (E00, E10, E01, E11), never subtract diagonal extremes (E11 - E00) as a 'main effect' or read only one row (simple effect). Instead compute: "
                        "(1) Marginal Main Effect of A = (E10 + E11)/2 - (E00 + E01)/2; "
                        "(2) Marginal Main Effect of B = (E01 + E11)/2 - (E00 + E10)/2; "
                        "(3) 2x2 Interaction (Difference of Differences) = (E11 - E01) - (E10 - E00)."
                    ),
                    "example": (
                        "Simple effects of A are (E10 - E00) when B=0 and (E11 - E01) when B=1. "
                        "The Marginal Main Effect of A is the average of those two simple effects; the Interaction is their difference."
                    ),
                },
            ],
        },
        {
            "kind": "reference_panel",
            "title": "Worked Subgoal Example: Auditing a 2x2 Algebra DFA Table",
            "mono": True,
            "lines": [
                "Suppose Factor A = Representation (0=Equation, 1=Story) and Factor B = Unknown (0=Result, 1=Start):",
                "  Row B=0 (Result-Unknown): E00 = 10% error (6*3 + 66 = x) | E10 = 12% error (Ted 3-hr story)",
                "  Row B=1 (Start-Unknown):  E01 = 54% error (6x + 66 = 84) | E11 = 26% error (Ted $84 story)",
                "",
                "Subgoal 1 (Verify 2x2 Edges, KC 9.1): All 4 cells keep whole numbers (6, 66, 84) and 2 operations.",
                "Subgoal 2 (Marginal Main Effects, KC 9.2):",
                "  Main Effect of Story (A)         = (12% + 26%)/2 - (10% + 54%)/2 = 19% - 32% = -13% (Story is easier!)",
                "  Main Effect of Start-Unknown (B) = (54% + 26%)/2 - (10% + 12%)/2 = 40% - 11% = +29%",
                "Subgoal 3 (2x2 Interaction, KC 9.2):",
                "  Simple effect of Story at B=0: 12% - 10% = +2% | Simple effect of Story at B=1: 26% - 54% = -28%",
                "  Interaction = (-28%) - (+2%) = -30% (Stories cut Start-Unknown errors more than in half!)",
                "Subgoal 4 (Target Instruction, KC 9.2): Formal equation manipulation (54% error) is the bottleneck;",
                "  use inductive support (solve grounded story first, then map those steps onto 6x + 66 = 84).",
            ],
        },
        {
            "kind": "comparison_grid",
            "title": "IF-THEN Diagnostic Decision Rules: From 2x2 Error Pattern to Instructional Fix",
            "columns": ["IF the 2x2 Error Table Shows...", "Cognitive Diagnosis", "THEN Redesign Instruction By..."],
            "rows": [
                {
                    "label": "1. One Large Main Effect, One ~0% Effect, ~0% Interaction",
                    "cells": [
                        "e.g., E00=14%, E10=48%, E01=12%, E11=46% (Main A = +34%, Main B = -2%, Interaction = 0%). Only Factor A drives errors.",
                        "Dedicate practice and scaffolding to Factor A's bottleneck skill; do not waste learner time drilling the ~0% factor.",
                    ],
                },
                {
                    "label": "2. Two Large Main Effects, ~0% Interaction (Additive)",
                    "cells": [
                        "e.g., E00=12%, E10=30% (+18%), E01=26%, E11=44% (+18%). Interaction = 18% - 18% = 0%; two independent KCs add together.",
                        "Sequence focused modular practice on Factor A alone and Factor B alone before combining them in Cell 11.",
                    ],
                },
                {
                    "label": "3. Small Simple Effects Alone, Huge Spike in Cell 11 (+Interaction)",
                    "cells": [
                        "e.g., E00=10%, E10=14% (+4%), E01=12%, E11=58% (+46%). Super-additive +42% interaction from subgoal interference or a joint rule.",
                        "Isolated easy drills (Cells 10/01) miss the bug; design integrative practice where both factors co-occur together.",
                    ],
                },
                {
                    "label": "4. Grounded Format Cuts Hard-Task Error (-Interaction / Crossover)",
                    "cells": [
                        "e.g., Concrete stories or natural counts per 1,000 slash errors compared with formal symbols or percentages (24% vs. 52%).",
                        "Use progressive bridging / inductive support: anchor reasoning in the low-error representation, then translate into formal notation.",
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
                learning_objectives_callout,
                {
                    "kind": "ordered_list",
                    "items": [
                        "Complete the 10-question Pre-Test: Share your starting reasoning on 2x2 task design and error-rate tables (scores and item feedback are withheld on this baseline check).",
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
                learning_objectives_callout,
                {
                    "kind": "ordered_list",
                    "items": [
                        "Complete the 10-question Pre-Test: Share your starting reasoning on 2x2 task design and error-rate tables (scores and item feedback are withheld on this baseline check).",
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
            "title": "Core Principles & Worked Example of Difficulty Factors Assessment",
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
                        "Depth over speed: Every scenario below practices the exact same two core skills in a new domain: (1) Unconfounded 2x2 Task Contrasts & Counterbalanced Forms (KC 9.1) and (2) Main Effects, Interactions & Bottleneck Instruction from 2x2 Error Tables (KC 9.2). Take time to verify cell contrasts and compute row/column differences carefully rather than rushing through extra scenarios. Your 20:00 active timer pauses automatically whenever the AI tutor is generating feedback."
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
                        "Complete this 10-question closed-book assessment (5 questions on 2x2 Factorial Task Contrasts & Forms, 5 questions on 2x2 Error-Table Effects & Instructional Redesign) on unseen scenarios. "
                        "After submitting, you can review option-by-option explanations and take fresh 10-item forms to strengthen mastery."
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

            # Enforce MCQ-Quality-Coach & LE Agent v0.5.0 item & feedback invariants
            assert_mcq_quality_coach_invariants(aid, item["stem"], choices)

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
    assert longest_ratio <= 0.35, (
        f"Longest-option cueing check failed: correct option is strictly longest in {longest_is_correct_count}/40 items ({longest_ratio:.0%})"
    )

    pkg = {
        "packageId": "dfa_ai01_v1",
        "version": "1.3.0",
        "compiledAt": "2026-12-01T22:50:00Z",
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
        f"Compiled {OUT_PATH.relative_to(ROOT)} (v1.3.0, LE-Agent v0.5.0 + 19-IWF Audited): "
        f"{len(SCENARIOS)} AI scenarios (KC coverage: {dict(kc_scenario_counts)}, 100% in P01), "
        f"40 MCQs across Form_A..Form_D (5 KC1 + 5 KC2/form; 0 IWF Flagged; strictly-longest-key: {longest_is_correct_count}/40 = {longest_ratio:.1%}), "
        f"0 em-dashes."
    )


if __name__ == "__main__":
    main()
