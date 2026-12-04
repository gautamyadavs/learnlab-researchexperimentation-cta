#!/usr/bin/env python3
"""
Compiles and audits lib/courses/writing-los-v1.json for Study 3 (writing_los_v1 —
CMU 05-823 Module 4.1: Writing Measurable Learning Objectives using KLI, Revised Bloom's Taxonomy, and ABCD).

Enforces:
1. Global KLI Fixed-Time KC Scope Law:
   - Strictly 2 focal KCs (KC_LO_4_1A = 4.1a, KC_LO_4_1B = 4.1b) for the 20:00 AI Practice Arena.
   - 100% of assessed KCs practiced in Scenario 1 (LO-P01); 0 new KCs across LO-P02..LO-P12.
2. Mixed 6 MCQ + 4 Open-Ended Parallel Form Matrix (60 items across Form_A..Form_F):
   - Every form has 3 MCQs + 2 1-sentence Open-Ended items per KC = 10 items / 10.0 max points.
   - Uniform MCQ key distribution across all 36 MCQs (a=9, b=9, c=9, d=9; 1-2 per letter per form).
   - All 36 MCQs pass MCQ-Quality-Coach 19-IWF deterministic checks and feedback word-count rules.
   - All 24 Open-Ended items verify exact 1.0 / 0.5 / 0.0 separation on full/partial/zero samples.
"""

from __future__ import annotations

import json
import re
from collections import Counter
from pathlib import Path

from quiz_items_ab import QUIZ_ITEMS_AB
from quiz_items_cd import QUIZ_ITEMS_CD
from quiz_items_ef import QUIZ_ITEMS_EF
from scenarios_data import ARENA_CONFIG, OBJECTIVES, SCENARIOS

ROOT = Path(__file__).resolve().parents[2]
OUT_PATH = ROOT / "lib" / "courses" / "writing-los-v1.json"

FOCAL_KCS = ["KC_LO_4_1A", "KC_LO_4_1B"]
MAX_KCS_FOR_20_MIN_ARENA = 2

# 6 MCQs per form x 6 forms = 36 MCQs -> exact 9 'a', 9 'b', 9 'c', 9 'd', 1-2 per letter on every form
TARGET_MCQ_KEYS = {
    "Form_A": ["b", "d", "a", "c", "b", "d"],  # a:1, b:2, c:1, d:2
    "Form_B": ["c", "a", "d", "b", "a", "c"],  # a:2, b:1, c:2, d:1
    "Form_C": ["a", "c", "b", "d", "d", "b"],  # a:1, b:2, c:1, d:2 -> wait, check total across A-F!
    "Form_D": ["d", "b", "c", "a", "c", "a"],  # a:2, b:1, c:2, d:1
    "Form_E": ["b", "c", "a", "d", "b", "a"],  # a:2, b:2, c:1, d:1
    "Form_F": ["d", "a", "c", "b", "d", "c"],  # a:1, b:1, c:2, d:2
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

    for opt in opts:
        assert not re.search(r"\b(none|all) of (the )?above\b", opt, re.I), (
            f"{aid} failed IWF-03/09 (NOTA/AOTA): {opt}"
        )

    correct_len = len(opts[cidx])
    avg_dist = sum(len(o) for i, o in enumerate(opts) if i != cidx) / 3.0
    ratio = correct_len / avg_dist
    assert ratio < 1.25, (
        f"{aid} failed IWF-04 length ratio ({ratio:.2f}x >= 1.25x): key={correct_len}, avg_dist={avg_dist:.1f}"
    )

    assert stem.rstrip().endswith(("?", ":", ".")) and "___" not in stem, (
        f"{aid} failed IWF-10 stem completeness"
    )

    for i, opt in enumerate(opts):
        m = ABSOLUTES_RE.search(opt)
        assert m is None, f"{aid} option {i} failed IWF-11 absolute term '{m.group(0)}': {opt}"

    stem_words = tokenize_content_words(stem)
    key_words = tokenize_content_words(opts[cidx])
    dist_words: set[str] = set()
    for i, opt in enumerate(opts):
        if i != cidx:
            dist_words |= tokenize_content_words(opt)
    cuing_words = sorted(stem_words & key_words - dist_words)
    assert not cuing_words, (
        f"{aid} failed IWF-12 stem-to-key unique word echo {cuing_words}"
    )

    for i, opt in enumerate(opts):
        for pat in KTYPE_PATTERNS:
            assert not pat.search(opt), f"{aid} option {i} failed IWF-14 K-type pattern: {opt}"

    for i, opt in enumerate(opts):
        m = VAGUE_RE.search(opt)
        assert m is None, f"{aid} option {i} failed IWF-17 vague qualifier '{m.group(0)}': {opt}"

    for match in re.finditer(r"\b(not|except|least)\b", stem, flags=re.I):
        term = match.group(1)
        ctx = stem[max(0, match.start() - 4) : match.end()].lower()
        if term.lower() == "least" and "at least" in ctx:
            continue
        raise AssertionError(f"{aid} failed IWF-19 negative wording '{term}' in stem")

    for c in choices:
        fb = c["feedback"].strip()
        word_count = len(fb.split())
        assert 14 <= word_count <= 55, (
            f"{aid} choice {c['id']} feedback length ({word_count} words) outside 14..55 words"
        )
        assert not re.search(r"\([12]\d{3}\)", fb), (
            f"{aid} choice {c['id']} feedback contains academic year citation: {fb}"
        )
        if c["isCorrect"]:
            assert fb.startswith("Correct. "), (
                f"{aid} correct choice feedback must start with 'Correct. ': {fb}"
            )
        else:
            assert fb.startswith("Not quite. "), (
                f"{aid} distractor {c['id']} feedback must start with 'Not quite. ': {fb}"
            )


def evaluate_deterministic_open_rubric_python(criteria: list[dict], response_text: str) -> float:
    clean = response_text.strip()
    lower = clean.lower()
    earned = 0.0
    for crit in criteria:
        disallowed = crit.get("disallowedPatterns", [])
        if any(re.search(pat, clean, flags=re.IGNORECASE) for pat in disallowed):
            continue
        req_groups = crit.get("requiredConceptGroups", [])
        if req_groups:
            matched = all(re.search(grp, clean, flags=re.IGNORECASE) for grp in req_groups)
        else:
            kws = [k.strip().lower() for k in crit.get("detectionKeywords", []) if k.strip()]
            matched = bool(kws) and any(kw in lower for kw in kws)
        if matched:
            earned += float(crit["points"])
    return round(earned, 2)


def assert_short_answer_invariants(item: dict) -> None:
    aid = item["activityId"]
    criteria = item["rubricCriteria"]
    assert len(criteria) == 2, f"{aid} must have exactly 2 rubricCriteria"
    pts_sum = round(sum(float(c["points"]) for c in criteria), 2)
    assert pts_sum == 1.0 and all(float(c["points"]) == 0.5 for c in criteria), (
        f"{aid} criteria points must be [0.5, 0.5]; got {[c['points'] for c in criteria]}"
    )
    assert 20 <= len(item["modelAnswer"]) <= item["maxChars"], (
        f"{aid} modelAnswer length out of bounds"
    )
    # Model answer must be a concise 1-sentence objective
    sentence_splits = [s for s in re.split(r"[.!?]+(?:\s+|$)", item["modelAnswer"].strip()) if s.strip()]
    assert len(sentence_splits) == 1, (
        f"{aid} modelAnswer must be a single concise sentence; got {len(sentence_splits)}: {item['modelAnswer']}"
    )

    samples = item["validationSamples"]
    s_model = evaluate_deterministic_open_rubric_python(criteria, item["modelAnswer"])
    s_full = evaluate_deterministic_open_rubric_python(criteria, samples["full"])
    s_partial = evaluate_deterministic_open_rubric_python(criteria, samples["partial"])
    s_zero = evaluate_deterministic_open_rubric_python(criteria, samples["zero"])

    assert s_model == 1.0, f"{aid} modelAnswer scored {s_model} instead of 1.0: {item['modelAnswer']}"
    assert s_full == 1.0, f"{aid} full validation sample scored {s_full} instead of 1.0: {samples['full']}"
    assert s_partial == 0.5, f"{aid} partial validation sample scored {s_partial} instead of 0.5: {samples['partial']}"
    assert s_zero == 0.0, f"{aid} zero validation sample scored {s_zero} instead of 0.0: {samples['zero']}"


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
            "Target Learning Objectives: (1) Given a flawed draft instructional goal, you will diagnose and replace instructor-centered phrasing, classroom activities, covert mental verbs, or multi-goal sprawl with one learner-centered, observable action verb targeting a single skill (LO 4.1a). (2) Given an instructional brief, you will align the objective's verb with the target KLI category (Fact, Skill, or Principle) and Revised Bloom cognitive process, and specify a task-authentic Condition (and Criterion where needed) rather than instructional history or grade proxies (LO 4.1b)."
        ],
    }

    welcome_common_tail = [
        "Study the 2 Core Rules & Worked Examples: A concise 5-minute guide to learner-centered observable verbs, KLI (Fact, Skill, Principle), Revised Bloom's Taxonomy, and Mager's ABCD method.",
        "Complete the 20-Minute AI Objective-Writing Arena: Practice diagnosing flawed goals and writing 1-sentence measurable objectives across realistic course domains. Every scenario reinforces the exact same two skills, so thoughtful clarity matters more than rushing through extra items. Your 20:00 timer pauses automatically while the AI tutor responds.",
        "Complete the Post-Quiz: Take a 10-question assessment (6 multiple-choice questions + 4 brief 1-sentence objective rewrites) with full question-by-question feedback and parallel retry forms. Scoring 80% or higher (8.0/10.0) and completing the Post-Course Survey unlocks your downloadable Course Completion Certificate.",
    ]

    pretraining_blocks = [
        {
            "kind": "paragraph",
            "text": (
                "Clear learning objectives anchor backward design: they tell learners what capability they are building "
                "and tell instructors what observable evidence an assessment must collect. Because internal Knowledge Components (KCs) "
                "cannot be seen directly inside a learner's mind, a well-written objective specifies an overt post-instruction behavior "
                "under clear task conditions."
            ),
        },
        {
            "kind": "concept_cards",
            "title": "Two Core Rules for Writing Measurable Learning Objectives",
            "cards": [
                {
                    "badge": "LO 1 (KC 4.1a)",
                    "title": "Formulate Learner-Centered, Observable, Single-Skill Behaviors",
                    "body": (
                        "Ask Robert Gagne's question: 'What will the learner be able to do AFTER instruction that they could not do before?' "
                        "(1) Make the learner the actor, never the instructor ('teach', 'provide', 'cover', 'expose students to') and never a classroom activity "
                        "('participate in a group discussion', 'watch a video', 'complete Worksheet 3'). "
                        "(2) Use an overt, observable action verb rather than covert states ('understand', 'learn', 'know', 'comprehend', 'appreciate', 'become aware of') or bare topic nouns. "
                        "(3) Scope each objective to one coherent KC rather than bundling 3-5 separate skills."
                    ),
                    "example": (
                        "Flawed: 'Teach Chinese vocabulary' or 'Students will understand osmosis in groups.' -> "
                        "Observable & Single-KC: 'Given an English word from Unit 1, students will recall the matching Mandarin word.'"
                    ),
                },
                {
                    "badge": "LO 2 (KC 4.1b)",
                    "title": "Align Verbs, Task Conditions & Criteria with Target KLI and Bloom Levels",
                    "body": (
                        "Swapping 'understand' for 'list' or 'define' accidentally downgrades problem-solving or conceptual goals into rote memorization! "
                        "(1) Match your verb to the intended KLI category (Fact, Skill, or Principle) and Revised Bloom cognitive process. "
                        "(2) State a task-authentic Condition ('Given an unfamiliar patient chart without notes...') rather than prior instruction ('After Lecture 3...'). "
                        "(3) When precision matters, state a meaningful performance Criterion/Degree ('with zero tense-contradiction errors') rather than arbitrary exam-score proxies ('score 80% on Quiz 2')."
                    ),
                    "example": (
                        "Note on ABCD: Audience (A) and Behavior (B) are essential in every objective; Condition (C) clarifies assessment context, "
                        "and Degree (D) should state a real task standard when needed rather than boilerplate '80% of the time' filler."
                    ),
                },
            ],
        },
        {
            "kind": "comparison_grid",
            "title": "Aligning KLI Knowledge Categories with Revised Bloom's Cognitive Processes (LO 4.1b)",
            "columns": ["KLI Category & Purpose", "Revised Bloom Alignment & Observable Verbs", "Classic Alignment Trap to Avoid"],
            "rows": [
                {
                    "label": "1. Facts (Constant Associations)",
                    "cells": [
                        "Bloom 1 (Remember): recall, recognize, identify, label specific terms, dates, or symbols.",
                        "Over-focusing on Fact recall when the real course goal is applying a procedure or explaining a causal principle.",
                    ],
                },
                {
                    "label": "2. Skills (Generalizable Procedures)",
                    "cells": [
                        "Bloom 3-6 (Apply, Analyze, Evaluate, Create): apply, calculate, classify, rewrite, debug, critique, design on novel inputs.",
                        "Downgrading a Skill goal ('apply circle area formula to word problems') into a Fact goal ('state the circle area formula').",
                    ],
                },
                {
                    "label": "3. Principles (Causal Sense-Making)",
                    "cells": [
                        "Bloom 2 & 4 (Understand Sub-Verbs & Analyze): explain why, predict how changing X affects Y, compare, infer, paraphrase, exemplify.",
                        "Writing Category 2's header word 'understand' directly in the objective instead of one of its 7 observable sub-verbs (explain, classify, infer, paraphrase, compare, summarize, exemplify).",
                    ],
                },
            ],
        },
        {
            "kind": "comparison_grid",
            "title": "Mager's ABCD Elements: Valid Specifications vs. Common Pitfalls",
            "columns": ["Element", "Valid Specification", "Common Pitfall"],
            "rows": [
                {
                    "label": "A - Audience (Who?)",
                    "cells": [
                        "Names the learners ('students', 'nursing trainees', 'analysts').",
                        "Targets the instructor ('Teach...', 'Provide examples...', 'Demonstrate to students...').",
                    ],
                },
                {
                    "label": "B - Behavior (What overt action?)",
                    "cells": [
                        "One observable action verb + specific object ('rewrite verbs in future tense', 'diagnose heuristic violations').",
                        "Covert verbs ('understand', 'appreciate', 'be familiar with'), classroom activities ('discuss in groups'), or 4-skill sprawl.",
                    ],
                },
                {
                    "label": "C - Condition (Under what task context?)",
                    "cells": [
                        "Inputs, representations, and tool constraints during assessment ('Given an unfamiliar ECG strip without notes...').",
                        "Instructional history ('After attending Lecture 4...', 'Upon reading Chapter 2...').",
                    ],
                },
                {
                    "label": "D - Degree / Criterion (How well?)",
                    "cells": [
                        "Direct task quality/scope standard when helpful ('with zero tense-contradiction errors', 'citing at least two clauses').",
                        "External grade proxies ('score 85% on the midterm') or circular adverbs ('accurately and effectively').",
                    ],
                },
            ],
        },
        {
            "kind": "reference_panel",
            "title": "Worked Subgoal Examples: Repairing Classic 05-823 Draft Goals",
            "mono": True,
            "lines": [
                "Example A - Draft: 'Understand the circle area formula.'",
                "  Subgoal 1 (LO 4.1a): 'Understand' is covert/unobservable -> needs an overt student verb.",
                "  Subgoal 2 (LO 4.1b): Choose verb & condition matching the intended KLI category:",
                "    * If KLI Fact:      'Without notes, students will recall the formula for the area of a circle.'",
                "    * If KLI Skill:     'Given circle word problems with radius or diameter, students will calculate circle area.'",
                "    * If KLI Principle: 'Given circle and triangle diagrams, students will explain how the circle area formula relates to triangle area.'",
                "",
                "Example B - Draft: 'After Grammar Module 2, students will learn future tense and score 80% on Quiz 2.'",
                "  Subgoal 1 (LO 4.1a): Replace covert 'learn' with overt 'rewrite'.",
                "  Subgoal 2 (LO 4.1b): Replace prior module & quiz-grade proxy with task Condition (C) and error Criterion (D):",
                "    * Clean 1-Sentence Objective: 'Given a sentence in past or present tense, students will rewrite the sentence in future tense with zero tense-contradiction errors.'",
                "",
                "Example C - Draft: 'Better self-regulated learning.'",
                "  Subgoal 1 (LO 4.1a): No verb and way too broad (dozens of KCs) -> isolate one observable strategy:",
                "    * Clean 1-Sentence Objective: 'When studying a worked example, students will write a self-explanation justifying how each step follows from the previous step.'",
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
                        "Welcome! In this practical module (adapted from CMU's 05-823 E-Learning Design Principles and Methods course), "
                        "you will learn how to evaluate and write clear, measurable learning objectives using the KLI framework, "
                        "Revised Bloom's Taxonomy, and Mager's ABCD method."
                    ),
                },
                learning_objectives_callout,
                {
                    "kind": "ordered_list",
                    "items": [
                        "Complete the 10-question Pre-Test: Answer 6 quick multiple-choice questions and write 4 single-sentence objective rewrites to capture your starting baseline (scores and item feedback are withheld on the Pre-Test).",
                        *welcome_common_tail,
                    ],
                },
                {
                    "kind": "callout",
                    "paragraphs": [
                        "Please work independently without external AI tools, search engines, or notes during assessments. Each open-ended item asks for just one concise sentence, so focusing on clarity builds fast mastery."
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
                        "Welcome! In this practical module (adapted from CMU's 05-823 E-Learning Design Principles and Methods course), "
                        "you will learn how to evaluate and write clear, measurable learning objectives using the KLI framework, "
                        "Revised Bloom's Taxonomy, and Mager's ABCD method."
                    ),
                },
                learning_objectives_callout,
                {
                    "kind": "ordered_list",
                    "items": [
                        "Complete the 10-question Pre-Test: Answer 6 quick multiple-choice questions and write 4 single-sentence objective rewrites to capture your starting baseline (scores and item feedback are withheld on the Pre-Test).",
                        *welcome_common_tail,
                    ],
                },
                {
                    "kind": "callout",
                    "paragraphs": [
                        "Please work independently without external AI tools, search engines, or notes during assessments. Each open-ended item asks for just one concise sentence, so focusing on clarity builds fast mastery."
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
                        "Answer these 10 baseline questions (6 multiple-choice questions and 4 brief 1-sentence objective rewrites) using your current intuition. "
                        "Scores and item explanations are withheld on the Pre-Test so you can approach the module fresh."
                    ),
                }
            ],
            "primaryAction": {
                "targetSlug": "how_lo_works",
                "label": "Continue to Core Principles & Examples",
                "trigger": "finish_pre_test",
            },
            "optionalAction": None,
            "optionalDrawer": None,
        },
        "how_lo_works": {
            "slug": "how_lo_works",
            "title": "Core Principles & Worked Examples: KLI, Bloom's Taxonomy, and ABCD",
            "routeKind": "pretraining",
            "containerLabel": "Conceptual Foundation",
            "blocks": pretraining_blocks,
            "primaryAction": {
                "targetSlug": "practice_arena",
                "label": "Enter 20-Minute Objective-Writing Arena",
                "description": "Practice diagnosing flawed goals and writing 1-sentence measurable objectives with interactive AI feedback.",
                "trigger": "enter_practice_arena",
            },
            "optionalAction": None,
            "optionalDrawer": None,
        },
        "practice_arena": {
            "slug": "practice_arena",
            "title": "Learning Objective Audit & Rewrite Arena",
            "routeKind": "primary_topic",
            "topicNumber": 1,
            "containerLabel": "Timed AI Objective Practice",
            "blocks": [
                {
                    "kind": "callout",
                    "paragraphs": [
                        "Depth over speed: Every scenario below practices the exact same two core skills in a new domain: (1) Learner-Centered, Observable, Single-Skill Behavior (LO 4.1a) and (2) Aligned KLI/Bloom Verb + Task-Authentic Condition & Criterion (LO 4.1b). Take a moment to write a crisp 1-sentence objective on each scenario rather than rushing through extra scenarios. Your 20:00 active timer pauses automatically whenever the AI tutor is generating feedback."
                    ],
                },
                {
                    "kind": "timed_ai_arena",
                    "arenaId": "lo_audit_arena_v1",
                    "durationSeconds": 1200,
                    "scenarioIds": [s["activityId"] for s in SCENARIOS],
                    "arenaConfig": ARENA_CONFIG,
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
                        "Complete this 10-question closed-book assessment (6 multiple-choice questions and 4 brief 1-sentence objective rewrites; "
                        "5.0 points on LO 4.1a and 5.0 points on LO 4.1b). Each 1-sentence rewrite is scored on a 0 / 0.5 / 1.0 rubric. "
                        "Score 80% (8.0/10.0) or higher on any attempt and complete the Post-Course Survey to earn your Course Completion Certificate."
                    ),
                }
            ],
            "primaryAction": None,
            "optionalAction": None,
            "optionalDrawer": None,
        },
    }


def main() -> None:
    leaf_kcs = [k for k, v in OBJECTIVES.items() if v["parentId"] is not None]
    assert leaf_kcs == FOCAL_KCS and len(leaf_kcs) <= MAX_KCS_FOR_20_MIN_ARENA, (
        f"20:00 arena may target at most {MAX_KCS_FOR_20_MIN_ARENA} focal KCs; got {leaf_kcs}"
    )

    activities: dict[str, dict] = {}
    seen_stems: set[str] = set()

    # 1. Build 12 isomorphic oli_ai_tutor scenarios (LO-P01..LO-P12)
    assert len(SCENARIOS) == 12
    cycle_1_kcs = set(SCENARIOS[0]["objectiveIds"])
    assert cycle_1_kcs == set(FOCAL_KCS), (
        f"Scenario 1 (LO-P01) must cover 100% of focal KCs {FOCAL_KCS}; got {cycle_1_kcs}"
    )

    kc_scenario_counts = Counter()
    for idx, sc in enumerate(SCENARIOS, start=1):
        aid = sc["activityId"]
        obj_ids = sc["objectiveIds"]
        assert obj_ids == FOCAL_KCS, (
            f"{aid} must be strictly isomorphic on {FOCAL_KCS}; got {obj_ids}"
        )
        crit_kcs = [c["kcId"] for c in sc["rubricCriteria"]]
        assert crit_kcs == FOCAL_KCS, (
            f"{aid} rubricCriteria must contain [KC_LO_4_1A, KC_LO_4_1B]; got {crit_kcs}"
        )
        norm_stem = re.sub(r"\s+", " ", sc["stem"]).strip().lower()
        assert norm_stem not in seen_stems, f"Duplicate stem in {aid}"
        seen_stems.add(norm_stem)
        for k in obj_ids:
            kc_scenario_counts[k] += 1
        activities[aid] = {
            "activityId": aid,
            "oliResourceId": f"lo_ai01_scenario_{idx:02d}",
            "title": sc["title"],
            "subtype": "oli_ai_tutor",
            "tutorFlag": "tutor",
            "domainBadge": sc["domainBadge"],
            "stem": sc["stem"],
            "maxSocraticTurns": 3,
            "rubricCriteria": sc["rubricCriteria"],
            "workedRedesign": sc["workedRedesign"],
            "objectiveIds": obj_ids,
            "kcLabels": [build_kc_label(k) for k in obj_ids],
        }

    # 2. Build 60 assessment items across Form_A..Form_F (6 MCQs + 4 Open-Ended per form)
    all_raw_items = QUIZ_ITEMS_AB + QUIZ_ITEMS_CD + QUIZ_ITEMS_EF
    assert len(all_raw_items) == 60, f"Expected 60 items, got {len(all_raw_items)}"

    by_form: dict[str, list[dict]] = {
        "Form_A": [],
        "Form_B": [],
        "Form_C": [],
        "Form_D": [],
        "Form_E": [],
        "Form_F": [],
    }
    for item in all_raw_items:
        assert item["kcId"] in cycle_1_kcs, (
            f"{item['activityId']} assesses {item['kcId']} outside Cycle-1 KCs {cycle_1_kcs}"
        )
        norm_stem = re.sub(r"\s+", " ", item["stem"]).strip().lower()
        assert norm_stem not in seen_stems, f"Duplicate stem detected on {item['activityId']}"
        seen_stems.add(norm_stem)
        by_form[item["formId"]].append(item)

    global_key_counts = Counter()
    longest_is_correct_count = 0
    compiled_forms: dict[str, list[str]] = {}

    for form_id, items in by_form.items():
        assert len(items) == 10, f"{form_id} must have 10 items"
        mcqs = [i for i in items if i["subtype"] == "oli_multiple_choice"]
        shorts = [i for i in items if i["subtype"] == "oli_short_answer"]
        assert len(mcqs) == 6 and len(shorts) == 4, (
            f"{form_id} must have 6 MCQs + 4 Open-Ended items; got {len(mcqs)} + {len(shorts)}"
        )
        assert items[:6] == mcqs and items[6:] == shorts, (
            f"{form_id} must place Q01..Q06 as MCQs followed by Q07..Q10 as Open-Ended items"
        )

        # Verify 3 MCQ + 2 OE per KC = 5.0 pts per KC
        for kc_id in FOCAL_KCS:
            kc_mcq_n = sum(1 for i in mcqs if i["kcId"] == kc_id)
            kc_oe_n = sum(1 for i in shorts if i["kcId"] == kc_id)
            assert kc_mcq_n == 3 and kc_oe_n == 2, (
                f"{form_id} {kc_id} must have 3 MCQs + 2 OE; got {kc_mcq_n} MCQs + {kc_oe_n} OE"
            )

        target_keys = TARGET_MCQ_KEYS[form_id]
        form_key_counts = Counter(target_keys)
        assert all(1 <= form_key_counts[ch] <= 2 for ch in ["a", "b", "c", "d"]), (
            f"{form_id} MCQ keys not balanced 1-2 per letter: {form_key_counts}"
        )

        ordered_ids: list[str] = []
        mcq_idx = 0
        for item in items:
            aid = item["activityId"]
            kc_id = item["kcId"]
            if item["subtype"] == "oli_multiple_choice":
                target_letter = target_keys[mcq_idx]
                mcq_idx += 1
                global_key_counts[target_letter] += 1
                choices = reorder_choices_for_target_key(item["choices"], target_letter)
                assert_mcq_quality_coach_invariants(aid, item["stem"], choices)

                correct_len = next(len(c["text"]) for c in choices if c["isCorrect"])
                distractor_max = max(len(c["text"]) for c in choices if not c["isCorrect"])
                if correct_len > distractor_max:
                    longest_is_correct_count += 1

                activities[aid] = {
                    "activityId": aid,
                    "oliResourceId": f"lo_{aid.lower().replace('-', '_')}",
                    "title": item["title"],
                    "subtype": "oli_multiple_choice",
                    "tutorFlag": "test",
                    "stem": item["stem"],
                    "choices": choices,
                    "explanation": item["explanation"],
                    "objectiveIds": [kc_id],
                    "kcLabels": [build_kc_label(kc_id)],
                }
            else:
                assert_short_answer_invariants(item)
                activities[aid] = {
                    "activityId": aid,
                    "oliResourceId": f"lo_{aid.lower().replace('-', '_')}",
                    "title": item["title"],
                    "subtype": "oli_short_answer",
                    "tutorFlag": "test",
                    "evaluationMode": "ai_rubric",
                    "stem": item["stem"],
                    "inputPlaceholder": item["inputPlaceholder"],
                    "minChars": item["minChars"],
                    "maxChars": item["maxChars"],
                    "maxPoints": item["maxPoints"],
                    "modelAnswer": item["modelAnswer"],
                    "rubricCriteria": item["rubricCriteria"],
                    "explanation": item["explanation"],
                    "objectiveIds": [kc_id],
                    "kcLabels": [build_kc_label(kc_id)],
                }
            ordered_ids.append(aid)

        # Verify strict KC alternation across Q01..Q10
        for i in range(len(ordered_ids) - 1):
            kc_curr = activities[ordered_ids[i]]["objectiveIds"][0]
            kc_next = activities[ordered_ids[i + 1]]["objectiveIds"][0]
            assert kc_curr != kc_next, (
                f"Adjacent KC collision in {form_id}: {ordered_ids[i]} & {ordered_ids[i+1]}"
            )

        compiled_forms[form_id] = ordered_ids

    assert dict(global_key_counts) == {"a": 9, "b": 9, "c": 9, "d": 9}, (
        f"Global 36-MCQ key distribution must be exact 9/9/9/9; got {dict(global_key_counts)}"
    )
    longest_ratio = longest_is_correct_count / 36.0
    assert longest_ratio <= 0.35, (
        f"Longest-option cueing failed: {longest_is_correct_count}/36 ({longest_ratio:.0%})"
    )

    pkg = {
        "packageId": "writing_los_v1",
        "version": "1.0.0",
        "compiledAt": "2026-12-03T18:10:00Z",
        "datasetName": "writing_learning_objectives_ai01_v1",
        "title": "Writing Measurable Learning Objectives: KLI, Bloom's Taxonomy, and ABCD",
        "practiceFeedbackMode": "end_of_question",
        "contactEmail": "gyadav@andrew.cmu.edu",
        "routes": {
            "early_worked": {
                "variantId": "early_worked",
                "label": "Condition A: Early Personalized Diagnosis + Worked Objective Rewrite",
                "entryPageSlug": "welcome_early_worked",
                "primarySequence": [
                    "welcome_early_worked",
                    "pre_test",
                    "how_lo_works",
                    "practice_arena",
                    "post_quiz",
                ],
            },
            "socratic": {
                "variantId": "socratic",
                "label": "Condition B: Multi-Turn Socratic Error Probing + Worked Objective Rewrite",
                "entryPageSlug": "welcome_socratic",
                "primarySequence": [
                    "welcome_socratic",
                    "pre_test",
                    "how_lo_works",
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
            {"formId": "Form_E", "label": "Form E", "activityIds": compiled_forms["Form_E"]},
            {"formId": "Form_F", "label": "Form F", "activityIds": compiled_forms["Form_F"]},
        ],
        "masteryThresholdPct": 80,
        "pages": build_pages(),
        "activities": activities,
    }

    serialized = json.dumps(pkg, indent=2, ensure_ascii=False) + "\n"
    assert "\u2014" not in serialized, "Found prohibited em-dash (\\u2014) in compiled package!"

    OUT_PATH.write_text(serialized, encoding="utf-8")
    print(
        f"Compiled {OUT_PATH.relative_to(ROOT)} (v1.0.0): "
        f"{len(SCENARIOS)} AI scenarios (KC coverage: {dict(kc_scenario_counts)}, 100% in LO-P01), "
        f"60 items across Form_A..Form_F (36 MCQs [keys={dict(global_key_counts)}, longest-key={longest_is_correct_count}/36={longest_ratio:.1%}] "
        f"+ 24 1-sentence Open-Ended [72/72 1.0/0.5/0.0 rubric checks passed]), 0 em-dashes."
    )


if __name__ == "__main__":
    main()
