#!/usr/bin/env python3
"""
LO 4 (KC_TYPO_HIERARCHY): Apply grouping, white-space proximity ("chunking"), and
coordinated visual hierarchy signals (size, weight, spacing, alignment) so cues
reinforce rather than compete for attention.
Prepares Readability Evaluation Worksheet Criterion 4 (Grouping & Proximity),
Criterion 5 (Visual Hierarchy), & Criterion 8.
"""

from __future__ import annotations

from svg_mockup_lib import SANS_STACK, SERIF_STACK, svg_phone_shell, svg_text_lines

LO4_META = {
    "lo_id": "OBJ_TYPO_HIERARCHY",
    "kc_id": "KC_TYPO_HIERARCHY",
    "kc_title": "Apply grouping, proximity, and visual hierarchy signals without visual competition",
    "slug": "lo4_grouping_hierarchy",
    "topic_number": 4,
    "title": "LO 4: Grouping, Proximity & Visual Hierarchy",
    "container_label": "Topic 4: Grouping & Visual Hierarchy",
    "TargetKeys": ["b", "a", "c", "b", "a", "c", "a"],
}

LO4_LESSON_BLOCKS = [
    {
        "kind": "callout",
        "paragraphs": [
            "Learning Objective 4 (Prepares Worksheet Criteria 4 & 5 — Grouping, Proximity & Visual Hierarchy): Evaluate how white-space chunking groups related content and how size, weight, color, capitalization, and indentation create a clear scanning path without competing signals. Complete all 7 practice assessments below to unlock Page 5."
        ],
    },
    {
        "kind": "paragraph",
        "text": (
            "Readers rarely read mobile screens word-for-word from top to bottom first; instead, they scan visual landmarks "
            "to grasp structure and locate high-priority information. Proximity (white-space grouping) shows which elements "
            "belong together, while visual hierarchy orders elements by importance."
        ),
    },
    {
        "kind": "concept_cards",
        "title": "Core Rules for Grouping, Proximity & Hierarchy",
        "cards": [
            {
                "badge": "Proximity & Chunking",
                "title": "Keep Internal Spacing Tighter Than External Spacing",
                "body": (
                    "Place a section heading noticeably closer to the paragraph below it than to the section above it. "
                    "Generous white space between distinct content chunks clarifies information structure immediately."
                ),
            },
            {
                "badge": "Signal Restraint",
                "title": "Coordinate Signals; Avoid 'When Everything Shouts, Nothing Is Heard'",
                "body": (
                    "Combine size, weight, color, and position purposefully to establish primary, secondary, and tertiary focal levels. "
                    "Over-bolding entire sentences or stacking four emphasis styles on one phrase creates visual noise."
                ),
            },
            {
                "badge": "Indentation & Caps",
                "title": "Use Indentation for Nesting and All-Caps Only for Short Labels",
                "body": (
                    "Indent sub-steps beneath parent list items to reinforce structural nesting. Restrict ALL CAPS to brief "
                    "1–3 word eyebrows or badges, because long uppercase sentences flatten ascender/descender word shapes."
                ),
            },
        ],
    },
]


# --- SVG Renderers for LO 4 (7 items x 3 designs = 21 SVGs) ---

def _l4_q1_correct() -> str:
    # Tight space below each heading (14px), generous space (28px) before next section heading
    inner = f"""
  <text x="34" y="48" font-family="{SANS_STACK}" font-size="11.5" font-weight="700" fill="#0F172A">1. Key Terms</text>
  {svg_text_lines(["Variance measures spread around the sample mean."], 34, 63, 14, font_size=9.6, fill="#475569")}

  <text x="34" y="96" font-family="{SANS_STACK}" font-size="11.5" font-weight="700" fill="#0F172A">2. Worked Example</text>
  {svg_text_lines(["Compare two lab sections with identical medians", "and contrasting interquartile ranges."], 34, 111, 14, font_size=9.6, fill="#475569")}

  <text x="34" y="158" font-family="{SANS_STACK}" font-size="11.5" font-weight="700" fill="#0F172A">3. Practice Check</text>
  {svg_text_lines(["Compute sample standard deviation for dataset B."], 34, 173, 14, font_size=9.6, fill="#475569")}
"""
    return svg_phone_shell(inner)


def _l4_q1_floating_headings() -> str:
    # Heading sits closer to PREVIOUS paragraph (11px) than to its OWN paragraph (26px)!
    inner = f"""
  <text x="34" y="46" font-family="{SANS_STACK}" font-size="11.5" font-weight="700" fill="#0F172A">1. Key Terms</text>
  {svg_text_lines(["Variance measures spread around the sample mean."], 34, 72, 14, font_size=9.6, fill="#475569")}
  <text x="34" y="85" font-family="{SANS_STACK}" font-size="11.5" font-weight="700" fill="#0F172A">2. Worked Example</text>
  {svg_text_lines(["Compare two lab sections with identical medians", "and contrasting interquartile ranges."], 34, 112, 14, font_size=9.6, fill="#475569")}
  <text x="34" y="139" font-family="{SANS_STACK}" font-size="11.5" font-weight="700" fill="#0F172A">3. Practice Check</text>
  {svg_text_lines(["Compute sample standard deviation for dataset B."], 34, 166, 14, font_size=9.6, fill="#475569")}
"""
    return svg_phone_shell(inner)


def _l4_q1_zero_chunking() -> str:
    # Cramped uniform spacing with zero separation between sections
    inner = f"""
  <text x="34" y="48" font-family="{SANS_STACK}" font-size="10.2" font-weight="700" fill="#0F172A">1. Key Terms</text>
  <text x="34" y="61" font-family="{SANS_STACK}" font-size="9.6" fill="#475569">Variance measures spread around the sample mean.</text>
  <text x="34" y="74" font-family="{SANS_STACK}" font-size="10.2" font-weight="700" fill="#0F172A">2. Worked Example</text>
  <text x="34" y="87" font-family="{SANS_STACK}" font-size="9.6" fill="#475569">Compare two lab sections with identical medians</text>
  <text x="34" y="100" font-family="{SANS_STACK}" font-size="9.6" fill="#475569">and contrasting interquartile ranges.</text>
  <text x="34" y="113" font-family="{SANS_STACK}" font-size="10.2" font-weight="700" fill="#0F172A">3. Practice Check</text>
  <text x="34" y="126" font-family="{SANS_STACK}" font-size="9.6" fill="#475569">Compute sample standard deviation for dataset B.</text>
"""
    return svg_phone_shell(inner)


def _l4_q2_correct() -> str:
    # 2 key terms in clean bold weight at matching body size
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="15.5" font-weight="700" fill="#0F172A">Cellular Respiration</text>
  <text x="34" y="80" font-family="{SANS_STACK}" font-size="10.4" fill="#334155">Cells break down glucose via <tspan font-weight="700" fill="#0F172A">glycolysis</tspan> inside</text>
  <text x="34" y="97" font-family="{SANS_STACK}" font-size="10.4" fill="#334155">the cytosol before <tspan font-weight="700" fill="#0F172A">oxidative phosphorylation</tspan></text>
  <text x="34" y="114" font-family="{SANS_STACK}" font-size="10.4" fill="#334155">generates ATP across mitochondrial membranes.</text>
"""
    return svg_phone_shell(inner)


def _l4_q2_over_bolded() -> str:
    # Almost every word bolded so nothing stands out
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="15.5" font-weight="700" fill="#0F172A">Cellular Respiration</text>
  <text x="34" y="80" font-family="{SANS_STACK}" font-size="10.4" font-weight="700" fill="#0F172A">Cells break down glucose via glycolysis inside</text>
  <text x="34" y="97" font-family="{SANS_STACK}" font-size="10.4" font-weight="700" fill="#0F172A">the cytosol before oxidative phosphorylation</text>
  <text x="34" y="114" font-family="{SANS_STACK}" font-size="10.4" fill="#334155">generates <tspan font-weight="700" fill="#0F172A">ATP across mitochondrial membranes.</tspan></text>
"""
    return svg_phone_shell(inner)


def _l4_q2_oversized_inline_jumps() -> str:
    # Inline terms jump to 15px bold italic underlined, breaking line height rhythm
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="15.5" font-weight="700" fill="#0F172A">Cellular Respiration</text>
  <text x="34" y="84" font-family="{SANS_STACK}" font-size="10.2" fill="#334155">Cells split glucose via <tspan font-size="15.5" font-weight="800" font-style="italic" text-decoration="underline" fill="#DC2626">GLYCOLYSIS</tspan></text>
  <text x="34" y="110" font-family="{SANS_STACK}" font-size="10.2" fill="#334155">before <tspan font-size="15" font-weight="800" font-style="italic" text-decoration="underline" fill="#DC2626">PHOSPHORYLATION</tspan> makes ATP.</text>
"""
    return svg_phone_shell(inner)


def _l4_q3_correct() -> str:
    # Lab safety procedures with indented sub-steps
    inner = f"""
  <text x="34" y="50" font-family="{SANS_STACK}" font-size="15" font-weight="700" fill="#0F172A">Wet-Lab Safety Checklist</text>
  <text x="34" y="76" font-family="{SANS_STACK}" font-size="11" font-weight="700" fill="#1E293B">1. Personal Protective Gear</text>
  <text x="52" y="93" font-family="{SANS_STACK}" font-size="9.6" fill="#475569">• Fasten splash-rated side-shield goggles</text>
  <text x="52" y="108" font-family="{SANS_STACK}" font-size="9.6" fill="#475569">• Wear nitrile gloves before opening reagents</text>

  <text x="34" y="134" font-family="{SANS_STACK}" font-size="11" font-weight="700" fill="#1E293B">2. Fume Hood Verification</text>
  <text x="52" y="151" font-family="{SANS_STACK}" font-size="9.6" fill="#475569">• Confirm airflow gauge reads above 100 fpm</text>
  <text x="52" y="166" font-family="{SANS_STACK}" font-size="9.6" fill="#475569">• Lower sash below the marked safety arrow</text>
"""
    return svg_phone_shell(inner)


def _l4_q3_unindented_flat() -> str:
    inner = f"""
  <text x="34" y="50" font-family="{SANS_STACK}" font-size="15" font-weight="700" fill="#0F172A">Wet-Lab Safety Checklist</text>
  <text x="34" y="76" font-family="{SANS_STACK}" font-size="10.5" font-weight="600" fill="#1E293B">1. Personal Protective Gear</text>
  <text x="34" y="93" font-family="{SANS_STACK}" font-size="9.8" fill="#475569">Fasten splash-rated side-shield goggles</text>
  <text x="34" y="110" font-family="{SANS_STACK}" font-size="9.8" fill="#475569">Wear nitrile gloves before opening reagents</text>
  <text x="34" y="127" font-family="{SANS_STACK}" font-size="10.5" font-weight="600" fill="#1E293B">2. Fume Hood Verification</text>
  <text x="34" y="144" font-family="{SANS_STACK}" font-size="9.8" fill="#475569">Confirm airflow gauge reads above 100 fpm</text>
  <text x="34" y="161" font-family="{SANS_STACK}" font-size="9.8" fill="#475569">Lower sash below the marked safety arrow</text>
"""
    return svg_phone_shell(inner)


def _l4_q3_reverse_indent() -> str:
    # Main steps indented deeper than sub-steps
    inner = f"""
  <text x="34" y="50" font-family="{SANS_STACK}" font-size="15" font-weight="700" fill="#0F172A">Wet-Lab Safety Checklist</text>
  <text x="72" y="76" font-family="{SANS_STACK}" font-size="11" font-weight="700" fill="#1E293B">1. Personal Protective Gear</text>
  <text x="34" y="93" font-family="{SANS_STACK}" font-size="9.6" fill="#475569">• Fasten splash-rated side-shield goggles</text>
  <text x="34" y="108" font-family="{SANS_STACK}" font-size="9.6" fill="#475569">• Wear nitrile gloves before opening reagents</text>
  <text x="72" y="134" font-family="{SANS_STACK}" font-size="11" font-weight="700" fill="#1E293B">2. Fume Hood Verification</text>
  <text x="34" y="151" font-family="{SANS_STACK}" font-size="9.6" fill="#475569">• Confirm airflow gauge reads above 100 fpm</text>
"""
    return svg_phone_shell(inner)


def _l4_q4_correct() -> str:
    # ALL CAPS only on short unit badge
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="9" font-weight="700" fill="#2563EB" letter-spacing="1.2px">UNIT 02</text>
  <text x="34" y="74" font-family="{SANS_STACK}" font-size="16" font-weight="700" fill="#0F172A">Designing Accessible Form Labels</text>
  {svg_text_lines([
      "Persistent visible labels above text inputs help",
      "learners verify required fields after typing, whereas",
      "placeholder-only hints vanish on focus.",
  ], 34, 100, 16.5, font_size=10.3, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l4_q4_allcaps_body() -> str:
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="9.5" font-weight="600" fill="#2563EB">Unit 02</text>
  <text x="34" y="74" font-family="{SANS_STACK}" font-size="16" font-weight="700" fill="#0F172A">Designing Accessible Form Labels</text>
  {svg_text_lines([
      "PERSISTENT VISIBLE LABELS ABOVE TEXT INPUTS",
      "HELP LEARNERS VERIFY REQUIRED FIELDS AFTER",
      "TYPING, WHEREAS PLACEHOLDER-ONLY HINTS",
      "VANISH IMMEDIATELY ON INPUT FOCUS.",
  ], 34, 100, 16.5, font_size=9.5, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l4_q4_allcaps_everything() -> str:
    inner = f"""
  <text x="34" y="50" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#2563EB">UNIT 02</text>
  <text x="34" y="70" font-family="{SANS_STACK}" font-size="13.5" font-weight="800" fill="#0F172A">DESIGNING ACCESSIBLE FORM</text>
  <text x="34" y="87" font-family="{SANS_STACK}" font-size="13.5" font-weight="800" fill="#0F172A">LABELS FOR MOBILE SCREENS</text>
  {svg_text_lines([
      "PERSISTENT VISIBLE LABELS ABOVE TEXT INPUTS",
      "HELP LEARNERS VERIFY REQUIRED FIELDS AFTER",
      "TYPING INTO MOBILE APPLICATION FORMS.",
  ], 34, 112, 16, font_size=9.5, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l4_q5_correct() -> str:
    # Clear 3-level hierarchy on UX Workshop event card
    inner = f"""
  <rect x="30" y="38" width="300" height="202" rx="10" fill="#F8FAFC" stroke="#E2E8F0" />
  <text x="44" y="60" font-family="{SANS_STACK}" font-size="8.8" font-weight="700" fill="#2563EB" letter-spacing="1px">HCII STUDIO SEMINAR</text>
  <text x="44" y="84" font-family="{SANS_STACK}" font-size="17.5" font-weight="800" fill="#0F172A">Mobile Grid Critique Lab</text>
  <text x="44" y="104" font-family="{SANS_STACK}" font-size="10" font-weight="500" fill="#64748B">Friday, Oct 18 · 2:00 PM · Newell-Simon 3305</text>
  {svg_text_lines([
      "Bring two app screenshots to evaluate typographic",
      "scale, leading, and column alignment with peers.",
  ], 44, 130, 15.5, font_size=10, fill="#334155")}
  <rect x="44" y="182" width="136" height="36" rx="7" fill="#0F172A" />
  <text x="112" y="204" font-family="{SANS_STACK}" font-size="10.5" font-weight="600" fill="#FFFFFF" text-anchor="middle">Reserve Seat</text>
"""
    return svg_phone_shell(inner)


def _l4_q5_competing_shouting() -> str:
    # Every single element huge, bold, boxed, competing
    inner = f"""
  <rect x="30" y="38" width="300" height="202" rx="10" fill="#FFFBEB" stroke="#F59E0B" stroke-width="2" />
  <rect x="40" y="46" width="280" height="24" rx="4" fill="#DC2626" />
  <text x="180" y="62" font-family="{SANS_STACK}" font-size="11.5" font-weight="800" fill="#FFFFFF" text-anchor="middle">HCII STUDIO SEMINAR!</text>
  <text x="40" y="90" font-family="{SANS_STACK}" font-size="15" font-weight="800" fill="#0F172A">MOBILE GRID CRITIQUE LAB</text>
  <text x="40" y="112" font-family="{SANS_STACK}" font-size="13.5" font-weight="800" fill="#1D4ED8">FRIDAY OCT 18 · 2:00 PM!</text>
  <text x="40" y="136" font-family="{SANS_STACK}" font-size="12" font-weight="800" fill="#0F172A">BRING TWO APP SCREENSHOTS</text>
  <text x="40" y="154" font-family="{SANS_STACK}" font-size="12" font-weight="800" fill="#0F172A">FOR PEER CRITIQUE!</text>
  <rect x="40" y="176" width="280" height="44" rx="7" fill="#16A34A" />
  <text x="180" y="203" font-family="{SANS_STACK}" font-size="14" font-weight="900" fill="#FFFFFF" text-anchor="middle">RESERVE SEAT NOW</text>
"""
    return svg_phone_shell(inner)


def _l4_q5_inverted_metadata() -> str:
    # Room number & timestamp huge while Event Title tiny gray
    inner = f"""
  <rect x="30" y="38" width="300" height="202" rx="10" fill="#F8FAFC" stroke="#E2E8F0" />
  <text x="44" y="64" font-family="{SANS_STACK}" font-size="18.5" font-weight="800" fill="#0F172A">Newell-Simon Room 3305</text>
  <text x="44" y="88" font-family="{SANS_STACK}" font-size="15" font-weight="700" fill="#2563EB">2:00 PM Eastern Time</text>
  <text x="44" y="112" font-family="{SANS_STACK}" font-size="9.5" fill="#94A3B8">Mobile Grid Critique Lab · HCII Seminar</text>
  {svg_text_lines([
      "Bring two app screenshots to evaluate typographic",
      "scale, leading, and column alignment with peers.",
  ], 44, 136, 15.5, font_size=10, fill="#334155")}
  <text x="44" y="196" font-family="{SANS_STACK}" font-size="9.5" fill="#94A3B8">Reserve Seat</text>
"""
    return svg_phone_shell(inner)


def _l4_q6_correct() -> str:
    # Narration in clean sans + equal-rank expert quote in indented tinted serif card at matched scale
    inner = f"""
  <text x="34" y="50" font-family="{SANS_STACK}" font-size="15" font-weight="700" fill="#0F172A">Field Observation Notes</text>
  {svg_text_lines([
      "Hospital nurses cross-check infusion pump rates",
      "against printed wristbands during shift handoffs.",
  ], 34, 74, 15.5, font_size=10.0, fill="#334155")}
  <rect x="34" y="106" width="292" height="58" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
  <text x="46" y="126" font-family="{SERIF_STACK}" font-size="10.2" font-style="italic" fill="#1E293B">“During a midnight code, decimal points on</text>
  <text x="46" y="143" font-family="{SERIF_STACK}" font-size="10.2" font-style="italic" fill="#1E293B">dim LCD screens are easy to misread.”</text>
  {svg_text_lines([
      "High-contrast tabular numerals reduce dosing",
      "entry errors under low-light ward conditions.",
  ], 34, 184, 15.5, font_size=10.0, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l4_q6_oversized_quote() -> str:
    inner = f"""
  <text x="34" y="48" font-family="{SANS_STACK}" font-size="13" font-weight="600" fill="#475569">Field Observation Notes</text>
  <text x="34" y="68" font-family="{SANS_STACK}" font-size="9.2" fill="#64748B">Hospital nurses cross-check infusion pump rates.</text>
  <text x="34" y="98" font-family="{SANS_STACK}" font-size="17.5" font-weight="900" fill="#0F172A">“DECIMAL POINTS ON DIM</text>
  <text x="34" y="120" font-family="{SANS_STACK}" font-size="17.5" font-weight="900" fill="#0F172A">SCREENS ARE MISREAD!”</text>
  <text x="34" y="148" font-family="{SANS_STACK}" font-size="9.2" fill="#64748B">High-contrast tabular numerals reduce errors.</text>
"""
    return svg_phone_shell(inner)


def _l4_q6_four_typefaces_rainbow() -> str:
    inner = f"""
  <text x="34" y="50" font-family="{SERIF_STACK}" font-size="15" font-weight="700" fill="#7E22CE">Field Observation Notes</text>
  <text x="34" y="74" font-family="{SANS_STACK}" font-size="10.0" fill="#047857">Hospital nurses cross-check infusion pump rates</text>
  <text x="34" y="90" font-family="{SANS_STACK}" font-size="10.0" fill="#047857">against printed wristbands during shift handoffs.</text>
  <text x="34" y="114" font-family="{SERIF_STACK}" font-size="10.5" fill="#DC2626">“During a midnight code, decimal points on</text>
  <text x="34" y="130" font-family="{SERIF_STACK}" font-size="10.5" fill="#DC2626">dim LCD screens are easy to misread.”</text>
  <text x="34" y="156" font-family="{SANS_STACK}" font-size="10.0" font-style="italic" fill="#1D4ED8">High-contrast tabular numerals reduce dosing</text>
  <text x="34" y="172" font-family="{SANS_STACK}" font-size="10.0" font-style="italic" fill="#1D4ED8">entry errors under low-light ward conditions.</text>
"""
    return svg_phone_shell(inner)


def _l4_q7_correct() -> str:
    # 3 clearly chunked transit advisory cards with tight internal grouping + clean white space between cards
    inner = f"""
  <text x="34" y="48" font-family="{SANS_STACK}" font-size="14.5" font-weight="700" fill="#0F172A">Live Service Alerts</text>

  <rect x="34" y="60" width="292" height="54" rx="6" fill="#F8FAFC" stroke="#E2E8F0" />
  <text x="44" y="77" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#1D4ED8">61C · McKeesport</text>
  <text x="272" y="77" font-family="{SANS_STACK}" font-size="8.5" fill="#64748B">4m ago</text>
  <text x="44" y="95" font-family="{SANS_STACK}" font-size="9.5" fill="#334155">Detour via Forbes Ave due to utility work.</text>

  <rect x="34" y="124" width="292" height="54" rx="6" fill="#F8FAFC" stroke="#E2E8F0" />
  <text x="44" y="141" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#1D4ED8">71B · Highland Park</text>
  <text x="272" y="141" font-family="{SANS_STACK}" font-size="8.5" fill="#64748B">11m ago</text>
  <text x="44" y="159" font-family="{SANS_STACK}" font-size="9.5" fill="#334155">Running on schedule across all East End stops.</text>

  <rect x="34" y="188" width="292" height="54" rx="6" fill="#F8FAFC" stroke="#E2E8F0" />
  <text x="44" y="205" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#1D4ED8">P1 · East Busway</text>
  <text x="272" y="205" font-family="{SANS_STACK}" font-size="8.5" fill="#64748B">19m ago</text>
  <text x="44" y="223" font-family="{SANS_STACK}" font-size="9.5" fill="#334155">Boarding shifted to Platform B at Negley.</text>
"""
    return svg_phone_shell(inner)


def _l4_q7_unchunked_stream() -> str:
    inner = f"""
  <text x="34" y="48" font-family="{SANS_STACK}" font-size="14.5" font-weight="700" fill="#0F172A">Live Service Alerts</text>
  {svg_text_lines([
      "61C McKeesport · 4m ago",
      "Detour via Forbes Ave due to utility work.",
      "71B Highland Park · 11m ago",
      "Running on schedule across all East End stops.",
      "P1 East Busway · 19m ago",
      "Boarding shifted to Platform B at Negley.",
  ], 34, 72, 22, font_size=9.6, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l4_q7_misgrouped_dividers() -> str:
    # Dividers placed BETWEEN route name and its own alert message, grouping route 1 message with route 2 title!
    inner = f"""
  <text x="34" y="48" font-family="{SANS_STACK}" font-size="14.5" font-weight="700" fill="#0F172A">Live Service Alerts</text>
  <text x="34" y="70" font-family="{SANS_STACK}" font-size="9.8" font-weight="700" fill="#1D4ED8">61C · McKeesport (4m ago)</text>
  <line x1="34" y1="78" x2="326" y2="78" stroke="#94A3B8" stroke-width="1.5" />
  <text x="34" y="98" font-family="{SANS_STACK}" font-size="9.5" fill="#334155">Detour via Forbes Ave due to utility work.</text>
  <text x="34" y="114" font-family="{SANS_STACK}" font-size="9.8" font-weight="700" fill="#1D4ED8">71B · Highland Park (11m ago)</text>
  <line x1="34" y1="122" x2="326" y2="122" stroke="#94A3B8" stroke-width="1.5" />
  <text x="34" y="142" font-family="{SANS_STACK}" font-size="9.5" fill="#334155">Running on schedule across all East End stops.</text>
  <text x="34" y="158" font-family="{SANS_STACK}" font-size="9.8" font-weight="700" fill="#1D4ED8">P1 · East Busway (19m ago)</text>
"""
    return svg_phone_shell(inner)


LO4_ITEMS = [
    {
        "num": 1,
        "stem": (
            "A mobile statistics lesson contains three sequential sections: 'Key Terms', 'Worked Example', and 'Practice Check'. "
            "How should vertical white space be distributed to group each heading with its own content?"
        ),
        "correct": {
            "verbal": "Use tighter vertical spacing between each heading and its own paragraph, and wider white space between sections",
            "svg": _l4_q1_correct,
            "alt": "Statistics screen where each bold heading sits close above its own text and generous white space separates the three sections.",
            "feedback": (
                "Correct. Proximity binds elements that sit closest together; tighter internal spacing paired with wider "
                "inter-section spacing makes the three content chunks immediately scannable."
            ),
        },
        "distractors": [
            {
                "verbal": "Place each section heading closer to the bottom of the preceding paragraph than to the paragraph it introduces",
                "svg": _l4_q1_floating_headings,
                "alt": "Statistics screen where Heading 2 sits right beneath Section 1's text with a wide blank gap above Section 2's text.",
                "feedback": (
                    "Not quite. Placing a heading closer to the preceding paragraph causes Gestalt proximity to attach "
                    "the heading visually to the wrong content block."
                ),
            },
            {
                "verbal": "Apply identical compact 13px spacing across headings and body lines so the entire lesson forms one dense block",
                "svg": _l4_q1_zero_chunking,
                "alt": "Statistics screen with zero extra white space between sections so all three sections fuse into one tight block.",
                "feedback": (
                    "Not quite. Uniform tight spacing removes structural chunking and forces learners to read line-by-line "
                    "to discover where one section ends and the next begins."
                ),
            },
        ],
        "explanation": "Effective proximity ('chunking') pairs tight spacing within a group with generous white space between distinct groups.",
    },
    {
        "num": 2,
        "stem": (
            "Within a three-line mobile biology paragraph on cellular respiration, you want two new vocabulary terms "
            "('glycolysis' and 'oxidative phosphorylation') to stand out cleanly. Which emphasis strategy works best?"
        ),
        "correct": {
            "verbal": "Set strictly the two new vocabulary terms in dark bold weight at the exact same font size as body prose",
            "svg": _l4_q2_correct,
            "alt": "Cellular Respiration paragraph with only glycolysis and oxidative phosphorylation set in clean dark bold at matching body size.",
            "feedback": (
                "Correct. Applying a single restrained weight change selectively to two key terms creates crisp figure-ground "
                "contrast without disrupting baseline spacing."
            ),
        },
        "distractors": [
            {
                "verbal": "Set nearly every phrase across all three lines in bold weight so learners treat the whole passage as important",
                "svg": _l4_q2_over_bolded,
                "alt": "Cellular Respiration paragraph where almost all words across three lines are bolded.",
                "feedback": (
                    "Not quite. Bolding nearly the entire paragraph cancels out contrast—when everything is emphasized, "
                    "no specific vocabulary term stands out."
                ),
            },
            {
                "verbal": "Enlarge both terms to 15px uppercase red bold italic underlined text inside the 10px paragraph",
                "svg": _l4_q2_oversized_inline_jumps,
                "alt": "Cellular Respiration paragraph interrupted by giant red bold italic underlined uppercase words.",
                "feedback": (
                    "Not quite. Stacking five competing emphasis signals mid-sentence breaks vertical line rhythm and "
                    "creates jarring visual clutter."
                ),
            },
        ],
        "explanation": "Restrained, selective emphasis (one clear signal on 2–3 terms) directs attention without disrupting reading flow.",
    },
    {
        "num": 3,
        "stem": (
            "A mobile chemistry lab-safety screen lists two numbered main procedures, each containing two bulleted sub-steps "
            "set in slightly smaller type. Which spatial treatment best clarifies this parent-child relationship?"
        ),
        "correct": {
            "verbal": "Indent each pair of bulleted sub-steps inward from the left margin beneath its numbered parent procedure",
            "svg": _l4_q3_correct,
            "alt": "Wet-Lab Safety Checklist with numbered bold main steps at the left margin and smaller bulleted sub-steps indented beneath each parent.",
            "feedback": (
                "Correct. Combining horizontal indentation with weight and size contrast reinforces containment so "
                "scanners immediately see which sub-steps belong under each procedure."
            ),
        },
        "distractors": [
            {
                "verbal": "Align numbered main procedures and sub-steps on the exact same left margin with uniform vertical gaps",
                "svg": _l4_q3_unindented_flat,
                "alt": "Wet-Lab Safety Checklist with main steps and sub-steps flush at x=34 with equal vertical spacing.",
                "feedback": (
                    "Not quite. Relying on a subtle size difference alone without indentation or grouping gaps makes "
                    "nested sub-steps read like top-level sibling items."
                ),
            },
            {
                "verbal": "Indent the numbered main procedures inward while placing their child sub-steps out at the far-left margin",
                "svg": _l4_q3_reverse_indent,
                "alt": "Wet-Lab Safety Checklist where main numbered headings are indented rightward while child bullets stick out on the left.",
                "feedback": (
                    "Not quite. Indenting parent headers deeper than child sub-steps contradicts standard outline "
                    "conventions and obscures structural nesting."
                ),
            },
        ],
        "explanation": "Horizontal indentation pairs with typographic scale to communicate parent-child hierarchy in structured lists.",
    },
    {
        "num": 4,
        "stem": (
            "A mobile lesson screen contains a short two-word unit label ('Unit 02'), a five-word lesson title, and a "
            "three-line explanatory paragraph. Where is uppercase (ALL CAPS) styling effective without hurting readability?"
        ),
        "correct": {
            "verbal": "Apply uppercase styling strictly to the short 'UNIT 02' eyebrow label while keeping title and body mixed-case",
            "svg": _l4_q4_correct,
            "alt": "Mobile card with short blue uppercase UNIT 02 label, mixed-case bold title Designing Accessible Form Labels, and mixed-case body text.",
            "feedback": (
                "Correct. Short two-word badges read effortlessly in all-caps, whereas preserving mixed-case ascenders "
                "and descenders on titles and paragraphs keeps longer text scannable."
            ),
        },
        "distractors": [
            {
                "verbal": "Keep the unit label and title mixed-case while setting the entire three-line body paragraph in uppercase",
                "svg": _l4_q4_allcaps_body,
                "alt": "Mobile card with mixed-case heading above a four-line paragraph set entirely in dense uppercase letters.",
                "feedback": (
                    "Not quite. Setting multi-line paragraphs in all-caps replaces varied word silhouettes with uniform "
                    "rectangular blocks, slowing reading speed."
                ),
            },
            {
                "verbal": "Set the unit label, the multi-line lesson title, and the entire explanatory paragraph in uppercase",
                "svg": _l4_q4_allcaps_everything,
                "alt": "Mobile card where the unit label, two-line heading, and three-line body paragraph are all uppercase.",
                "feedback": (
                    "Not quite. Applying all-caps across titles and body paragraphs flattens word-shape cues and makes "
                    "every level of text feel equally loud."
                ),
            },
        ],
        "explanation": "Reserve ALL CAPS for brief 1–3 word labels or badges; keep multi-word headings and body paragraphs mixed-case.",
    },
    {
        "num": 5,
        "stem": (
            "A mobile campus-events card displays a series category, workshop title ('Mobile Grid Critique Lab'), date/room "
            "metadata, two-line summary, and 'Reserve Seat' button. Which hierarchy creates the clearest visual path?"
        ),
        "correct": {
            "verbal": "Give the workshop title dominant weight, mute the metadata, set calm body prose, and use one solid button",
            "svg": _l4_q5_correct,
            "alt": "Clean event card where Mobile Grid Critique Lab is dominant, date/room is muted slate, prose is readable, and Reserve Seat is a dark button.",
            "feedback": (
                "Correct. Coordinated size, weight, and color contrast guides the eye smoothly from the workshop title "
                "to logistics, context, and the single primary call-to-action."
            ),
        },
        "distractors": [
            {
                "verbal": "Style the banner, title, date, summary, and button in competing bold uppercase banners and bright colors",
                "svg": _l4_q5_competing_shouting,
                "alt": "Loud yellow event card with red, blue, black, and green bold uppercase banners competing for attention.",
                "feedback": (
                    "Not quite. Giving every line maximum weight, uppercase letters, and saturated colors causes signals "
                    "to compete, creating visual confusion."
                ),
            },
            {
                "verbal": "Make the room number and afternoon timestamp largest while shrinking the workshop title into pale gray text",
                "svg": _l4_q5_inverted_metadata,
                "alt": "Event card where Newell-Simon Room 3305 is 18.5px bold while the actual workshop title is tiny 9.5px pale gray.",
                "feedback": (
                    "Not quite. Elevating secondary room logistics above the workshop title obscures what the event is "
                    "actually about during rapid scanning."
                ),
            },
        ],
        "explanation": "Visual hierarchy works when size, weight, and color cooperate to establish an unmistakable primary->secondary->tertiary path.",
    },
    {
        "num": 6,
        "stem": (
            "A clinical design case study interleaves explanatory prose with a verbatim nurse interview quote. Both carry "
            "equal informational weight, yet readers need to tell narration apart from quotation immediately. Which design works best?"
        ),
        "correct": {
            "verbal": "Pair sans-serif narration with an italic serif quote inside a subtly tinted card at matched reading size",
            "svg": _l4_q6_correct,
            "alt": "Field Observation screen pairing sans-serif prose with a matched-size italic serif nurse quote inside a subtle bordered card.",
            "feedback": (
                "Correct. Contrasting serif italics inside a subtle container separates the speaker's voice cleanly "
                "from narration without inflating the quote to headline prominence."
            ),
        },
        "distractors": [
            {
                "verbal": "Enlarge the nurse quote into heavy 18px uppercase bold display type while shrinking narration to pale gray",
                "svg": _l4_q6_oversized_quote,
                "alt": "Field Observation screen where the quote is 17.5px heavy uppercase black type overpowering tiny 9px gray prose.",
                "feedback": (
                    "Not quite. Treating an equal-weight interview excerpt like a giant banner headline distorts the "
                    "page hierarchy and sidelining surrounding context."
                ),
            },
            {
                "verbal": "Assign purple, green, crimson, and royal-blue ink colors to the title, first paragraph, quote, and second paragraph",
                "svg": _l4_q6_four_typefaces_rainbow,
                "alt": "Field Observation screen using four bright ink colors—purple, green, red, and blue—across consecutive paragraphs.",
                "feedback": (
                    "Not quite. Arbitrary rainbow ink colors across paragraphs fragment cohesion and trigger false "
                    "semantic meanings such as error states or hyperlinks."
                ),
            },
        ],
        "explanation": "Subtle typeface/style contrast and containment distinguish parallel content streams without distorting importance hierarchy.",
    },
    {
        "num": 7,
        "stem": (
            "A mobile transit app lists live service alerts for three bus routes (route badge, timestamp, and one-line status). "
            "How should grouping and white space organize these three alerts?"
        ),
        "correct": {
            "verbal": "Group each route badge, timestamp, and status inside a self-contained card separated from neighboring routes by white space",
            "svg": _l4_q7_correct,
            "alt": "Live Service Alerts screen with three distinct rounded cards, each grouping its route number, timestamp, and status message.",
            "feedback": (
                "Correct. Enclosing related fields inside spaced cards uses common region and proximity so riders scan "
                "their bus route's status without cross-reading adjacent alerts."
            ),
        },
        "distractors": [
            {
                "verbal": "List all route names and status lines with identical 22px spacing and no containers or weight contrast",
                "svg": _l4_q7_unchunked_stream,
                "alt": "Live Service Alerts screen showing six plain lines spaced evenly at 22px with zero grouping or contrast.",
                "feedback": (
                    "Not quite. Uniform spacing without visual chunking blurs boundaries between consecutive alerts, "
                    "making riders work harder to pair a route with its status."
                ),
            },
            {
                "verbal": "Insert dark horizontal divider lines directly between each route's header and its own status description",
                "svg": _l4_q7_misgrouped_dividers,
                "alt": "Live Service Alerts screen where horizontal lines slice each route title apart from its own status and group it with the next route.",
                "feedback": (
                    "Not quite. Placing a divider rule between a route header and its own status splits related data "
                    "apart and falsely groups one route's status with the next route's title."
                ),
            },
        ],
        "explanation": "Chunking via white space and containers must group fields belonging to the same item while separating distinct items.",
    },
]
