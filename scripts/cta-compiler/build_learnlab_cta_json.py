#!/usr/bin/env python3
"""
Compiles lib/courses/theoretical-cta-v1.json (v1.2.0)
from the verified OLI-Theoretical-CTA-rebuilt-3topics-2026-11-22.zip package plus:
  - Dedicated Pre-Test (Form_A, 10 items, closed-book, no item feedback)
  - Mayer Pre-Training page ("What is Cognitive Task Analysis?") with visual concept cards & 2x2 contrast tables
  - 100% Narrated Passive Topic videos (zero silent synthetic slide cards) + structured context & takeaway cards + Option 2B 1-at-a-time Optional Practice carousel
  - Welcoming, novice-friendly Active Topic guided-practice path (100% conceptually equivalent to videos + T04 drag-and-drop ordering) + Option 2B Optional Video Review
  - Learner-friendly "Quiz" naming (5 unseen forms Form_B .. Form_F, 50 matched items), single Welcome integrity guideline, and 0 em-dashes across the entire package
"""

import hashlib
import json
import os
import re
import zipfile

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REBUILT_ZIP = os.path.join(SCRIPT_DIR, "OLI-Theoretical-CTA-rebuilt-3topics-2026-11-22.zip")
LEARNLAB_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "../.."))
OUT_JSON = os.path.join(LEARNLAB_ROOT, "lib/courses/theoretical-cta-v1.json")


def clean_copy(text: str) -> str:
    """Normalizes learner-facing text and eliminates all em-dashes (\u2014)."""
    if not text:
        return text
    out = text.replace("\ufeff", "")
    # Replace spaced em-dashes with clean colon or comma punctuation
    out = re.sub(r"\s*\u2014\s*", ": ", out)
    # Collapse any accidental double colons
    out = out.replace(": :", ":")
    return out.strip()


def extract_slate_text(nodes) -> str:
    if isinstance(nodes, dict):
        if "text" in nodes:
            return nodes["text"]
        if "content" in nodes:
            return extract_slate_text(nodes["content"])
        if "children" in nodes:
            return "".join(extract_slate_text(c) for c in nodes["children"])
        return ""
    if isinstance(nodes, list):
        parts = [extract_slate_text(c) for c in nodes]
        return "\n".join(p for p in parts if p != "")
    return ""


def deterministic_permutation(items: list, seed_str: str) -> list:
    scored = []
    for idx, item in enumerate(items):
        digest = hashlib.sha256(f"{seed_str}:{idx}".encode("utf-8")).hexdigest()
        scored.append((digest, idx, item))
    scored.sort(key=lambda x: x[0])
    return [x[2] for x in scored]


def build_kc_labels(obj_ids: list[str], obj_lookup: dict) -> list[str]:
    kc_labels = []
    for oid in obj_ids:
        if oid in obj_lookup:
            kc_labels.append(obj_lookup[oid]["title"])
            parent_id = obj_lookup[oid].get("parentId")
            if parent_id and parent_id in obj_lookup:
                parent_title = obj_lookup[parent_id]["title"]
                if parent_title not in kc_labels:
                    kc_labels.append(parent_title)
    return kc_labels


def parse_mcq_activity(act: dict, code: str, tutor_flag: str, obj_lookup: dict) -> dict:
    part = act["content"]["authoring"]["parts"][0]
    raw_choices = act["content"]["choices"]
    choice_text_map = {c["id"]: clean_copy(extract_slate_text(c["content"])) for c in raw_choices}

    corr_resp = [r for r in part["responses"] if r.get("correct")][0]
    corr_cid = re.match(r"input like \{(\d+)\}", corr_resp["rule"]).group(1)
    corr_fb = clean_copy(extract_slate_text(corr_resp["feedback"]))

    targeted_list = act["content"]["authoring"].get("targeted", [])
    targeted_map = {t[0][0]: t[1] for t in targeted_list}
    resp_by_id = {r["id"]: clean_copy(extract_slate_text(r["feedback"])) for r in part["responses"]}
    catchall_resps = [
        clean_copy(extract_slate_text(r["feedback"]))
        for r in part["responses"]
        if r["rule"] == "input like {.*}"
    ]
    catchall_fb = catchall_resps[0] if catchall_resps else "Not quite."

    choice_objs = []
    for c in raw_choices:
        cid = c["id"]
        if cid == corr_cid:
            fb = corr_fb
        elif cid in targeted_map:
            fb = resp_by_id[targeted_map[cid]]
        else:
            fb = catchall_fb
        choice_objs.append({
            "id": cid,
            "text": choice_text_map[cid],
            "isCorrect": cid == corr_cid,
            "feedback": fb,
        })

    # Deterministic balanced option order across all learners in both conditions
    correct_choice = [c for c in choice_objs if c["isCorrect"]][0]
    distractors = deterministic_permutation(
        [c for c in choice_objs if not c["isCorrect"]],
        f"cta-distractors:{code}",
    )
    slot_hash = int(hashlib.sha256(f"cta-key-slot:{code}".encode("utf-8")).hexdigest()[:8], 16)
    target_slot = slot_hash % len(choice_objs)
    ordered_choices = list(distractors)
    ordered_choices.insert(target_slot, correct_choice)

    explanation = clean_copy(extract_slate_text(part.get("explanation", {})))
    obj_ids = act.get("objectives", {}).get("1", [])

    return {
        "activityId": code,
        "oliResourceId": str(act["id"]),
        "title": clean_copy(act["title"]),
        "subtype": "oli_multiple_choice",
        "tutorFlag": tutor_flag,
        "stem": clean_copy(extract_slate_text(act["content"]["stem"])),
        "choices": ordered_choices,
        "explanation": explanation,
        "objectiveIds": obj_ids,
        "kcLabels": build_kc_labels(obj_ids, obj_lookup),
    }


def parse_ordering_activity(act: dict, code: str, obj_lookup: dict) -> dict:
    part = act["content"]["authoring"]["parts"][0]
    raw_choices = act["content"]["choices"]
    choice_text_map = {c["id"]: clean_copy(extract_slate_text(c["content"])) for c in raw_choices}
    correct_order = list(act["content"]["authoring"]["correct"][0])
    correct_resp_id = act["content"]["authoring"]["correct"][1]
    resp_by_id = {r["id"]: clean_copy(extract_slate_text(r["feedback"])) for r in part["responses"]}
    corr_fb = resp_by_id.get(correct_resp_id, "Correct.")
    catchall_fb = [
        clean_copy(extract_slate_text(r["feedback"]))
        for r in part["responses"]
        if r["rule"] == "input like {.*}"
    ][0]
    explanation = clean_copy(extract_slate_text(part.get("explanation", {})))

    base_items = [{"id": cid, "text": choice_text_map[cid]} for cid in correct_order]
    initial_order = deterministic_permutation(base_items, f"cta-ordering-init:{code}")
    if [x["id"] for x in initial_order] == correct_order:
        initial_order = initial_order[1:] + initial_order[:1]

    stem_text = clean_copy(extract_slate_text(act["content"]["stem"]))
    stem_text = stem_text.replace(
        "Select Submit to receive feedback.",
        "Select Check Sequence to receive feedback.",
    )

    obj_ids = act.get("objectives", {}).get("1", [])
    return {
        "activityId": code,
        "oliResourceId": str(act["id"]),
        "title": clean_copy(act["title"]),
        "subtype": "oli_ordering",
        "tutorFlag": "tutor",
        "stem": stem_text,
        "choices": initial_order,
        "correctOrderIds": correct_order,
        "correctFeedback": corr_fb,
        "incorrectFeedback": catchall_fb,
        "explanation": explanation,
        "objectiveIds": obj_ids,
        "kcLabels": build_kc_labels(obj_ids, obj_lookup),
    }


def author_form_f_activities(obj_lookup: dict) -> dict[str, dict]:
    """
    Authors 10 psychometrically matched Form_F items following the exact 10-slot blueprint:
      Slot 1: CTA-Q01F (880450 - KC01 / LO1)
      Slot 2: CTA-Q02F (880451 - KC02 / LO1)
      Slot 3: CTA-Q12F (880451 - KC02 / LO1)
      Slot 4: CTA-Q03F (880452 - KC03 / LO1)
      Slot 5: CTA-Q05F (880453 - LO2 / KC04)
      Slot 6: CTA-Q10F (880453 - LO2 / KC04)
      Slot 7: CTA-Q11F (880453 - LO2 / KC04)
      Slot 8: CTA-Q04F (880454 - LO3 / KC05)
      Slot 9: CTA-Q09F (880454 - LO3 / KC05)
      Slot 10: CTA-Q08F (880455 - LO4 / KC06)
    Uses balanced A/B/C target slots (4 A, 3 B, 3 C) and matched stem/option lengths.
    """
    raw_specs = [
        {
            "code": "CTA-Q01F",
            "oliResourceId": "899001",
            "title": "CTA-Q01F - Task endpoints for 24-hour clock conversion",
            "objectiveIds": ["880450"],
            "targetSlot": 1,  # B
            "stem": (
                "A task displays 17:30 on a 24-hour clock along with a conversion rule and asks "
                "the learner to state “5:30 PM.” The learner already reads two-digit numerals. "
                "Which start-to-goal description fits the assigned performance?"
            ),
            "correct": {
                "text": "24-hour time and conversion rule supplied → 12-hour time stated",
                "feedback": (
                    "Correct. The model begins with the given display and rule and ends with the "
                    "requested spoken time. Task endpoints represent one performance rather than entering prerequisites."
                ),
            },
            "distractors": [
                {
                    "text": "Twelve subtracted from the hour value → 12-hour time stated",
                    "why_wrong": "Having twelve already subtracted starts at an intermediate step after reading the display.",
                },
                {
                    "text": "Two-digit numeral reading mastered → 12-hour clock conversion learned",
                    "why_wrong": "Moving from numeral reading to learned clock conversion describes instructional growth over time.",
                },
            ],
            "explanation_core": "The model begins with the given display and rule and ends with the requested spoken time.",
        },
        {
            "code": "CTA-Q02F",
            "oliResourceId": "899002",
            "title": "CTA-Q02F - Unpack coordinate mapping in seating lookup",
            "objectiveIds": ["880451"],
            "targetSlot": 0,  # A
            "stem": (
                "A seating-chart model says: read the ticket code → locate the matching seat → "
                "mark the chart. Entering learners can read printed characters and mark a located "
                "cell, but cannot translate a two-part ticket code into row and column coordinates. "
                "Which transition needs unpacking?"
            ),
            "correct": {
                "text": "Mapping the ticket code’s parts onto row and column coordinates",
                "feedback": (
                    "Correct. This unpacks the unmastered bridge between reading the printed code "
                    "and locating the target cell on the chart."
                ),
            },
            "distractors": [
                {
                    "text": "Reading the printed characters shown on the supplied ticket",
                    "why_wrong": "Entering learners already read the printed characters before interpreting coordinates.",
                },
                {
                    "text": "Marking the located seat cell on the supplied chart",
                    "why_wrong": "Learners already mark a cell accurately once its row and column are identified.",
                },
            ],
            "explanation_core": "This unpacks the unmastered bridge between reading the printed code and locating the target cell on the chart.",
        },
        {
            "code": "CTA-Q12F",
            "oliResourceId": "899012",
            "title": "CTA-Q12F - Insert intermediate dose total in milliliters",
            "objectiveIds": ["880451"],
            "targetSlot": 2,  # C
            "stem": (
                "A dosing task asks learners to pick a measuring cup that holds a combined liquid "
                "prescription. Learners can compare listed cup capacities in milliliters once a "
                "total is given, but cannot yet convert spoonful counts into milliliters and add "
                "them. A CTA jumps from reading the prescription to picking a cup. Which "
                "intermediate achievement should it add?"
            ),
            "correct": {
                "text": "Combined prescription volume derived in milliliters from the stated doses",
                "feedback": (
                    "Correct. Deriving the total volume in milliliters supplies the representation "
                    "needed by the comparison skill learners already have."
                ),
            },
            "distractors": [
                {
                    "text": "The learner’s comparison of listed milliliter capacities practiced again",
                    "why_wrong": "Repeating comparisons of already-listed capacities skips forming the missing milliliter total.",
                },
                {
                    "text": "The chosen measuring cup checked again against the printed label",
                    "why_wrong": "Checking the label afterward occurs too late to supply the missing unit conversion.",
                },
            ],
            "explanation_core": "Deriving the total volume in milliliters supplies the representation needed by the comparison skill learners already have.",
        },
        {
            "code": "CTA-Q03F",
            "oliResourceId": "899003",
            "title": "CTA-Q03F - Repair IF-THEN temperature boundary for lab storage",
            "objectiveIds": ["880452"],
            "targetSlot": 1,  # B
            "stem": (
                "A lab convention places samples at or below 4 °C into cold storage and warmer "
                "samples onto an ambient rack. A proposed rule says, “IF a sample’s temperature is "
                "recorded, THEN place it in cold storage.” It misroutes warmer samples. Which "
                "condition repairs that action?"
            ),
            "correct": {
                "text": "IF a sample’s temperature is recorded and is at most 4 °C",
                "feedback": (
                    "Correct. Adding the 4 °C threshold restricts cold storage to samples that meet "
                    "the convention’s boundary condition."
                ),
            },
            "distractors": [
                {
                    "text": "IF a sample’s temperature is recorded with a calibrated digital probe",
                    "why_wrong": "A calibrated probe can still record temperatures above 4 °C, leaving warmer samples misrouted.",
                },
                {
                    "text": "IF a sample’s temperature is recorded and cold-storage space remains",
                    "why_wrong": "Available cold-storage space still triggers placing warmer samples into cold storage.",
                },
            ],
            "explanation_core": "Adding the 4 °C threshold restricts cold storage to samples that meet the convention’s boundary condition.",
        },
        {
            "code": "CTA-Q05F",
            "oliResourceId": "899005",
            "title": "CTA-Q05F - Match verbal trace segment to temperature-gap subgoal",
            "objectiveIds": ["880453"],
            "targetSlot": 0,  # A
            "stem": (
                "A thermostat model separates reading a room log, deriving the gap from a 21 °C "
                "target, and choosing a dial setting. A verbal record says, “The room is at 18 "
                "degrees, so it sits 3 degrees below the 21-degree target.” Which modeled subgoal "
                "is directly supported?"
            ),
            "correct": {
                "text": "Deriving the temperature difference between the current reading and target",
                "feedback": (
                    "Correct. The speaker explicitly computes how far the 18 °C reading falls below "
                    "the 21 °C target, directly supporting that subgoal."
                ),
            },
            "distractors": [
                {
                    "text": "Choosing the new dial setting from the derived temperature difference",
                    "why_wrong": "This excerpt stops at the 3-degree difference without selecting a dial adjustment.",
                },
                {
                    "text": "Defining the meaning of the degree symbols printed on the log",
                    "why_wrong": "Using the recorded numbers to find a gap differs from defining scale notation.",
                },
            ],
            "explanation_core": "The speaker explicitly computes how far the 18 °C reading falls below the 21 °C target, directly supporting that subgoal.",
        },
        {
            "code": "CTA-Q10F",
            "oliResourceId": "899010",
            "title": "CTA-Q10F - Select process evidence distinguishing two currency routes",
            "objectiveIds": ["880453"],
            "targetSlot": 2,  # C
            "stem": (
                "For a currency task, Model R converts yen to euros and then euros to dollars. "
                "Model S converts yen directly to dollars with a single combined rate. Both yield "
                "the same final dollar amount. Which observation most directly distinguishes Model "
                "R from Model S?"
            ),
            "correct": {
                "text": "Recorded scratch work showing whether an intermediate euro figure appears",
                "feedback": (
                    "Correct. Intermediate work exposes whether the performer formed the euro "
                    "representation predicted only by Model R."
                ),
            },
            "distractors": [
                {
                    "text": "The reported dollar total compared against the official answer key",
                    "why_wrong": "Both routes produce the exact same final dollar amount when executed accurately.",
                },
                {
                    "text": "The performer’s self-rated ease after reporting the final dollar amount",
                    "why_wrong": "A post-task ease rating does not reveal whether an intermediate euro step occurred.",
                },
            ],
            "explanation_core": "Intermediate work exposes whether the performer formed the euro representation predicted only by Model R.",
        },
        {
            "code": "CTA-Q11F",
            "oliResourceId": "899011",
            "title": "CTA-Q11F - Judge omitted compatibility check in short trace",
            "objectiveIds": ["880453"],
            "targetSlot": 0,  # A
            "stem": (
                "A room-booking model includes checking projector compatibility before confirming "
                "a room. A short trace names an open room and confirms it, with no mention of the "
                "projector. The chosen room happens to match the presenter’s cable. No other "
                "evidence is available. What judgment about the check is warranted?"
            ),
            "correct": {
                "text": "Treat its use as uncertain because the check is unobserved",
                "feedback": (
                    "Correct. Silence in a single brief trace neither confirms silent checking nor "
                    "proves that the step was skipped."
                ),
            },
            "distractors": [
                {
                    "text": "Confirm its use because the selected room fits the cable",
                    "why_wrong": "A compatible outcome can occur by chance without proving the check was performed.",
                },
                {
                    "text": "Remove it from the model because the trace omits mentioning it",
                    "why_wrong": "People often omit rapid or tacit checks aloud, so one silent trace cannot falsify it.",
                },
            ],
            "explanation_core": "Silence in a single brief trace neither confirms silent checking nor proves that the step was skipped.",
        },
        {
            "code": "CTA-Q04F",
            "oliResourceId": "899004",
            "title": "CTA-Q04F - Derive conditional difficulty prediction for energy schedule",
            "objectiveIds": ["880454"],
            "targetSlot": 1,  # B
            "stem": (
                "A model for evaluating a heating-schedule story first extracts active runtime "
                "hours and then multiplies by the kilowatt rate. A supplied runtime summary "
                "requires only that same multiplication. Assume equal shared difficulty and "
                "positive demands for extraction. Before data are collected, which prediction follows?"
            ),
            "correct": {
                "text": "The schedule story should be harder because its route adds extraction",
                "feedback": (
                    "Correct. Holding the shared multiplication equal, the extra required extraction "
                    "step predicts greater difficulty for the schedule story."
                ),
            },
            "distractors": [
                {
                    "text": "The supplied summary should be harder because it omits narrative cues",
                    "why_wrong": "Assuming narrative cues help introduces an unstated assumption outside the stipulated model.",
                },
                {
                    "text": "Both tasks should be equal because both produce one energy number",
                    "why_wrong": "Producing the same kind of final output does not cancel out extra upstream processing.",
                },
            ],
            "explanation_core": "Holding the shared multiplication equal, the extra required extraction step predicts greater difficulty for the schedule story.",
        },
        {
            "code": "CTA-Q09F",
            "oliResourceId": "899009",
            "title": "CTA-Q09F - Select model revision for shift-swap accuracy reversal",
            "objectiveIds": ["880454"],
            "targetSlot": 2,  # C
            "stem": (
                "A model says a shift-swap message must first become a roster-table row before a "
                "lookup identifies open coverage. A ready-made row needs only that same lookup. "
                "Assume equal lookup difficulty and positive demands for required conversion. "
                "Results are 78% correct for messages and 59% for ready-made rows, with only final "
                "answers recorded. Which revision accommodates this reversal?"
            ),
            "correct": {
                "text": "Allow a direct route from the swap message to the answer",
                "feedback": (
                    "Correct. Permitting an alternative route that bypasses table conversion can "
                    "account for higher message accuracy while keeping shared-step assumptions intact."
                ),
            },
            "distractors": [
                {
                    "text": "Add an extra formatting step from the message before the lookup",
                    "why_wrong": "Adding another required step to the message route still predicts lower accuracy on messages.",
                },
                {
                    "text": "Add a shared verification check after either route produces its answer",
                    "why_wrong": "An equal check added to both tasks preserves the original predicted ordering.",
                },
            ],
            "explanation_core": "Permitting an alternative route that bypasses table conversion can account for higher message accuracy while keeping shared-step assumptions intact.",
        },
        {
            "code": "CTA-Q08F",
            "oliResourceId": "899008",
            "title": "CTA-Q08F - Target instruction at double-sided sheet conversion bottleneck",
            "objectiveIds": ["880455"],
            "targetSlot": 0,  # A
            "stem": (
                "A printing-cost model converts document page counts into double-sided sheet counts "
                "before multiplying by the per-sheet price. Work records show accurate "
                "multiplication once a sheet count is chosen, but learners enter the raw page count "
                "directly as the sheet count. Which practice targets that difficulty?"
            ),
            "correct": {
                "text": "Derive double-sided sheet counts from stated page counts before multiplying",
                "feedback": (
                    "Correct. This directly elicits the unmastered mapping from pages to physical "
                    "sheets rather than bypassing it."
                ),
            },
            "distractors": [
                {
                    "text": "Repeat per-sheet cost multiplication with the sheet count already supplied",
                    "why_wrong": "Supplying the sheet count bypasses the exact mapping step where learners err.",
                },
                {
                    "text": "Round completed printing totals to two decimal places after multiplying",
                    "why_wrong": "Rounding practices a downstream formatting step rather than the page-to-sheet bottleneck.",
                },
            ],
            "explanation_core": "This directly elicits the unmastered mapping from pages to physical sheets rather than bypassing it.",
        },
    ]

    authored = {}
    for idx, spec in enumerate(raw_specs, start=1):
        code = spec["code"]
        corr_text = clean_copy(spec["correct"]["text"])
        corr_choice = {
            "id": f"990{idx:02d}1",
            "text": corr_text,
            "isCorrect": True,
            "feedback": clean_copy(spec["correct"]["feedback"]),
        }
        dis_choices = []
        alt_lines = []
        for d_idx, d in enumerate(spec["distractors"], start=2):
            d_text = clean_copy(d["text"])
            d_why = clean_copy(d["why_wrong"])
            dis_choices.append({
                "id": f"990{idx:02d}{d_idx}",
                "text": d_text,
                "isCorrect": False,
                "feedback": f'Not quite. {d_why} The correct answer is "{corr_text}" because it directly satisfies the modeled criterion.',
            })
            alt_lines.append(f'Alternative "{d_text}": {d_why}')

        ordered = list(dis_choices)
        ordered.insert(spec["targetSlot"], corr_choice)
        explanation = (
            f"Correct answer: {corr_text}\n\n"
            f"{clean_copy(spec['explanation_core'])}\n\n"
            + "\n".join(alt_lines)
        )
        authored[code] = {
            "activityId": code,
            "oliResourceId": spec["oliResourceId"],
            "title": clean_copy(spec["title"]),
            "subtype": "oli_multiple_choice",
            "tutorFlag": "test",
            "stem": clean_copy(spec["stem"]),
            "choices": ordered,
            "explanation": explanation,
            "objectiveIds": spec["objectiveIds"],
            "kcLabels": build_kc_labels(spec["objectiveIds"], obj_lookup),
        }
    return authored


GOLF_TABLE_GRID = {
    "kind": "comparison_grid",
    "title": "Worked Example Table: Fields Supplied to the Solver (Top 30 Players per Tour)",
    "columns": ["Column Name", "What It Records", "Variable Type & Sample Entry"],
    "rows": [
        {
            "label": "money",
            "cells": [
                "Annual prize money won by that player last year",
                "Numerical amount (for example, $1,420,000)",
            ],
        },
        {
            "label": "tour",
            "cells": [
                "Which age-based tour the player competes in (1 = Regular under 51, 2 = Senior 51+)",
                "Group category (1 or 2)",
            ],
        },
        {
            "label": "rank",
            "cells": [
                "Player's standing inside their own tour (numbered 1 to 30 in each tour)",
                "Within-tour position (#1 to #30)",
            ],
        },
    ],
}

SEVEN_SUBGOAL_PANEL = {
    "kind": "reference_panel",
    "title": "Seven-subgoal model",
    "lines": [
        "1. Translate the question into statistical terms",
        "2. Identify relevant variables",
        "3. Characterize the problem (including variable types)",
        "4. Select an appropriate analysis",
        "5. Conduct the analysis",
        "6. Interpret the results",
        "7. Evaluate the evidence relative to the question",
    ],
    "mono": False,
}

THINK_ALOUD_PANEL = {
    "kind": "reference_panel",
    "title": "Unannotated think-aloud record",
    "lines": [
        "1. Oh, okay.",
        "2. So we need to, he wants to know whether there is a",
        "3. difference in the amount of prize money, the amount of",
        "4. money won by players in the two tours.",
        "5. So, I think this is the prize money, uh, money contains the",
        "6. prize money won by each of these players.",
        "7. Tour indicates which tour the player competes in.",
        "8. Well, you don't really need rank, in order to solve this, right?",
        "9. Cause like, well, I don't know.",
        "10. Um... I'm gonna do a boxplot... ...",
        "11. [Subject uses statistics package to make a boxplot]",
        "12. oh, cool (laugh)- I did it.",
        "13. All right, uh, so just looking at the average.",
        "14. It looks like the people in the senior tour get less money.",
        "15. Um, and there's a lot less variation in the amount of money",
        "16. that, like all the prizes.",
        "17. A couple little outliers in each which means like, I don't",
        "18. know, like some people won, like a lot of money at a time...",
    ],
    "mono": True,
}


def build_topic_practice_blocks(topic_num: int, suffix: str = "") -> list[dict]:
    """
    Builds welcoming, novice-friendly, conceptually complete guided-practice blocks
    for Topic 1, Topic 2, and Topic 3 (matching Ken Koedinger's narrated videos 1-to-1).
    """
    aid = lambda base: f"{base}{suffix}"

    if topic_num == 1:
        return [
            {
                "kind": "callout",
                "paragraphs": [
                    "How to approach Topic 1: Here you will build a step-by-step theoretical CTA for a concrete comparison question. You do not need any background in golf or statistics, and you will not perform any calculations. Simply step into a task analyst's shoes to notice what information a solver starts with and which thinking steps connect the question to a well-supported answer."
                ],
            },
            {
                "kind": "section_heading",
                "text": "Step 1: Choose a particular task",
            },
            {
                "kind": "paragraph",
                "text": "A theoretical CTA always starts with one concrete task a person could actually sit down and carry out, rather than a broad subject area. For example, 'second-language learning' is a broad domain, whereas translating 'My favorite teacher was great at lecturing' into Mandarin is a particular task. Similarly, in Marsha Lovett's data-analysis study, instead of analyzing 'statistics' in general, we give a student one specific problem: a friend shares annual prize-money records for the top 30 golfers on the Regular Tour (under age 51) and the top 30 golfers on the Senior Tour (age 51 and older) and asks whether annual prize money differs between the two tours.",
            },
            GOLF_TABLE_GRID,
            {"kind": "activity", "activityId": aid("T01")},
            {
                "kind": "section_heading",
                "text": "Step 2: Define the task's starting point and goal",
            },
            {
                "kind": "paragraph",
                "text": "Once you have a specific task, describe its initial state (the exact materials and question in front of the solver before any work begins) and its goal state (what a complete, well-justified solution looks like at the end). Keep task states distinct from learning progress: moving from 'low confidence with graphs' to 'greater confidence' describes a student's growth over time, not the start and finish of a single problem.",
            },
            {"kind": "activity", "activityId": aid("T02a")},
            {"kind": "activity", "activityId": aid("T02b")},
            {
                "kind": "section_heading",
                "text": "Step 3: Unpack hidden transitions for entering novices",
            },
            {
                "kind": "paragraph",
                "text": "Between the initial state and the goal state sits the thinking we need to uncover. In progressive refinement, we break down any transition that entering beginners cannot yet bridge on their own into smaller subgoals. In the tour comparison, a student first notices that money and tour matter while rank can be set aside. Before picking a valid graph, however, an entering student needs an explicit intermediate step: recognizing that money is a numerical amount while tour is a group category. The same unpacking logic applies in other domains, such as helping beginning algebra students represent how hourly pay and fixed tips combine into total earnings before asking them to write a symbolic equation.",
            },
            {"kind": "activity", "activityId": aid("T03a")},
            {"kind": "activity", "activityId": aid("T03b")},
            {
                "kind": "section_heading",
                "text": "Step 4: Assemble a proposed seven-subgoal sequence",
            },
            {
                "kind": "paragraph",
                "text": "By unpacking the tour-comparison task to a grain size appropriate for entering students, Marsha Lovett proposed seven subgoals moving from restating the everyday question in statistical terms, picking the relevant columns, and characterizing variable types, through choosing and running an analysis, interpreting the display, and evaluating how strongly the evidence answers the question. Arrange the seven cards below into that start-to-finish flow.",
            },
            {"kind": "activity", "activityId": aid("T04")},
            {
                "kind": "section_heading",
                "text": "Step 5: Express an IF-THEN rule with accurate boundaries",
            },
            {
                "kind": "callout",
                "paragraphs": [
                    "How IF-THEN rules model procedural steps: Inspired by ACT-R cognitive theory, an IF-THEN production rule pairs the current goal and cue (IF...) with the next mental step or action (THEN...), even when experts carry out that rule tacitly in their heads.",
                    "Rule-boundary check: An IF-THEN rule needs the specific boundary condition that prevents its action from firing in look-alike cases. For instance, 'IF relevant variables are identified, THEN compare groups with a boxplot' is overbroad because two numerical variables (such as player age and prize money) would also trigger a boxplot. Narrowing the condition to 'IF relevant variables are identified and one names groups while the other records numerical amounts, THEN compare distributions with a boxplot' repairs the boundary, whereas checking variable types first sets up that choice cleanly.",
                ],
            },
            {"kind": "activity", "activityId": aid("T05")},
        ]

    if topic_num == 2:
        return [
            {
                "kind": "callout",
                "paragraphs": [
                    "Bringing theoretical and empirical CTA together: Once you propose a theoretical task model, you can test it with a think-aloud protocol by asking a learner to say everything they are thinking while working on the task as an observer notes their spoken words and software actions.",
                    "Tour comparison reminder: The student below is answering the same question from Topic 1 (whether annual prize money differs between the Regular Tour and Senior Tour, given money, tour, and rank for the top 30 players in each tour).",
                ],
            },
            {
                "kind": "section_heading",
                "text": "Step 1: Match think-aloud excerpts to modeled subgoals",
            },
            {
                "kind": "paragraph",
                "text": "Compare what this novice student says and does against Lovett's seven-subgoal model. Lines 2 to 4 ('he wants to know whether there is a difference in the amount of prize money won by players in the two tours') give a worked anchor for Subgoal 1 (translating the question). Use the reference panels below as you trace which subgoals appear in lines 5 to 18 and which modeled steps never appear aloud.",
            },
            SEVEN_SUBGOAL_PANEL,
            THINK_ALOUD_PANEL,
            {"kind": "activity", "activityId": aid("T06a")},
            {"kind": "activity", "activityId": aid("T06b")},
            {"kind": "activity", "activityId": aid("T06c")},
            {"kind": "activity", "activityId": aid("T06d")},
            {"kind": "activity", "activityId": aid("T06e")},
            {"kind": "activity", "activityId": aid("T06f")},
            {
                "kind": "section_heading",
                "text": "Step 2: Keep inferences within what a single trace supports",
            },
            {
                "kind": "callout",
                "paragraphs": [
                    "Interpreting omissions carefully: Across multiple think-aloud protocols, Lovett found that experts verbalized all seven subgoals, whereas novices rarely verbalized characterizing variable types (Subgoal 3) or evaluating how well the evidence answers the question (Subgoal 7). Recurring omissions across several learners highlight candidate bottlenecks for instruction.",
                    "Why caution matters on any single short trace: Procedural knowledge is often rapid or tacit, and a student can also land on a working graph by luck. In one brief think-aloud excerpt, silence about a step means the record offers limited explicit support for that step: it neither proves the student performed it silently nor proves a permanent deficit in the student's knowledge.",
                ],
            },
            {"kind": "activity", "activityId": aid("T07")},
        ]

    # Topic 3
    return [
        {
            "kind": "callout",
            "paragraphs": [
                "Why build a theoretical CTA before collecting data? As Louis Pasteur noted, 'accidents happen to the prepared mind,' and Herbert Simon added that scientists discover insights when clear expectations meet a surprising result. Specifying a task model ahead of time lets you derive testable predictions about what will be easy or hard, so unexpected learner data reveal how novices actually think."
            ],
        },
        {
            "kind": "section_heading",
            "text": "Step 1: Prepare a testable expectation before observing learners",
        },
        {"kind": "activity", "activityId": aid("T08")},
        {
            "kind": "section_heading",
            "text": "Step 2: Model the equation-mediated route for a story problem",
        },
        {
            "kind": "paragraph",
            "text": "Consider a concrete beginning-algebra story problem studied by Koedinger and Nathan: 'As a waiter, Ted earns $6 per hour. One night he received $66 in tips and earned $81.90 in total. How many hours did Ted work?' The starting state supplies the story, quantities ($6 per hour, $66 tips, $81.90 total), and question; the goal state is a justified answer in hours (2.65 hours). Many educators initially propose a four-state equation route: Story problem -> Symbolic equation (6h + 66 = 81.90) -> Solved unknown (h = 2.65) -> Interpreted answer with units (2.65 hours).",
        },
        {"kind": "activity", "activityId": aid("T09a")},
        {"kind": "activity", "activityId": aid("T09b")},
        {
            "kind": "section_heading",
            "text": "Step 3: Derive a conditional difficulty prediction",
        },
        {
            "kind": "callout",
            "paragraphs": [
                "Three assumptions behind a difficulty prediction: Under the four-state equation model, solving the bare equation 6h + 66 = 81.90 requires only moving from the equation to h = 2.65, whereas the story problem requires translating the story into 6h + 66 = 81.90, solving it, and attaching units. Predicting that the story problem will be harder relies on three explicit assumptions: (1) the shared equation-solving step is equally difficult in both tasks, (2) solvers must pass through that equation route without an easier shortcut, and (3) the extra translation steps add positive cognitive demand."
            ],
        },
        {"kind": "activity", "activityId": aid("T10")},
        {
            "kind": "section_heading",
            "text": "Step 4: Revise the model when student performance reverses the prediction",
        },
        {
            "kind": "paragraph",
            "text": "When Koedinger and Nathan tested beginning algebra students on matched versions of the exact same quantitative relationship, the results produced a striking surprise: students scored 70% correct on story problems, 61% correct on word-equation problems ('a number multiplied by 6, then increased by 66, gives 81.90'), and only 42% correct on symbolic equations (6h + 66 = 81.90). Because learners succeeded far more often on stories than on symbolic equations, mandatory equation translation cannot be the only route learners use.",
        },
        {"kind": "activity", "activityId": aid("T11")},
        {
            "kind": "section_heading",
            "text": "Step 5: Unpack the informal arithmetic route and target bottlenecks",
        },
        {
            "kind": "callout",
            "paragraphs": [
                "Revised arithmetic route: Beginners often reason directly with the story quantities without writing 6h + 66 = 81.90: Story ($81.90 total, $66 tips, $6/hr) -> Subtract fixed tips to isolate hourly wages ($81.90 - $66 = $15.90) -> Divide hourly wages by the hourly rate ($15.90 / $6 = 2.65) -> State and check 2.65 hours.",
                "Instructional & evidence implications: (1) An IF-THEN rule for the first step cues isolating wages whenever total pay mixes fixed tips and hourly wages. (2) If work records show learners struggling on that step, targeted practice should ask learners to identify and separate the wage portion themselves rather than supplying the separated wage amount. (3) Because both the equation route and the arithmetic route produce '2.65 hours,' final answers or confidence ratings cannot tell them apart; you must inspect learners' written solution steps.",
            ],
        },
        {"kind": "activity", "activityId": aid("T12a")},
        {"kind": "activity", "activityId": aid("T12b")},
        {"kind": "activity", "activityId": aid("T12c")},
        {"kind": "activity", "activityId": aid("T12d")},
    ]


def build_carousel_cards(flat_blocks: list[dict]) -> list[dict]:
    """
    Converts a Topic practice block list into self-contained 1-at-a-time carousel cards
    for Passive Emphasis Optional Practice.
    """
    cards = []
    current_heading = ""
    pending_before_heading = []
    section_context = []
    saw_activity_in_section = False

    for b in flat_blocks:
        kind = b["kind"]
        if kind == "section_heading":
            current_heading = b["text"]
            section_context = list(pending_before_heading)
            pending_before_heading = []
            saw_activity_in_section = False
        elif kind == "activity":
            cards.append({
                "activityId": b["activityId"],
                "sectionHeading": current_heading,
                "contextBlocks": list(section_context),
            })
            saw_activity_in_section = True
        else:
            if saw_activity_in_section:
                pending_before_heading.append(b)
            else:
                section_context.append(b)

    return cards


def main():
    with zipfile.ZipFile(REBUILT_ZIP) as z:
        oli = {
            fn[:-5]: json.loads(z.read(fn))
            for fn in sorted(z.namelist())
            if fn.endswith(".json") and not fn.startswith("_")
        }

    # 1. Objectives & KCs (keep exact titles for DataShop skill allowlist parity, check zero em-dashes)
    objectives = {
        "879108": {"id": "879108", "code": "LO1", "title": clean_copy(oli["879108"]["title"]), "parentId": None},
        "880450": {"id": "880450", "code": "KC01", "title": clean_copy(oli["880450"]["title"]), "parentId": "879108"},
        "880451": {"id": "880451", "code": "KC02", "title": clean_copy(oli["880451"]["title"]), "parentId": "879108"},
        "880452": {"id": "880452", "code": "KC03", "title": clean_copy(oli["880452"]["title"]), "parentId": "879108"},
        "880453": {"id": "880453", "code": "LO2_KC04", "title": clean_copy(oli["880453"]["title"]), "parentId": None},
        "880454": {"id": "880454", "code": "LO3_KC05", "title": clean_copy(oli["880454"]["title"]), "parentId": None},
        "880455": {"id": "880455", "code": "LO4_KC06", "title": clean_copy(oli["880455"]["title"]), "parentId": None},
    }

    # 2. Topic Practice Activities (Active Default T01..T12d + Passive Optional T01_opt..T12d_opt)
    activities = {}
    for orig_num in range(879170, 879193):
        base_code = oli[str(orig_num)]["title"].strip()  # T01 .. T12d (23 items)
        act_def_id = str(orig_num + 13000)  # 892170..892192
        act_opt_id = str(orig_num + 12000)  # 891170..891192

        for rid, code in [(act_def_id, base_code), (act_opt_id, f"{base_code}_opt")]:
            raw = oli[rid]
            if raw["subType"] == "oli_ordering":
                activities[code] = parse_ordering_activity(raw, code, objectives)
            else:
                activities[code] = parse_mcq_activity(raw, code, "tutor", objectives)

    # 3. 50 OLI Banked Assessment Items (Forms A..E) + 10 Authored Matched Items (Form F) = 60 Test Items
    bank_by_code = {}
    for k, v in sorted(oli.items()):
        if v.get("type") == "Activity" and v.get("scope") == "banked":
            code = v["title"].split(" - ")[0].strip()  # CTA-Q01A .. CTA-Q12E
            activities[code] = parse_mcq_activity(v, code, "test", objectives)
            bank_by_code[code] = code

    assert len(bank_by_code) == 50, f"Expected 50 OLI bank items, got {len(bank_by_code)}"

    form_f_items = author_form_f_activities(objectives)
    assert len(form_f_items) == 10
    activities.update(form_f_items)

    # 4. Assessment Blueprint: Pre-Test = Form_A; Quiz Pool = [Form_B, Form_C, Form_D, Form_E, Form_F]
    target_order = [
        "CTA-Q01", "CTA-Q02", "CTA-Q12", "CTA-Q03",
        "CTA-Q05", "CTA-Q10", "CTA-Q11",
        "CTA-Q04", "CTA-Q09",
        "CTA-Q08",
    ]

    all_forms = {}
    for letter in ("A", "B", "C", "D", "E", "F"):
        form_items = [f"{t}{letter}" for t in target_order]
        for ic in form_items:
            assert ic in activities, f"Missing {ic}"
        all_forms[letter] = {
            "formId": f"Form_{letter}",
            "label": f"Form {letter}",
            "activityIds": form_items,
        }

    pre_test_form = all_forms["A"]
    post_quiz_forms = [all_forms[l] for l in ("B", "C", "D", "E", "F")]

    # 5. Build Pages Graph (100% Narrated Videos + Mayer Pre-Training + Welcoming Equivalent Active Practice)
    topic_meta = {
        1: {
            "shortTitle": "Topic 1: Build a Task Model",
            "videoPath": "/courses/theoretical-cta-v1/media/topic1.mp4",
            "vttPath": "/courses/theoretical-cta-v1/media/topic1.en.vtt",
            "durationLabel": "4 min 20 sec",
            "preVideoBlocks": [
                {
                    "kind": "paragraph",
                    "text": "Watch this narrated Topic 1 walkthrough on picking a concrete task, identifying its starting and goal states, unpacking intermediate subgoals for beginners, and expressing procedural steps as IF-THEN rules. No background in golf or statistics is needed: review the brief table setup below first so the example in the video is immediately clear.",
                },
                GOLF_TABLE_GRID,
            ],
            "callout": [
                "Key takeaway 1 (Task states and unpacking): Start with the supplied table, field descriptions, and comparison question; end with an analysis, interpretation, conclusion, and evaluation of support. Keep task states distinct from a student's long-term learning progress, and unpack transitions that entering novices cannot yet bridge (such as classifying money as a numerical amount and tour as a group category, or representing how hourly pay and tips combine before writing an algebraic equation).",
                "Key takeaway 2 (IF-THEN rule boundaries): An IF-THEN rule pairs a condition (IF...) with the next subgoal or action (THEN...). 'IF relevant variables are identified, THEN compare groups with a boxplot' is overbroad because two numerical variables would also trigger it; inspecting variable types first and requiring one group variable plus one numerical variable repairs the boundary.",
            ],
        },
        2: {
            "shortTitle": "Topic 2: Interpret Performance Evidence",
            "videoPath": "/courses/theoretical-cta-v1/media/topic2.mp4",
            "vttPath": "/courses/theoretical-cta-v1/media/topic2.en.vtt",
            "durationLabel": "3 min 11 sec",
            "preVideoBlocks": [
                {
                    "kind": "callout",
                    "paragraphs": [
                        "How think-aloud evidence tests a CTA: In a think-aloud study, a participant says what comes to mind while working on a task as an observer records spoken thoughts and actions. In this video, we trace a novice student working on the Topic 1 tour prize-money comparison (money, tour, and rank) and match their words against Lovett's seven-subgoal model."
                    ],
                },
            ],
            "callout": [
                "Key takeaway (Interpreting omissions in verbal traces): Across multiple protocols, experts showed all seven subgoals while novices rarely verbalized characterizing variable types (Subgoal 3) or evaluating evidence (Subgoal 7), highlighting prime targets for instruction. In any single short trace, however, silence or a suitable plot provides only limited explicit support rather than proving a step occurred silently or proving a permanent deficit in knowledge.",
            ],
        },
        3: {
            "shortTitle": "Topic 3: Test and Revise a Model",
            "videoPath": "/courses/theoretical-cta-v1/media/topic3.mp4",
            "vttPath": "/courses/theoretical-cta-v1/media/topic3.en.vtt",
            "durationLabel": "6 min 19 sec",
            "preVideoBlocks": [
                {
                    "kind": "paragraph",
                    "text": "Watch this narrated Topic 3 walkthrough on deriving testable difficulty predictions from a theoretical CTA and discovering surprising insights when real student data contradict an intuitive model (illustrated with Ted's waiter earnings story problem: $6 per hour, $66 in tips, and $81.90 earned in total).",
                },
            ],
            "callout": [
                "Key takeaway 1 (Prediction assumptions and model revision): Predicting that a story problem is harder than a matched symbolic equation (6h + 66 = 81.90) assumes equal difficulty on shared steps, mandatory passage through the equation route, and extra effort for translation. Because beginning algebra students scored 70% on stories versus 42% on matched equations, we revise the CTA to allow an informal arithmetic route: subtract fixed tips from total earnings ($81.90 - $66 = $15.90), divide hourly wages by the hourly rate ($15.90 / $6 = 2.65), and state 2.65 hours.",
                "Key takeaway 2 (Targeting bottlenecks and checking process evidence): Under the arithmetic route, 'IF earnings combine fixed tips and hourly wages, THEN subtract fixed tips to isolate hourly wages.' When learners struggle with that step, practice should ask them to separate the wage component themselves rather than supplying it. Finally, because both routes yield 2.65 hours, inspect written solution steps rather than final scores alone to tell which route a learner used.",
            ],
        },
    }

    pages = {
        "welcome_passive": {
            "slug": "welcome_passive",
            "title": "Welcome",
            "routeKind": "welcome",
            "containerLabel": "Passive Emphasis",
            "blocks": [
                {
                    "kind": "paragraph",
                    "text": "Welcome! This short module introduces theoretical cognitive task analysis (CTA): how learning engineers uncover the hidden thinking behind a task and refine their models using performance evidence. No prior knowledge of CTA is needed.",
                },
                {
                    "kind": "ordered_list",
                    "items": [
                        "Complete the 10-question Pre-Test: Share your starting intuitions before beginning the lessons (scores and explanations are withheld on this baseline check).",
                        "Explore \"What is Cognitive Task Analysis?\": A visual 2-minute guide to the five building blocks you will use across the course.",
                        "Learn across three topics: Watch each topic's short narrated video explanation and read its takeaway card, with optional one-at-a-time practice questions available below the Continue button whenever you want to check yourself.",
                        "Take the Quiz: Complete 10-question sets with full explanations at the end of each attempt. Because every attempt gives you 10 new questions from our pool, we encourage taking multiple attempts to solidify mastery.",
                    ],
                },
                {
                    "kind": "callout",
                    "paragraphs": [
                        "Learn by doing on your own: We request that you do not use external aids such as AI tools to answer questions in this course, as the goal is to learn by doing. Trying your own reasoning on practice items and taking multiple quiz attempts with fresh questions is the best way to build lasting skill."
                    ],
                },
            ],
            "primaryAction": {"targetSlug": "pre_test", "label": "Continue to Pre-Test", "trigger": "default_next"},
            "optionalAction": None,
        },
        "welcome_active": {
            "slug": "welcome_active",
            "title": "Welcome",
            "routeKind": "welcome",
            "containerLabel": "Active Emphasis",
            "blocks": [
                {
                    "kind": "paragraph",
                    "text": "Welcome! This short module introduces theoretical cognitive task analysis (CTA): how learning engineers uncover the hidden thinking behind a task and refine their models using performance evidence. No prior knowledge of CTA is needed.",
                },
                {
                    "kind": "ordered_list",
                    "items": [
                        "Complete the 10-question Pre-Test: Share your starting intuitions before beginning the lessons (scores and explanations are withheld on this baseline check).",
                        "Explore \"What is Cognitive Task Analysis?\": A visual 2-minute guide to the five building blocks you will use across the course.",
                        "Learn by doing across three topics: Work through the guided scenarios and practice questions on each topic page with immediate single-click feedback, with an optional narrated video explanation available below the Continue button whenever you want extra review.",
                        "Take the Quiz: Complete 10-question sets with full explanations at the end of each attempt. Because every attempt gives you 10 new questions from our pool, we encourage taking multiple attempts to solidify mastery.",
                    ],
                },
                {
                    "kind": "callout",
                    "paragraphs": [
                        "Learn by doing on your own: We request that you do not use external aids such as AI tools to answer questions in this course, as the goal is to learn by doing. Trying your own reasoning on practice items and taking multiple quiz attempts with fresh questions is the best way to build lasting skill."
                    ],
                },
            ],
            "primaryAction": {"targetSlug": "pre_test", "label": "Continue to Pre-Test", "trigger": "default_next"},
            "optionalAction": None,
        },
        "pre_test": {
            "slug": "pre_test",
            "title": "Pre-Test",
            "routeKind": "pre_test",
            "containerLabel": "Baseline Pre-Test",
            "blocks": [],
            "primaryAction": {
                "targetSlug": "what_is_cta",
                "label": "Continue to What is Cognitive Task Analysis?",
                "trigger": "default_next",
            },
            "optionalAction": None,
        },
        "what_is_cta": {
            "slug": "what_is_cta",
            "title": "What is Cognitive Task Analysis?",
            "routeKind": "pretraining",
            "containerLabel": "Core Concept Pretraining",
            "blocks": [
                {
                    "kind": "paragraph",
                    "text": "When people become skilled at a task, many of their decisions run on autopilot, creating an \"expert blind spot\" when they try to teach beginners. Cognitive Task Analysis (CTA) maps out the exact information, intermediate subgoals, and decision cues required to perform a task so instruction can target what novices actually need.",
                },
                {
                    "kind": "concept_cards",
                    "title": "Five Building Blocks You Will Use in Every Topic",
                    "cards": [
                        {
                            "badge": "1 · Scope",
                            "title": "Particular Task",
                            "body": "Pick one concrete problem a person could actually sit down and solve, rather than a broad academic subject.",
                            "example": "Everyday example: Translate \"My favorite teacher was great at lecturing\" into Mandarin (not \"language learning\").",
                        },
                        {
                            "badge": "2 · Endpoints",
                            "title": "Initial State & Goal State",
                            "body": "Describe the materials and question supplied at the start of one task (initial state) and what a finished, justified answer looks like at the end (goal state).",
                            "example": "Everyday example: Printed English sentence supplied -> Accurate Mandarin sentence produced.",
                        },
                        {
                            "badge": "3 · Intermediate Steps",
                            "title": "Subgoals & Unpacking",
                            "body": "Break a big leap into intermediate mental or written achievements (subgoals) until an entering beginner can carry out each transition.",
                            "example": "Everyday example: Identify key English ideas -> Recall matching Mandarin words -> Arrange Mandarin word order.",
                        },
                        {
                            "badge": "4 · Decision Cues",
                            "title": "IF-THEN Rules",
                            "body": "State procedural knowledge by pairing the specific cue and boundary condition (IF...) with the next step or action it triggers (THEN...).",
                            "example": "Everyday example: IF linking a subject to an adjective in Mandarin, THEN use a degree marker rather than a literal English \"was.\"",
                        },
                        {
                            "badge": "5 · Evidence & Revision",
                            "title": "Predictions & Bottlenecks",
                            "body": "Use a task model to predict difficulty under explicit assumptions, then inspect think-alouds or written work to revise the model and practice bottleneck steps.",
                            "example": "Everyday example: Notice where learners pause or err in scratch work, then give focused practice on that exact decision.",
                        },
                    ],
                },
                {
                    "kind": "comparison_grid",
                    "title": "Watch Out for This Common Beginner Mix-Up: Task States vs. Learning Growth",
                    "columns": ["Task Endpoints (Model This in CTA)", "Learning Growth (Not a Task State)"],
                    "rows": [
                        {
                            "label": "What transforms?",
                            "cells": [
                                "The problem representation moves from given starting inputs to a finished solution.",
                                "A student's general skill or confidence grows across weeks of instruction.",
                            ],
                        },
                        {
                            "label": "Example",
                            "cells": [
                                "Data table and question supplied -> Justified comparison produced.",
                                "Student does not know data analysis -> Student knows data analysis.",
                            ],
                        },
                    ],
                },
                {
                    "kind": "comparison_grid",
                    "title": "How Theoretical and Empirical CTA Fit Together",
                    "columns": ["Theoretical CTA (Reason About the Task)", "Empirical CTA (Observe Real People)"],
                    "rows": [
                        {
                            "label": "Prescriptive (How a task can succeed)",
                            "cells": [
                                "Analyze task demands ahead of time to propose a step-by-step expert route.",
                                "Ask experts to think aloud while solving tasks to verify skilled strategies.",
                            ],
                        },
                        {
                            "label": "Descriptive (What novices actually do)",
                            "cells": [
                                "Anticipate likely shortcuts or pitfalls where beginners may struggle.",
                                "Examine novices' think-alouds, scores, and scratch work to spot skipped steps.",
                            ],
                        },
                    ],
                },
            ],
            # Variant-specific targetSlug (p1 vs a1) is resolved dynamically by the engine/registry
            "primaryAction": {
                "targetSlug": "p1",
                "label": "Start Topic 1: Build a Task Model",
                "trigger": "default_next",
            },
            "optionalAction": None,
        },
    }

    for t in (1, 2, 3):
        meta = topic_meta[t]
        next_p = f"p{t+1}" if t < 3 else "post_quiz"
        next_a = f"a{t+1}" if t < 3 else "post_quiz"
        next_label = (
            f"Continue to {topic_meta[t+1]['shortTitle']}"
            if t < 3
            else "Continue to Quiz"
        )

        active_expanded_blocks = build_topic_practice_blocks(t, suffix="")
        passive_opt_cards = build_carousel_cards(build_topic_practice_blocks(t, suffix="_opt"))

        video_blocks = [
            *meta["preVideoBlocks"],
            {
                "kind": "video",
                "videoPath": meta["videoPath"],
                "vttPath": meta["vttPath"],
                "durationLabel": meta["durationLabel"],
                "title": f"{meta['shortTitle']}: Narrated Video Explanation",
            },
            {"kind": "callout", "paragraphs": meta["callout"]},
        ]

        pages[f"p{t}"] = {
            "slug": f"p{t}",
            "title": meta["shortTitle"],
            "routeKind": "primary_topic",
            "topicNumber": t,
            "containerLabel": "Passive Emphasis",
            "blocks": video_blocks,
            "primaryAction": {"targetSlug": next_p, "label": next_label, "trigger": "default_next"},
            "optionalAction": None,
            "optionalDrawer": {
                "drawerId": f"opt_practice_t{t}",
                "kind": "practice_carousel",
                "toggleLabel": f"Optional Practice: Check if you got this ({len(passive_opt_cards)} questions)",
                "description": "Want to test your understanding before moving on? Open optional practice questions shown one at a time with instant feedback.",
                "containerLabel": "Passive Emphasis Optional Practice",
                "blocks": [
                    {
                        "kind": "activity_carousel",
                        "carouselId": f"p{t}_opt_carousel",
                        "mode": "optional",
                        "cards": passive_opt_cards,
                    }
                ],
            },
        }

        pages[f"a{t}"] = {
            "slug": f"a{t}",
            "title": meta["shortTitle"],
            "routeKind": "primary_topic",
            "topicNumber": t,
            "containerLabel": "Active Emphasis",
            "blocks": active_expanded_blocks,
            "primaryAction": {"targetSlug": next_a, "label": next_label, "trigger": "default_next"},
            "optionalAction": None,
            "optionalDrawer": {
                "drawerId": f"opt_video_t{t}",
                "kind": "video_review",
                "toggleLabel": f"Optional Review: Watch narrated video explanation ({meta['durationLabel']})",
                "description": "Want a narrated walkthrough of these concepts? Open the optional video explanation for this topic.",
                "containerLabel": "Active Emphasis Optional Video",
                "blocks": [
                    {
                        "kind": "video",
                        "videoPath": meta["videoPath"],
                        "vttPath": meta["vttPath"],
                        "durationLabel": meta["durationLabel"],
                        "title": f"{meta['shortTitle']}: Narrated Video Explanation",
                    },
                    {"kind": "callout", "paragraphs": meta["callout"]},
                ],
            },
        }

    # Shared Closed-Book Quiz (Unlimited Attempts across Form_B .. Form_F)
    pages["post_quiz"] = {
        "slug": "post_quiz",
        "title": "Quiz",
        "routeKind": "post_quiz",
        "containerLabel": "Quiz",
        "blocks": [],
        "referencePages": [],
        "primaryAction": None,
        "optionalAction": None,
    }

    package_doc = {
        "packageId": "theoretical_cta_v1",
        "version": "1.2.0",
        "compiledAt": "2026-11-25T00:30:00Z",
        "datasetName": "theoretical_cta_emphasis_study_v1",
        "title": "Theoretical CTA: Build and Refine a Task Model",
        "practiceFeedbackMode": "end_of_question",
        "contactEmail": "gyadav@andrew.cmu.edu",
        "routes": {
            "passive_emphasis": {
                "variantId": "passive_emphasis",
                "label": "Passive Emphasis (Video Explanations + Optional Practice)",
                "entryPageSlug": "welcome_passive",
                "primarySequence": [
                    "welcome_passive",
                    "pre_test",
                    "what_is_cta",
                    "p1",
                    "p2",
                    "p3",
                    "post_quiz",
                ],
            },
            "active_emphasis": {
                "variantId": "active_emphasis",
                "label": "Active Emphasis (Guided Practice + Optional Video Review)",
                "entryPageSlug": "welcome_active",
                "primarySequence": [
                    "welcome_active",
                    "pre_test",
                    "what_is_cta",
                    "a1",
                    "a2",
                    "a3",
                    "post_quiz",
                ],
            },
        },
        "objectives": objectives,
        "preTestForm": pre_test_form,
        "quizForms": post_quiz_forms,
        "masteryThresholdPct": 80,
        "pages": pages,
        "activities": activities,
    }

    raw_text = json.dumps(package_doc, indent=2, ensure_ascii=False)
    assert "\u2014" not in raw_text, "Found forbidden em-dash (\\u2014) in compiled course JSON!"

    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    raw_bytes = raw_text.encode("utf-8")
    with open(OUT_JSON, "wb") as f:
        f.write(raw_bytes)

    sha = hashlib.sha256(raw_bytes).hexdigest()
    print(f"Compiled {OUT_JSON}")
    print(f"  Size: {len(raw_bytes):,} bytes | SHA-256: {sha}")
    print(f"  Pages: {len(pages)} | Total Activities: {len(activities)} | Em-dashes: {raw_text.count(chr(0x2014))}")


if __name__ == "__main__":
    main()
