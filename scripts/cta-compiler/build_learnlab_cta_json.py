#!/usr/bin/env python3
"""
Compiles lib/courses/theoretical-cta-v1.json (v1.1.0)
from the verified OLI-Theoretical-CTA-rebuilt-3topics-2026-11-22.zip package plus:
  - Dedicated Pre-Test (Form_A, 10 items, closed-book, no item feedback)
  - Concise Pretraining page ("What is Cognitive Task Analysis?")
  - Video-only Passive Topic pages + Option 2B 1-click expandable 1-at-a-time Optional Practice carousel
  - Inline expanded Active Topic guided-practice path (with T04 drag-and-drop ordering) + Option 2B 1-click expandable Optional Video
  - 5 unseen Post-Test forms (Form_B .. Form_F, 50 matched items; Form_F newly authored to exact 10-slot KC/LO blueprint)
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
    choice_text_map = {c["id"]: extract_slate_text(c["content"]).strip() for c in raw_choices}

    corr_resp = [r for r in part["responses"] if r.get("correct")][0]
    corr_cid = re.match(r"input like \{(\d+)\}", corr_resp["rule"]).group(1)
    corr_fb = extract_slate_text(corr_resp["feedback"]).strip()

    targeted_list = act["content"]["authoring"].get("targeted", [])
    targeted_map = {t[0][0]: t[1] for t in targeted_list}
    resp_by_id = {r["id"]: extract_slate_text(r["feedback"]).strip() for r in part["responses"]}
    catchall_resps = [
        extract_slate_text(r["feedback"]).strip()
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

    explanation = extract_slate_text(part.get("explanation", {})).strip()
    obj_ids = act.get("objectives", {}).get("1", [])

    return {
        "activityId": code,
        "oliResourceId": str(act["id"]),
        "title": act["title"],
        "subtype": "oli_multiple_choice",
        "tutorFlag": tutor_flag,
        "stem": extract_slate_text(act["content"]["stem"]).strip(),
        "choices": ordered_choices,
        "explanation": explanation,
        "objectiveIds": obj_ids,
        "kcLabels": build_kc_labels(obj_ids, obj_lookup),
    }


def parse_ordering_activity(act: dict, code: str, obj_lookup: dict) -> dict:
    part = act["content"]["authoring"]["parts"][0]
    raw_choices = act["content"]["choices"]
    choice_text_map = {c["id"]: extract_slate_text(c["content"]).strip() for c in raw_choices}
    correct_order = list(act["content"]["authoring"]["correct"][0])
    correct_resp_id = act["content"]["authoring"]["correct"][1]
    resp_by_id = {r["id"]: extract_slate_text(r["feedback"]).strip() for r in part["responses"]}
    corr_fb = resp_by_id.get(correct_resp_id, "Correct.")
    catchall_fb = [
        extract_slate_text(r["feedback"]).strip()
        for r in part["responses"]
        if r["rule"] == "input like {.*}"
    ][0]
    explanation = extract_slate_text(part.get("explanation", {})).strip()

    base_items = [{"id": cid, "text": choice_text_map[cid]} for cid in correct_order]
    initial_order = deterministic_permutation(base_items, f"cta-ordering-init:{code}")
    if [x["id"] for x in initial_order] == correct_order:
        initial_order = initial_order[1:] + initial_order[:1]

    obj_ids = act.get("objectives", {}).get("1", [])
    return {
        "activityId": code,
        "oliResourceId": str(act["id"]),
        "title": act["title"],
        "subtype": "oli_ordering",
        "tutorFlag": "tutor",
        "stem": extract_slate_text(act["content"]["stem"]).strip(),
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
        corr_text = spec["correct"]["text"]
        corr_choice = {
            "id": f"990{idx:02d}1",
            "text": corr_text,
            "isCorrect": True,
            "feedback": spec["correct"]["feedback"],
        }
        dis_choices = []
        alt_lines = []
        for d_idx, d in enumerate(spec["distractors"], start=2):
            dis_choices.append({
                "id": f"990{idx:02d}{d_idx}",
                "text": d["text"],
                "isCorrect": False,
                "feedback": f"Not quite. {d['why_wrong']} The correct answer is \"{corr_text}\" because it directly satisfies the modeled criterion.",
            })
            alt_lines.append(f"Alternative \"{d['text']}\": {d['why_wrong']}")

        ordered = list(dis_choices)
        ordered.insert(spec["targetSlot"], corr_choice)
        explanation = (
            f"Correct answer: {corr_text}\n\n"
            f"{spec['explanation_core']}\n\n"
            + "\n".join(alt_lines)
        )
        authored[code] = {
            "activityId": code,
            "oliResourceId": spec["oliResourceId"],
            "title": spec["title"],
            "subtype": "oli_multiple_choice",
            "tutorFlag": "test",
            "stem": spec["stem"],
            "choices": ordered,
            "explanation": explanation,
            "objectiveIds": spec["objectiveIds"],
            "kcLabels": build_kc_labels(spec["objectiveIds"], obj_lookup),
        }
    return authored


def extract_practice_blocks(page_obj: dict, res_to_code: dict) -> list[dict]:
    raw_blocks = []
    for m in page_obj["content"]["model"]:
        mtype = m.get("type")
        if mtype == "activity-reference":
            aid = str(m["activity_id"])
            if aid in res_to_code:
                raw_blocks.append({"kind": "activity", "activityId": res_to_code[aid]})
        elif mtype == "content":
            children = m.get("children", [])
            if any(c.get("type") == "page_link" for c in children):
                continue
            for c in children:
                ctype = c.get("type")
                if ctype == "callout":
                    paragraphs = [
                        extract_slate_text(p).replace("\ufeff", "").strip()
                        for p in c.get("children", [])
                        if extract_slate_text(p).replace("\ufeff", "").strip()
                    ]
                    if paragraphs:
                        raw_blocks.append({"kind": "callout", "paragraphs": paragraphs})
                elif ctype == "p":
                    txt = extract_slate_text(c).replace("\ufeff", "").strip()
                    if not txt:
                        continue
                    # Omit old Topic 1 onboarding paragraph (now on dedicated what_is_cta pretraining page)
                    if txt.startswith("Cognitive task analysis (CTA) makes the thinking needed"):
                        continue
                    heading_match = re.match(r"^T\d+\s*[—–-]\s*(.+)$", txt)
                    if heading_match:
                        raw_blocks.append({"kind": "section_heading", "text": heading_match.group(1).strip()})
                    else:
                        raw_blocks.append({"kind": "paragraph", "text": txt})

    # Group Topic 2 "Seven-subgoal model" and "Unannotated think-aloud record" numbered lines into compact panels
    blocks = []
    i = 0
    while i < len(raw_blocks):
        b = raw_blocks[i]
        if b["kind"] == "paragraph" and b["text"] in ("Seven-subgoal model", "Unannotated think-aloud record"):
            panel_title = b["text"]
            is_transcript = panel_title == "Unannotated think-aloud record"
            lines = []
            j = i + 1
            while (
                j < len(raw_blocks)
                and raw_blocks[j]["kind"] == "paragraph"
                and re.match(r"^\d+\.\s", raw_blocks[j]["text"])
            ):
                lines.append(raw_blocks[j]["text"])
                j += 1
            if lines:
                blocks.append({
                    "kind": "reference_panel",
                    "title": panel_title,
                    "lines": lines,
                    "mono": is_transcript,
                })
                i = j
                continue
        blocks.append(b)
        i += 1
    return blocks


def build_carousel_cards(flat_blocks: list[dict]) -> list[dict]:
    """
    Converts a Topic practice block list into self-contained 1-at-a-time carousel cards.
    When a section heading / shared scenario / reference panel introduces multiple chained
    questions (e.g., T02a-T02b, T06a-T06f, T09a-T09b, T12a-T12d), every card in that chain
    retains the shared contextBlocks so each card stands cleanly on its own inside the carousel.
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
                # A callout or transition paragraph appearing after an activity belongs to the upcoming section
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

    # 1. Objectives & KCs
    objectives = {
        "879108": {"id": "879108", "code": "LO1", "title": oli["879108"]["title"], "parentId": None},
        "880450": {"id": "880450", "code": "KC01", "title": oli["880450"]["title"], "parentId": "879108"},
        "880451": {"id": "880451", "code": "KC02", "title": oli["880451"]["title"], "parentId": "879108"},
        "880452": {"id": "880452", "code": "KC03", "title": oli["880452"]["title"], "parentId": "879108"},
        "880453": {"id": "880453", "code": "LO2_KC04", "title": oli["880453"]["title"], "parentId": None},
        "880454": {"id": "880454", "code": "LO3_KC05", "title": oli["880454"]["title"], "parentId": None},
        "880455": {"id": "880455", "code": "LO4_KC06", "title": oli["880455"]["title"], "parentId": None},
    }

    # 2. Topic Practice Activities (Active Default T01..T12d + Passive Optional T01_opt..T12d_opt)
    activities = {}
    res_to_code = {}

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
            res_to_code[rid] = code

    # 3. 50 OLI Banked Assessment Items (Forms A..E) + 10 Newly Authored Matched Items (Form F) = 60 Test Items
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

    # 4. Assessment Blueprint: Pre-Test = Form_A; Post-Test Pool = [Form_B, Form_C, Form_D, Form_E, Form_F]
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

    # 5. Build Pages Graph
    topic_meta = {
        1: {
            "shortTitle": "Topic 1: Build a Task Model",
            "videoPath": "/courses/theoretical-cta-v1/media/topic1.mp4",
            "vttPath": "/courses/theoretical-cta-v1/media/topic1.en.vtt",
            "durationLabel": "5 min 49 sec",
            "passiveIntro": "Watch the narrated Topic 1 walkthrough on framing a particular task, unpacking subgoals for novices, and writing cue–action (IF–THEN) rules.",
            "callout": [
                "Key takeaway — Rule boundaries: An IF–THEN rule needs the specific boundary condition that keeps its action from firing in look-alike cases. For instance, \"IF relevant variables are identified, THEN compare groups with a boxplot\" is overbroad because two numerical variables would also fire it; adding \"and one variable names groups while the other records numerical amounts\" repairs the boundary."
            ],
        },
        2: {
            "shortTitle": "Topic 2: Interpret Performance Evidence",
            "videoPath": "/courses/theoretical-cta-v1/media/topic2.mp4",
            "vttPath": "/courses/theoretical-cta-v1/media/topic2.en.vtt",
            "durationLabel": "3 min 36 sec",
            "passiveIntro": "Golf case recap: Compare annual prize money (money) between tour groups (1 = regular, 2 = senior; rank = position within tour) for the top 30 players in each tour. Watch the Topic 2 explanation on linking think-aloud and work records to a proposed CTA.",
            "callout": [
                "Key takeaway — Omissions in verbal traces: Across multiple protocols, recurring omissions highlight candidate gaps worth testing. However, in any single short think-aloud trace, silence or a suitable plot leaves an unmentioned step uncertain rather than proving it occurred or proving it is unnecessary, because tacit steps often happen silently."
            ],
        },
        3: {
            "shortTitle": "Topic 3: Test and Revise a Model",
            "videoPath": "/courses/theoretical-cta-v1/media/topic3.mp4",
            "vttPath": "/courses/theoretical-cta-v1/media/topic3.en.vtt",
            "durationLabel": "7 min 09 sec",
            "passiveIntro": "Watch the Topic 3 explanation on deriving conditional difficulty predictions, revising a task model when performance data reverse a prediction, and targeting instruction at bottlenecks.",
            "callout": [
                "Key takeaway — Predictions & bottleneck instruction: Predicting that one task is harder than another relies on explicit assumptions (equal difficulty on shared steps, no shortcut bypassing the modeled route, and positive demand from extra steps). When errors expose a hard intermediate transition, target practice directly at eliciting that bottleneck decision rather than supplying its result."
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
                    "text": "Welcome! This short module introduces theoretical cognitive task analysis (CTA)—how learning engineers model the hidden thinking behind a task and refine that model using performance evidence. No prior knowledge of CTA is expected.",
                },
                {
                    "kind": "ordered_list",
                    "items": [
                        "Complete the 10-question Pre-Test: Capture your baseline intuitions before starting the lessons (no feedback is shown on the pre-test).",
                        "Read \"What is Cognitive Task Analysis?\": A quick 1-minute introduction to core CTA terms you will encounter.",
                        "Learn across three topics: Watch each topic's short captioned video explanation and continue to the next topic (with optional hands-on practice available below the Continue button if you want to test yourself).",
                        "Take the Post-Test: Answer 10-question sets with full feedback at the end of each attempt. You can take unlimited attempts with new questions to build mastery.",
                    ],
                },
                {
                    "kind": "callout",
                    "paragraphs": [
                        "Study guideline: Please rely on your own thinking inside this module and do not use external aids such as AI tools."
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
                    "text": "Welcome! This short module introduces theoretical cognitive task analysis (CTA)—how learning engineers model the hidden thinking behind a task and refine that model using performance evidence. No prior knowledge of CTA is expected.",
                },
                {
                    "kind": "ordered_list",
                    "items": [
                        "Complete the 10-question Pre-Test: Capture your baseline intuitions before starting the lessons (no feedback is shown on the pre-test).",
                        "Read \"What is Cognitive Task Analysis?\": A quick 1-minute introduction to core CTA terms you will encounter.",
                        "Learn by doing across three topics: Work through the guided practice activities on each topic page with immediate feedback, then continue to the next topic (with an optional video explanation available below the Continue button if you want extra review).",
                        "Take the Post-Test: Answer 10-question sets with full feedback at the end of each attempt. You can take unlimited attempts with new questions to build mastery.",
                    ],
                },
                {
                    "kind": "callout",
                    "paragraphs": [
                        "Study guideline: Please rely on your own thinking inside this module and do not use external aids such as AI tools."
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
                    "text": "Experts often perform complex tasks smoothly without noticing all the intermediate decisions they make—a phenomenon known as expert blind spot. Cognitive Task Analysis (CTA) makes the mental steps, cues, and decisions required to perform a specific task explicit so instruction and assessments can target what learners actually need.",
                },
                {
                    "kind": "section_heading",
                    "text": "Five key terms used in this module",
                },
                {
                    "kind": "reference_panel",
                    "title": "Core CTA Vocabulary",
                    "mono": False,
                    "lines": [
                        "1. Theoretical vs. Empirical CTA — Theoretical CTA proposes a plausible step-by-step model by analyzing the task itself; empirical CTA tests and refines that model against human performance evidence (such as accuracy patterns, written scratch work, or think-aloud protocols).",
                        "2. Task Endpoints (Initial State → Goal State) — The concrete inputs supplied at the start of one task (initial state) and the finished answer or product requested at the end (goal state), kept distinct from a learner's prior knowledge or long-term learning growth.",
                        "3. Subgoals & Unpacking — Subgoals are intermediate achievements along a task route; unpacking breaks a coarse step into finer subgoals when entering novices cannot yet bridge a hidden transition.",
                        "4. IF–THEN Condition–Action Rules — Explicit rules pairing the task cues and boundary conditions (IF...) with the decision or action to take (THEN...) so actions fire only when appropriate.",
                        "5. Conditional Predictions & Bottlenecks — Comparing two task models predicts relative difficulty under explicit assumptions (such as equal demand on shared steps), and targeted practice isolates the specific bottleneck step where learners struggle.",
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
            else "Continue to Post-Test"
        )

        active_expanded_blocks = extract_practice_blocks(oli[f"89011{t}"], res_to_code)
        passive_opt_cards = build_carousel_cards(extract_practice_blocks(oli[f"89020{t}"], res_to_code))

        video_blocks = [
            {"kind": "paragraph", "text": meta["passiveIntro"]},
            {
                "kind": "video",
                "videoPath": meta["videoPath"],
                "vttPath": meta["vttPath"],
                "durationLabel": meta["durationLabel"],
                "title": f"{meta['shortTitle']} — Video Explanation",
            },
            {"kind": "callout", "paragraphs": meta["callout"]},
        ]

        # Passive Emphasis Topic Page: Video -> Continue button -> Option 2B expandable Optional Practice carousel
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
                "description": "Want to test your understanding before moving on? Open optional practice questions shown one at a time.",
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

        # Active Emphasis Topic Page: All activities expanded inline down the page -> Continue button -> Option 2B expandable Optional Video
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
                "toggleLabel": f"Optional Review: Watch video explanation ({meta['durationLabel']})",
                "description": "Unsure about a concept from the activities? Open the optional video walkthrough for this topic.",
                "containerLabel": "Active Emphasis Optional Video",
                "blocks": [
                    {
                        "kind": "video",
                        "videoPath": meta["videoPath"],
                        "vttPath": meta["vttPath"],
                        "durationLabel": meta["durationLabel"],
                        "title": f"{meta['shortTitle']} — Video Explanation",
                    },
                    {"kind": "callout", "paragraphs": meta["callout"]},
                ],
            },
        }

    # Shared Closed-Book Post-Test (Unlimited Attempts across Form_B .. Form_F)
    pages["post_quiz"] = {
        "slug": "post_quiz",
        "title": "Post-Test",
        "routeKind": "post_quiz",
        "containerLabel": "Post-Test Assessment",
        "blocks": [],
        "referencePages": [],
        "primaryAction": None,
        "optionalAction": None,
    }

    package_doc = {
        "packageId": "theoretical_cta_v1",
        "version": "1.1.0",
        "compiledAt": "2026-11-24T18:30:00Z",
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

    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    raw_bytes = json.dumps(package_doc, indent=2, ensure_ascii=False).encode("utf-8")
    with open(OUT_JSON, "wb") as f:
        f.write(raw_bytes)

    sha = hashlib.sha256(raw_bytes).hexdigest()
    print(f"Compiled {OUT_JSON}")
    print(f"  Size: {len(raw_bytes):,} bytes | SHA-256: {sha}")
    print(f"  Pages: {len(pages)} | Total Activities: {len(activities)} | Pre-Test: {pre_test_form['formId']} | Post-Test Forms: {[q['formId'] for q in post_quiz_forms]}")
    for form in [pre_test_form] + post_quiz_forms:
        keys = []
        for aid in form["activityIds"]:
            act = activities[aid]
            pos = [i for i, c in enumerate(act["choices"]) if c["isCorrect"]][0]
            keys.append("ABC"[pos])
        counts = {k: keys.count(k) for k in "ABC"}
        print(f"  {form['formId']} key sequence: {keys} -> {counts}")


if __name__ == "__main__":
    main()
