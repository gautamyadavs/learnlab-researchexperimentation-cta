#!/usr/bin/env python3
"""
Compiles lib/courses/theoretical-cta-v1.json (v1.3.0)
from the verified OLI-Theoretical-CTA-rebuilt-3topics-2026-11-22.zip package plus:
  - Dedicated Pre-Test (Form_A, 10 items, closed-book, no item feedback)
  - Shared Pre-Training page ("What is Cognitive Task Analysis?") with visual concept cards & 2x2 contrast tables
  - Clean Passive Topic videos (zero post-video takeaway summaries; strictly necessary Topic 1 golf table context) + Option 2B 1-at-a-time Optional Practice carousel
  - Clean Active Topic guided-practice path (zero interleaved lecture prose or answer spoilers; strictly factual problem inputs + immediate item feedback + T04 drag-and-drop) + Option 2B Optional Video Review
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


TUTOR_FEEDBACK_COACHING: dict[str, dict[str, str]] = {
    "T01": {
        "try1_cue": "Ask whether a person could sit down right now and carry out one concrete problem with specified inputs, rather than naming a broad topic.",
        "principle": "",
    },
    "T02a": {
        "try1_cue": "Check what raw materials and question sit in front of the solver before any sorting, graphing, or mental transformation begins.",
        "principle": "Initial-state principle: The initial state records only the external inputs and question supplied at the start of one task (here, the player table, field definitions, and tour-comparison question), before any intermediate work occurs.",
    },
    "T02b": {
        "try1_cue": "Ask what a complete, well-supported final product for this single task looks like, rather than an unfinished chart or long-term student growth.",
        "principle": "",
    },
    "T03a": {
        "try1_cue": "Look for the missing reasoning step between picking relevant columns (money, tour) and knowing which display type fits those columns.",
        "principle": "Unpacking principle: Entering novices often jump straight from naming variables to picking a chart by guesswork. Inserting an explicit subgoal to classify each variable as a numerical amount (money) or group category (tour) supplies the basis needed to choose an appropriate display.",
    },
    "T03b": {
        "try1_cue": "Focus on the exact step the prompt says entering learners cannot yet perform on their own, rather than steps before or after that gap.",
        "principle": "",
    },
    "T05": {
        "try1_cue": "Match the IF cue (relevant variables identified) to the very next subgoal in the model rather than skipping ahead to choosing or reading a chart.",
        "principle": "",
    },
    "T06a": {
        "try1_cue": "Notice what the speaker is doing with money, tour, and rank in lines 5 to 8: deciding which supplied columns matter and setting an unneeded column aside.",
        "principle": "Protocol-mapping principle: Selecting needed columns (money, tour) and ruling out irrelevant ones (rank) directly evidences Subgoal 2 (Identify relevant variables), whereas classifying measurement types (Subgoal 3) has not happened yet.",
    },
    "T06b": {
        "try1_cue": "Distinguish between announcing which graph to use ('I am gonna do a boxplot') and explaining variable types or actually running the software.",
        "principle": "Protocol-mapping principle: Naming a planned display evidences Subgoal 4 (Select an appropriate analysis). Notice how the novice jumps from identifying variables (lines 5 to 8) to picking a boxplot (line 10) without verbalizing Subgoal 3 (characterizing variable types).",
    },
    "T06c": {
        "try1_cue": "Focus on what the observer's bracketed action note records: executing the procedure in the statistics package rather than choosing or reading it.",
        "principle": "Protocol-mapping principle: Think-aloud protocols combine spoken words with observed interface actions. Running the software command to generate the boxplot directly evidences Subgoal 5 (Conduct the analysis).",
    },
    "T06d": {
        "try1_cue": "Look at what lines 13 to 18 do with the finished boxplot: reading off averages, spread, and outliers from the display.",
        "principle": "Protocol-mapping principle: Describing visible features of the graph (lower average, smaller variation, outliers) evidences Subgoal 6 (Interpret the results), which is distinct from judging whether that evidence suffices to answer the original question (Subgoal 7).",
    },
    "T06e": {
        "try1_cue": "Compare the steps present in lines 2 to 10 (question restated, variables picked, boxplot chosen) against the seven-subgoal list to spot which bridge was skipped.",
        "principle": "Omission diagnosis: Between identifying money and tour (Subgoal 2) and choosing a boxplot (Subgoal 4), the record contains no explicit statement of Subgoal 3 (characterizing money as quantitative and tour as categorical).",
    },
    "T06f": {
        "try1_cue": "Check the very end of the seven-subgoal model after interpreting features of the graph (lines 13 to 18).",
        "principle": "",
    },
    "T07": {
        "try1_cue": "Remember that rapid or tacit thinking can go unspoken in a single short excerpt, while a lucky plot choice also does not prove silent reasoning.",
        "principle": "",
    },
    "T08": {
        "try1_cue": "Think about what makes an empirical result surprising and diagnostic: having an explicit predicted process ahead of time that data can confirm or contradict.",
        "principle": "",
    },
    "T09a": {
        "try1_cue": "In the formal equation route, ask what symbolic representation must be built from the story quantities before you can solve for the unknown hours.",
        "principle": "Equation-route state: Translating the story into an explicit quantitative relationship (6h + 66 = 81.90) creates the intermediate representation needed before algebraic isolation can occur.",
    },
    "T09b": {
        "try1_cue": "Look for the concrete state achieved right after solving 6h + 66 = 81.90 and right before attaching story units ('2.65 hours').",
        "principle": "",
    },
    "T10": {
        "try1_cue": "Compare the required steps inside the stipulated model itself (translation + solving + interpretation vs. solving alone), rather than introducing outside intuitions.",
        "principle": "",
    },
    "T11": {
        "try1_cue": "If stories (70% correct) are solved more accurately than bare equations (42% correct), consider how learners might solve the story without passing through the symbolic equation.",
        "principle": "",
    },
    "T12a": {
        "try1_cue": "Once fixed tips ($66) are subtracted from total earnings ($81.90) to leave hourly wages ($15.90), ask what arithmetic operation converts hourly wages into hours worked.",
        "principle": "Unpacking the arithmetic route: Separating fixed tips ($81.90 - $66 = $15.90) yields hourly wages, not hours. Explicitly inserting 'divide remaining wages by the hourly rate ($15.90 / $6 = 2.65)' completes the bridge to the goal state.",
    },
    "T12b": {
        "try1_cue": "Match the IF condition (total pay mixes fixed tips and hourly wages) with the exact first action needed to isolate the hourly-wage portion.",
        "principle": "IF-THEN production rule: 'IF earnings combine fixed tips and hourly wages, THEN remove fixed tips to obtain hourly wages' pairs the specific problem structure with the first mental operation on the informal arithmetic route.",
    },
    "T12c": {
        "try1_cue": "Target practice directly at the exact decision where learners struggle (isolating hourly wages from total pay), rather than giving them that step already done.",
        "principle": "",
    },
    "T12d": {
        "try1_cue": "Since both the equation route and the arithmetic route produce the exact same number (2.65 hours), look for process evidence that exposes intermediate steps.",
        "principle": "",
    },
}


def enrich_tutor_feedback(code: str, is_correct: bool, raw_fb: str) -> str:
    base_code = code[:-4] if code.endswith("_opt") else code
    fb = raw_fb.replace(
        "The model will be summarized again in T12 after the evidence comparison.",
        "",
    )
    fb = re.sub(r"\n{3,}", "\n\n", fb).strip()
    coaching = TUTOR_FEEDBACK_COACHING.get(base_code)
    if not coaching:
        return fb

    if not is_correct and coaching["try1_cue"]:
        # Inject coaching cue right before "The correct answer is..." in paragraph 1 so Try 1
        # (which strips "The correct answer is...") delivers rich, non-spoiling guidance!
        parts = fb.split("\n", 1)
        p1 = parts[0].strip()
        rest = f"\n{parts[1]}" if len(parts) > 1 else ""
        m = re.search(r"\s*The (?:correct|better) answer is\b", p1, flags=re.IGNORECASE)
        if m:
            before = p1[: m.start()].rstrip()
            if not before.endswith((".", "!", "?")):
                before += "."
            reveal = p1[m.start() :].lstrip()
            p1 = f"{before} {coaching['try1_cue']} {reveal}"
        else:
            if not p1.endswith((".", "!", "?")):
                p1 += "."
            p1 = f"{p1} {coaching['try1_cue']}"
        fb = f"{p1}{rest}"

    if coaching["principle"] and coaching["principle"] not in fb:
        fb = f"{fb}\n\n{coaching['principle']}"

    return clean_copy(fb)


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
        is_corr = cid == corr_cid
        if is_corr:
            fb = corr_fb
        elif cid in targeted_map:
            fb = resp_by_id[targeted_map[cid]]
        else:
            fb = catchall_fb
        if tutor_flag == "tutor":
            fb = enrich_tutor_feedback(code, is_corr, fb)
        choice_objs.append({
            "id": cid,
            "text": choice_text_map[cid],
            "isCorrect": is_corr,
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
    result = {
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
    if len(correct_order) == 7:
        result["startAnchorReason"] = (
            "frame the statistical comparison before inspecting columns or running analyses."
        )
        result["endAnchorReason"] = (
            "evaluating how strongly the evidence answers the question comes at the end of the cycle."
        )
        result["stepLinkRationales"] = [
            {
                "earlierIndex": 0,
                "laterIndex": 1,
                "reason": "restating the everyday question in statistical terms tells you which columns are relevant to the comparison.",
            },
            {
                "earlierIndex": 1,
                "laterIndex": 2,
                "reason": "isolate which columns matter (money and tour vs. rank) before classifying their measurement types.",
            },
            {
                "earlierIndex": 2,
                "laterIndex": 3,
                "reason": "checking that one variable names groups and the other records numerical amounts is what justifies choosing a display such as a boxplot.",
            },
            {
                "earlierIndex": 3,
                "laterIndex": 4,
                "reason": "an analyst must select which representation or test fits the problem before executing it in software.",
            },
            {
                "earlierIndex": 4,
                "laterIndex": 5,
                "reason": "patterns such as centers, spread, and outliers can only be read after generating the display.",
            },
            {
                "earlierIndex": 5,
                "laterIndex": 6,
                "reason": "interpret what the display shows first, then close by judging how strongly those findings answer the original question.",
            },
        ]
    return result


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


GOLF_SETUP_PARAGRAPH = {
    "kind": "paragraph",
    "text": "Golf comparison task: A friend asks whether annual prize money differs between Regular Tour (under age 51) and Senior Tour (age 51 and older) golfers, supplying annual records for the top 30 players in each tour:",
}

GOLF_TABLE_GRID = {
    "kind": "comparison_grid",
    "title": "Supplied Data Fields (Top 30 Players per Tour)",
    "columns": ["Field", "Supplied Description"],
    "rows": [
        {
            "label": "money",
            "cells": ["Annual prize money won by that player last year"],
        },
        {
            "label": "tour",
            "cells": ["Tour competed in (1 = Regular under age 51, 2 = Senior age 51 and older)"],
        },
        {
            "label": "rank",
            "cells": ["Player's standing inside that tour (1 to 30 within each tour)"],
        },
    ],
}

A2_SETUP_PARAGRAPH = {
    "kind": "paragraph",
    "text": "Use the seven-subgoal model and unannotated think-aloud record from the golf prize-money task below (lines 2 to 4 match Subgoal 1: translating the question).",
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

TED_STORY_PARAGRAPH = {
    "kind": "paragraph",
    "text": "Story problem (used in the remaining Topic 3 questions): As a waiter, Ted earns $6 per hour. One night he received $66 in tips and earned $81.90 in total. How many hours did Ted work?",
}

TED_RESULTS_PARAGRAPH = {
    "kind": "paragraph",
    "text": "Observed beginning-algebra results on matched versions of this relationship: 70% correct on story problems, 61% correct on word problems ('a number multiplied by 6, then increased by 66, gives 81.90'), and 42% correct on symbolic equations (6h + 66 = 81.90).",
}


def build_topic_practice_blocks(topic_num: int, suffix: str = "") -> list[dict]:
    """
    Builds clean, minimal-prose Active Emphasis guided-practice blocks for Topics 1-3:
    includes ONLY the bare factual task inputs required by question stems, leaving all
    conceptual explanations inside immediate item feedback (zero interleaved lectures).
    """
    aid = lambda base: f"{base}{suffix}"

    if topic_num == 1:
        return [
            {"kind": "activity", "activityId": aid("T01")},
            GOLF_SETUP_PARAGRAPH,
            GOLF_TABLE_GRID,
            {"kind": "activity", "activityId": aid("T02a")},
            {"kind": "activity", "activityId": aid("T02b")},
            {"kind": "activity", "activityId": aid("T03a")},
            {"kind": "activity", "activityId": aid("T03b")},
            {"kind": "activity", "activityId": aid("T04")},
            {"kind": "activity", "activityId": aid("T05")},
        ]

    if topic_num == 2:
        return [
            A2_SETUP_PARAGRAPH,
            SEVEN_SUBGOAL_PANEL,
            THINK_ALOUD_PANEL,
            {"kind": "activity", "activityId": aid("T06a")},
            {"kind": "activity", "activityId": aid("T06b")},
            {"kind": "activity", "activityId": aid("T06c")},
            {"kind": "activity", "activityId": aid("T06d")},
            {"kind": "activity", "activityId": aid("T06e")},
            {"kind": "activity", "activityId": aid("T06f")},
            {"kind": "activity", "activityId": aid("T07")},
        ]

    # Topic 3
    return [
        {"kind": "activity", "activityId": aid("T08")},
        TED_STORY_PARAGRAPH,
        {"kind": "activity", "activityId": aid("T09a")},
        {"kind": "activity", "activityId": aid("T09b")},
        {"kind": "activity", "activityId": aid("T10")},
        TED_RESULTS_PARAGRAPH,
        {"kind": "activity", "activityId": aid("T11")},
        {"kind": "activity", "activityId": aid("T12a")},
        {"kind": "activity", "activityId": aid("T12b")},
        {"kind": "activity", "activityId": aid("T12c")},
        {"kind": "activity", "activityId": aid("T12d")},
    ]


def build_carousel_cards(topic_num: int, suffix: str = "_opt") -> list[dict]:
    """
    Builds 1-at-a-time Optional Practice carousel cards for Passive Emphasis,
    attaching strictly the minimal factual context needed by each specific item.
    """
    aid = lambda base: f"{base}{suffix}"

    if topic_num == 1:
        golf_ctx = [GOLF_SETUP_PARAGRAPH, GOLF_TABLE_GRID]
        specs = [
            ("T01", []),
            ("T02a", golf_ctx),
            ("T02b", golf_ctx),
            ("T03a", golf_ctx),
            ("T03b", []),
            ("T04", golf_ctx),
            ("T05", golf_ctx),
        ]
    elif topic_num == 2:
        trace_ctx = [A2_SETUP_PARAGRAPH, SEVEN_SUBGOAL_PANEL, THINK_ALOUD_PANEL]
        specs = [
            ("T06a", trace_ctx),
            ("T06b", trace_ctx),
            ("T06c", trace_ctx),
            ("T06d", trace_ctx),
            ("T06e", trace_ctx),
            ("T06f", trace_ctx),
            ("T07", []),
        ]
    else:
        story_ctx = [TED_STORY_PARAGRAPH]
        rev_ctx = [TED_STORY_PARAGRAPH, TED_RESULTS_PARAGRAPH]
        specs = [
            ("T08", []),
            ("T09a", story_ctx),
            ("T09b", story_ctx),
            ("T10", story_ctx),
            ("T11", rev_ctx),
            ("T12a", rev_ctx),
            ("T12b", rev_ctx),
            ("T12c", rev_ctx),
            ("T12d", rev_ctx),
        ]

    return [
        {
            "activityId": aid(base),
            "sectionHeading": "",
            "contextBlocks": list(ctx),
        }
        for base, ctx in specs
    ]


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

    # 5. Build Pages Graph (Clean experimental isolation: zero takeaways/interleaved lectures on Topics 1-3)
    topic_meta = {
        1: {
            "shortTitle": "Topic 1: Build a Task Model",
            "videoPath": "/courses/theoretical-cta-v1/media/topic1.mp4",
            "vttPath": "/courses/theoretical-cta-v1/media/topic1.en.vtt",
            "durationLabel": "4 min 20 sec",
            # Video 1 refers at 00:56 to "the men's golf thing described in the previous slide"
            "preVideoBlocks": [GOLF_SETUP_PARAGRAPH, GOLF_TABLE_GRID],
        },
        2: {
            "shortTitle": "Topic 2: Interpret Performance Evidence",
            "videoPath": "/courses/theoretical-cta-v1/media/topic2.mp4",
            "vttPath": "/courses/theoretical-cta-v1/media/topic2.en.vtt",
            "durationLabel": "3 min 11 sec",
            "preVideoBlocks": [],
        },
        3: {
            "shortTitle": "Topic 3: Test and Revise a Model",
            "videoPath": "/courses/theoretical-cta-v1/media/topic3.mp4",
            "vttPath": "/courses/theoretical-cta-v1/media/topic3.en.vtt",
            "durationLabel": "6 min 19 sec",
            "preVideoBlocks": [],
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
                        "Explore \"What is Cognitive Task Analysis?\": A brief introduction to the five core concepts used across the module.",
                        "Learn across three topics: Watch each topic's short narrated video explanation, with optional one-at-a-time practice questions available below the Continue button whenever you want to check yourself.",
                        "Take the Quiz: Complete 10-question sets with full explanations at the end of each attempt. Because every attempt gives you 10 new questions from our pool, we encourage taking multiple attempts to solidify mastery.",
                        "Receive your Course Completion Certificate: Score 80% or higher on the Quiz and complete the Post-Course Survey at the end of the study to earn a downloadable Course Completion Certificate.",
                    ],
                },
                {
                    "kind": "callout",
                    "paragraphs": [
                        "Learn on your own: Please do not use external aids such as AI tools to answer questions in this course. Trying your own reasoning and taking multiple quiz attempts with fresh questions is the best way to build lasting skill."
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
                        "Explore \"What is Cognitive Task Analysis?\": A brief introduction to the five core concepts used across the module.",
                        "Learn by doing across three topics: Work through the practice questions on each topic page with immediate feedback, with an optional narrated video explanation available below the Continue button whenever you want extra review.",
                        "Take the Quiz: Complete 10-question sets with full explanations at the end of each attempt. Because every attempt gives you 10 new questions from our pool, we encourage taking multiple attempts to solidify mastery.",
                        "Receive your Course Completion Certificate: Score 80% or higher on the Quiz and complete the Post-Course Survey at the end of the study to earn a downloadable Course Completion Certificate.",
                    ],
                },
                {
                    "kind": "callout",
                    "paragraphs": [
                        "Learn on your own: Please do not use external aids such as AI tools to answer questions in this course. Trying your own reasoning and taking multiple quiz attempts with fresh questions is the best way to build lasting skill."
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
                    "title": "Task States vs. Long-Term Learning Growth",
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
                                "Printed English sentence supplied -> Accurate Mandarin translation produced.",
                                "Beginner in Mandarin -> Fluent speaker of Mandarin.",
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
        passive_opt_cards = build_carousel_cards(t, suffix="_opt")

        video_blocks = [
            *meta["preVideoBlocks"],
            {
                "kind": "video",
                "videoPath": meta["videoPath"],
                "vttPath": meta["vttPath"],
                "durationLabel": meta["durationLabel"],
                "title": f"{meta['shortTitle']}: Narrated Video Explanation",
            },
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
                "toggleLabel": f"Optional Practice ({len(passive_opt_cards)} questions)",
                "description": "",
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
                "toggleLabel": f"Optional Video Explanation ({meta['durationLabel']})",
                "description": "",
                "containerLabel": "Active Emphasis Optional Video",
                "blocks": [
                    {
                        "kind": "video",
                        "videoPath": meta["videoPath"],
                        "vttPath": meta["vttPath"],
                        "durationLabel": meta["durationLabel"],
                        "title": f"{meta['shortTitle']}: Narrated Video Explanation",
                    },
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
        "version": "1.4.0",
        "compiledAt": "2026-12-03T03:45:00Z",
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
