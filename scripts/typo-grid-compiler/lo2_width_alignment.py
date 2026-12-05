#!/usr/bin/env python3
"""
LO 2 (KC_TYPO_WIDTH_ALIGN): Evaluate horizontal alignment (flush-left, centered,
justified, flush-right) and comfortable line length (measure) to organize paragraphs.
Prepares Readability Evaluation Worksheet Criterion 2 (Horizontal Alignment & Line Length) & Criterion 8.
"""

from __future__ import annotations

from svg_mockup_lib import (
    SANS_STACK,
    SERIF_STACK,
    svg_desktop_shell,
    svg_justified_line,
    svg_phone_shell,
    svg_text_lines,
)

LO2_META = {
    "lo_id": "OBJ_TYPO_WIDTH_ALIGN",
    "kc_id": "KC_TYPO_WIDTH_ALIGN",
    "kc_title": "Evaluate horizontal alignment and comfortable line length in paragraphs",
    "slug": "lo2_width_alignment",
    "topic_number": 2,
    "title": "LO 2: Horizontal Alignment & Line Length",
    "container_label": "Topic 2: Alignment & Line Width",
    "TargetKeys": ["a", "c", "b", "a", "c", "b", "a"],
}

LO2_LESSON_BLOCKS = [
    {
        "kind": "callout",
        "paragraphs": [
            "Learning Objective 2 (Prepares Worksheet Criterion 2 — Horizontal Alignment & Line Length): Evaluate whether horizontal alignment fits the amount of text and whether line length (measure) keeps horizontal eye sweeps comfortable. Complete all 7 practice assessments below to unlock Page 3."
        ],
    },
    {
        "kind": "paragraph",
        "text": (
            "Horizontal alignment and line length (measure) govern how effortlessly a reader's eye sweeps across a line and "
            "locates the beginning of the next line. On digital screens, excessively wide lines tire the eye and cause readers "
            "to lose their place on the return sweep, while overly narrow columns chop sentences into fragmented phrases."
        ),
    },
    {
        "kind": "concept_cards",
        "title": "Core Rules for Paragraph Width, Alignment & Hyphenation",
        "cards": [
            {
                "badge": "Line Length",
                "title": "Keep Body Measure Around 45–75 Characters",
                "body": (
                    "Multi-line body copy reads most comfortably at roughly 45–75 characters per line on desktop/tablet and "
                    "35–55 characters on compact mobile screens. Constrain wide viewports with margins or columns rather than letting prose run edge-to-edge."
                ),
            },
            {
                "badge": "Alignment Choice",
                "title": "Use Flush-Left for Prose; Reserve Centering for Brief Display Text",
                "body": (
                    "Flush-left (ragged-right) alignment gives left-to-right readers a crisp vertical anchor on every return sweep "
                    "while keeping word spacing uniform. Reserve centered alignment for 1–3 short display lines, and avoid flush-right or unhyphenated justified prose."
                ),
            },
            {
                "badge": "Rivers & Hyphens",
                "title": "Eliminate White-Space Rivers With Targeted Hyphenation",
                "body": (
                    "Justified or narrow columns can develop distracting vertical 'rivers' of white space. Use hyphenation only when needed "
                    "to close rivers—splitting long lowercase words with at least 3 letters on each side while leaving proper nouns intact."
                ),
            },
        ],
    },
]


# --- SVG Renderers for LO 2 (7 items x 3 designs = 21 SVGs) ---

def _l2_q1_correct() -> str:
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="16" font-weight="700" fill="#0F172A">The Hydrologic Cycle</text>
  {svg_text_lines([
      "Solar radiation warms surface ocean water, driving",
      "steady evaporation into the lower atmosphere.",
      "Rising water vapor cools at higher altitudes and",
      "condenses around microscopic aerosol nuclei to",
      "form dense stratocumulus cloud layers.",
      "Precipitation returns freshwater to watersheds.",
  ], 34, 78, 17.5, font_size=10.3, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l2_q1_justified_rivers() -> str:
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="16" font-weight="700" fill="#0F172A">The Hydrologic Cycle</text>
  {svg_justified_line(["Solar", "radiation", "warms", "ocean"], 34, 326, 78)}
  {svg_justified_line(["water,", "driving", "evaporation", "up."], 34, 326, 95.5)}
  {svg_justified_line(["Rising", "vapor", "cools", "rapidly"], 34, 326, 113)}
  {svg_justified_line(["around", "tiny", "aerosol", "nuclei"], 34, 326, 130.5)}
  {svg_justified_line(["forming", "dense", "cloud", "layers."], 34, 326, 148)}
  <text x="34" y="165.5" font-family="{SANS_STACK}" font-size="10.2" fill="#334155">Precipitation returns freshwater.</text>
"""
    return svg_phone_shell(inner)


def _l2_q1_centered_prose() -> str:
    inner = f"""
  <text x="180" y="52" font-family="{SANS_STACK}" font-size="16" font-weight="700" fill="#0F172A" text-anchor="middle">The Hydrologic Cycle</text>
  {svg_text_lines([
      "Solar radiation warms surface ocean water, driving",
      "steady evaporation into the atmosphere.",
      "Rising water vapor cools at higher altitudes and",
      "condenses around aerosol nuclei",
      "to form dense stratocumulus cloud layers.",
      "Precipitation returns freshwater to watersheds.",
  ], 180, 78, 17.5, font_size=10.3, fill="#334155", anchor="middle")}
"""
    return svg_phone_shell(inner)


def _l2_q2_correct() -> str:
    # Desktop/tablet view with comfortable centered reading column (~60 chars) + generous margins
    inner = f"""
  <text x="86" y="58" font-family="{SERIF_STACK}" font-size="15.5" font-weight="700" fill="#0F172A">kinematics &amp; Projectile Motion</text>
  {svg_text_lines([
      "Horizontal velocity stays constant when air drag",
      "is negligible, while downward acceleration changes",
      "vertical speed at 9.8 meters per second squared.",
      "Combining these independent components produces",
      "a symmetric parabolic trajectory across level ground.",
  ], 86, 82, 16.5, font_size=9.6, fill="#334155")}
"""
    return svg_desktop_shell(inner)


def _l2_q2_too_wide() -> str:
    # Edge-to-edge ultra-long lines across wide viewport
    inner = f"""
  <text x="20" y="56" font-family="{SERIF_STACK}" font-size="13.5" font-weight="700" fill="#0F172A">Kinematics &amp; Projectile Motion</text>
  {svg_text_lines([
      "Horizontal velocity stays constant when air drag is negligible, while downward gravitational acceleration alters",
      "vertical speed at 9.8 meters per second squared, and combining these two orthogonal vector components yields a",
      "parabolic trajectory across level ground that students analyze by separating horizontal range from peak apex time.",
  ], 20, 78, 15, font_size=6.3, fill="#334155")}
"""
    return svg_desktop_shell(inner)


def _l2_q2_too_narrow() -> str:
    # Ultra-narrow 2-word strip down middle
    inner = f"""
  <text x="148" y="52" font-family="{SERIF_STACK}" font-size="11.5" font-weight="700" fill="#0F172A">Kinematics</text>
  {svg_text_lines([
      "Horizontal",
      "velocity stays",
      "constant when",
      "air drag is",
      "negligible,",
      "while vertical",
      "speed changes",
      "at 9.8 m/s²",
      "each second.",
  ], 148, 70, 14, font_size=9.0, fill="#334155")}
"""
    return svg_desktop_shell(inner)


def _l2_q3_correct() -> str:
    # Centered short 2-line milestone card
    inner = f"""
  <rect x="42" y="62" width="276" height="154" rx="12" fill="#F8FAFC" stroke="#CBD5E1" />
  <circle cx="180" cy="96" r="18" fill="#DCFCE7" stroke="#22C55E" stroke-width="2" />
  <path d="M172 96 l5 5 l11 -11" fill="none" stroke="#15803D" stroke-width="2.5" stroke-linecap="round" />
  <text x="180" y="136" font-family="{SANS_STACK}" font-size="15.5" font-weight="700" fill="#0F172A" text-anchor="middle">Unit 3 Badge Unlocked</text>
  {svg_text_lines([
      "You completed seven grid critiques",
      "and earned full mastery credit.",
  ], 180, 158, 16, font_size=10.2, fill="#475569", anchor="middle")}
"""
    return svg_phone_shell(inner)


def _l2_q3_flush_right() -> str:
    inner = f"""
  <rect x="42" y="62" width="276" height="154" rx="12" fill="#F8FAFC" stroke="#CBD5E1" />
  <circle cx="292" cy="96" r="18" fill="#DCFCE7" stroke="#22C55E" stroke-width="2" />
  <path d="M284 96 l5 5 l11 -11" fill="none" stroke="#15803D" stroke-width="2.5" stroke-linecap="round" />
  <text x="304" y="136" font-family="{SANS_STACK}" font-size="15.5" font-weight="700" fill="#0F172A" text-anchor="end">Unit 3 Badge Unlocked</text>
  {svg_text_lines([
      "You completed seven grid critiques",
      "and earned full mastery credit.",
  ], 304, 158, 16, font_size=10.2, fill="#475569", anchor="end")}
"""
    return svg_phone_shell(inner)


def _l2_q3_forced_justified() -> str:
    inner = f"""
  <rect x="42" y="62" width="276" height="154" rx="12" fill="#F8FAFC" stroke="#CBD5E1" />
  <circle cx="180" cy="96" r="18" fill="#DCFCE7" stroke="#22C55E" stroke-width="2" />
  <path d="M172 96 l5 5 l11 -11" fill="none" stroke="#15803D" stroke-width="2.5" stroke-linecap="round" />
  {svg_justified_line(["Unit", "3", "Badge", "Unlocked"], 56, 304, 136, font_size=14.5, fill="#0F172A", avg_char_px=7.2)}
  {svg_justified_line(["You", "completed", "seven"], 56, 304, 158, font_size=10.2, fill="#475569")}
  {svg_justified_line(["grid", "critiques", "today."], 56, 304, 175, font_size=10.2, fill="#475569")}
"""
    return svg_phone_shell(inner)


def _l2_q4_correct() -> str:
    # Narrow callout breaking "mito-chondria" cleanly
    inner = f"""
  <rect x="92" y="42" width="176" height="194" rx="8" fill="#F8FAFC" stroke="#CBD5E1" />
  <text x="106" y="66" font-family="{SANS_STACK}" font-size="12.5" font-weight="700" fill="#0F172A">ATP Synthesis</text>
  {svg_text_lines([
      "Lavoisier studied how",
      "oxygen enters cells to",
      "power aerobic mito-",
      "chondria during peak",
      "muscular exertion.",
  ], 106, 90, 17.5, font_size=10.3, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l2_q4_proper_noun() -> str:
    # Breaks proper noun Lavoi-sier
    inner = f"""
  <rect x="92" y="42" width="176" height="194" rx="8" fill="#F8FAFC" stroke="#CBD5E1" />
  <text x="106" y="66" font-family="{SANS_STACK}" font-size="12.5" font-weight="700" fill="#0F172A">ATP Synthesis</text>
  {svg_text_lines([
      "Chemist Antoine Lavoi-",
      "sier studied oxygen",
      "entering cells inside",
      "mitochondria during",
      "muscular exertion.",
  ], 106, 90, 17.5, font_size=10.3, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l2_q4_two_letter_stub() -> str:
    # Breaks short word "in-to" leaving 2-letter stubs
    inner = f"""
  <rect x="92" y="42" width="176" height="194" rx="8" fill="#F8FAFC" stroke="#CBD5E1" />
  <text x="106" y="66" font-family="{SANS_STACK}" font-size="12.5" font-weight="700" fill="#0F172A">ATP Synthesis</text>
  {svg_text_lines([
      "Lavoisier traced how",
      "oxygen moves in-",
      "to active cells and",
      "mitochondria during",
      "muscular exertion.",
  ], 106, 90, 17.5, font_size=10.3, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l2_q5_correct() -> str:
    # Narrow mobile column where selective hyphenation ("chloro-plasts") removes white-space river
    inner = f"""
  <rect x="86" y="40" width="188" height="198" rx="8" fill="#FFFFFF" stroke="#E2E8F0" />
  <text x="100" y="64" font-family="{SANS_STACK}" font-size="13" font-weight="700" fill="#0F172A">Leaf Light Capture</text>
  {svg_text_lines([
      "Green leaves absorb solar",
      "photons inside leaf chloro-",
      "plasts to split water mole-",
      "cules and store chemical",
      "bonds for plant growth.",
  ], 100, 88, 17.5, font_size=10.2, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l2_q5_unfixed_river() -> str:
    # Visible white-space seam running down the middle of flush-left column
    inner = f"""
  <rect x="86" y="40" width="188" height="198" rx="8" fill="#FFFFFF" stroke="#E2E8F0" />
  <text x="100" y="64" font-family="{SANS_STACK}" font-size="13" font-weight="700" fill="#0F172A">Leaf Light Capture</text>
  <text x="100" y="88" font-family="{SANS_STACK}" font-size="10.2" fill="#334155">Green leaves</text>
  <text x="184" y="88" font-family="{SANS_STACK}" font-size="10.2" fill="#334155">absorb light</text>
  <text x="100" y="105.5" font-family="{SANS_STACK}" font-size="10.2" fill="#334155">inside plant</text>
  <text x="184" y="105.5" font-family="{SANS_STACK}" font-size="10.2" fill="#334155">chloroplasts</text>
  <text x="100" y="123" font-family="{SANS_STACK}" font-size="10.2" fill="#334155">splitting up</text>
  <text x="184" y="123" font-family="{SANS_STACK}" font-size="10.2" fill="#334155">water drops</text>
  <text x="100" y="140.5" font-family="{SANS_STACK}" font-size="10.2" fill="#334155">storing new</text>
  <text x="184" y="140.5" font-family="{SANS_STACK}" font-size="10.2" fill="#334155">sugar bonds.</text>
"""
    return svg_phone_shell(inner)


def _l2_q5_justified_huge_gaps() -> str:
    inner = f"""
  <rect x="86" y="40" width="188" height="198" rx="8" fill="#FFFFFF" stroke="#E2E8F0" />
  <text x="100" y="64" font-family="{SANS_STACK}" font-size="13" font-weight="700" fill="#0F172A">Leaf Light Capture</text>
  {svg_justified_line(["Green", "leaves"], 100, 260, 88)}
  {svg_justified_line(["absorb", "photons", "in"], 100, 260, 105.5)}
  {svg_justified_line(["chloroplasts", "to"], 100, 260, 123)}
  {svg_justified_line(["split", "water", "and"], 100, 260, 140.5)}
  <text x="100" y="158" font-family="{SANS_STACK}" font-size="10.2" fill="#334155">store chemical bonds.</text>
"""
    return svg_phone_shell(inner)


def _l2_q6_correct() -> str:
    # Clean flush-left paragraph at comfortable width with hyphenation off
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="16" font-weight="700" fill="#0F172A">Market Equilibrium</text>
  {svg_text_lines([
      "When consumer demand rises while short-run",
      "supply stays fixed, competition among buyers",
      "pushes the clearing price upward until quantity",
      "demanded matches available inventory.",
  ], 34, 78, 18, font_size=10.5, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l2_q6_over_hyphenated() -> str:
    # Every single line ends with an unnecessary hyphen
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="16" font-weight="700" fill="#0F172A">Market Equilibrium</text>
  {svg_text_lines([
      "When consumer demand rises while short-run sup-",
      "ply stays fixed, competition among active buy-",
      "ers pushes the clearing price upward until quan-",
      "tity demanded matches available store inven-",
      "tory across regional markets.",
  ], 34, 78, 18, font_size=10.5, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l2_q6_justified_block() -> str:
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="16" font-weight="700" fill="#0F172A">Market Equilibrium</text>
  {svg_justified_line(["When", "demand", "rises", "rapidly"], 34, 326, 78)}
  {svg_justified_line(["while", "supply", "stays", "fixed,"], 34, 326, 96)}
  {svg_justified_line(["buyer", "bidding", "pushes", "up"], 34, 326, 114)}
  {svg_justified_line(["the", "clearing", "market", "price."], 34, 326, 132)}
"""
    return svg_phone_shell(inner)


def _l2_q7_correct() -> str:
    # Museum audio guide exhibit card — flush-left body prose
    inner = f"""
  <rect x="34" y="38" width="292" height="44" rx="6" fill="#0F172A" />
  <text x="46" y="57" font-family="{SANS_STACK}" font-size="9" font-weight="700" fill="#93C5FD" letter-spacing="0.8px">GALLERY 4 · AUDIO STOP 12</text>
  <text x="46" y="73" font-family="{SERIF_STACK}" font-size="13" font-weight="700" fill="#FFFFFF">Bronze Astrolabe, 1140 CE</text>
  {svg_text_lines([
      "Navigators rotated the pierced star map over",
      "engraved latitude plates to measure solar",
      "altitude, predict twilight, and determine local",
      "time during open-water Mediterranean crossings.",
  ], 34, 106, 18, font_size=10.3, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l2_q7_flush_right_prose() -> str:
    # 4-line paragraph set flush right with ragged left edge
    inner = f"""
  <rect x="34" y="38" width="292" height="44" rx="6" fill="#0F172A" />
  <text x="314" y="57" font-family="{SANS_STACK}" font-size="9" font-weight="700" fill="#93C5FD" letter-spacing="0.8px" text-anchor="end">GALLERY 4 · AUDIO STOP 12</text>
  <text x="314" y="73" font-family="{SERIF_STACK}" font-size="13" font-weight="700" fill="#FFFFFF" text-anchor="end">Bronze Astrolabe, 1140 CE</text>
  {svg_text_lines([
      "Navigators rotated the pierced star map",
      "over engraved latitude plates to measure solar",
      "altitude, predict twilight, and determine",
      "time during Mediterranean crossings.",
  ], 326, 106, 18, font_size=10.3, fill="#334155", anchor="end")}
"""
    return svg_phone_shell(inner)


def _l2_q7_centered_ragged() -> str:
    inner = f"""
  <rect x="34" y="38" width="292" height="44" rx="6" fill="#0F172A" />
  <text x="180" y="57" font-family="{SANS_STACK}" font-size="9" font-weight="700" fill="#93C5FD" letter-spacing="0.8px" text-anchor="middle">GALLERY 4 · AUDIO STOP 12</text>
  <text x="180" y="73" font-family="{SERIF_STACK}" font-size="13" font-weight="700" fill="#FFFFFF" text-anchor="middle">Bronze Astrolabe, 1140 CE</text>
  {svg_text_lines([
      "Navigators rotated the pierced star map",
      "over latitude plates",
      "to measure solar altitude, predict twilight, and find",
      "local time on crossings.",
  ], 180, 106, 18, font_size=10.3, fill="#334155", anchor="middle")}
"""
    return svg_phone_shell(inner)


LO2_ITEMS = [
    {
        "num": 1,
        "stem": (
            "You are formatting multi-sentence explanatory paragraphs for a mobile earth-science lesson on the hydrologic cycle. "
            "Which horizontal alignment best preserves uniform word spacing and smooth line-to-line eye tracking?"
        ),
        "correct": {
            "verbal": "Align body paragraphs flush-left with a natural ragged-right edge so word spacing stays uniform",
            "svg": _l2_q1_correct,
            "alt": "Mobile lesson screen on The Hydrologic Cycle with flush-left, ragged-right body text and even spacing between words.",
            "feedback": (
                "Correct. Flush-left alignment gives left-to-right readers a predictable left starting edge on every return "
                "sweep while keeping spacing between words natural and even."
            ),
        },
        "distractors": [
            {
                "verbal": "Justify body paragraphs flush-left and flush-right so both vertical edges form straight column borders",
                "svg": _l2_q1_justified_rivers,
                "alt": "Mobile lesson screen with full-justified body text creating wide uneven word gaps and vertical rivers of white space.",
                "feedback": (
                    "Not quite. Forcing both edges straight on narrow mobile widths stretches gaps between words unevenly, "
                    "creating distracting vertical rivers of white space down the paragraph."
                ),
            },
            {
                "verbal": "Center every line of the body paragraph symmetrically down the middle of the mobile viewport",
                "svg": _l2_q1_centered_prose,
                "alt": "Mobile lesson screen with six centered body lines producing ragged starting edges on the left and right.",
                "feedback": (
                    "Not quite. Centering multi-line prose makes every line begin at a different horizontal x-position, "
                    "slowing return sweeps across sustained reading passages."
                ),
            },
        ],
        "explanation": "Flush-left (ragged-right) is the most readable horizontal alignment for sustained left-to-right body paragraphs.",
    },
    {
        "num": 2,
        "stem": (
            "On a wide tablet and laptop reading view for a physics course, students report losing their place when sweeping "
            "from the end of one line back to the start of the next. Which line-length adjustment best resolves this issue?"
        ),
        "correct": {
            "verbal": "Constrain the text column to roughly 55–70 characters per line framed by generous horizontal margins",
            "svg": _l2_q2_correct,
            "alt": "Desktop reading screen with a centered single text column of ~50–60 characters per line framed by wide left and right white margins.",
            "feedback": (
                "Correct. Keeping body measure near 45–75 characters per line shortens horizontal eye travel so readers "
                "locate the next line's left edge accurately without fatigue."
            ),
        },
        "distractors": [
            {
                "verbal": "Expand the paragraph edge-to-edge across the full viewport width so fewer total lines appear on screen",
                "svg": _l2_q2_too_wide,
                "alt": "Desktop reading screen with tiny edge-to-edge lines spanning 115+ characters across the entire browser width.",
                "feedback": (
                    "Not quite. Stretching prose past 100 characters per line forces long horizontal eye sweeps that make "
                    "readers skip or repeat lines on the return sweep."
                ),
            },
            {
                "verbal": "Compress the paragraph into a 12-to-15 character strip so each line holds at most two words",
                "svg": _l2_q2_too_narrow,
                "alt": "Desktop reading screen with an extremely skinny vertical strip holding only one or two words per line.",
                "feedback": (
                    "Not quite. An overly narrow two-word column fractures multi-word phrases and forces constant vertical "
                    "eye jumps that disrupt reading rhythm."
                ),
            },
        ],
        "explanation": "Comfortable line length balances smooth phrase grouping against effortless return sweeps—roughly 45–75 characters per line.",
    },
    {
        "num": 3,
        "stem": (
            "A mobile study app displays a brief milestone confirmation modal containing an icon, a three-word badge title, "
            "and a two-line twelve-word summary. Which horizontal alignment best suits this brief display card?"
        ),
        "correct": {
            "verbal": "Center the icon, badge title, and two-line summary symmetrically inside the modal card",
            "svg": _l2_q3_correct,
            "alt": "Centered milestone badge modal with a green checkmark circle, centered title Unit 3 Badge Unlocked, and centered two-line summary.",
            "feedback": (
                "Correct. Centered alignment works cleanly for isolated, two-line display callouts and badges where "
                "readers take in the short message at a glance rather than scanning long paragraphs."
            ),
        },
        "distractors": [
            {
                "verbal": "Anchor the icon, badge title, and two-line summary flush-right against the modal's right border",
                "svg": _l2_q3_flush_right,
                "alt": "Milestone modal card with checkmark, title, and two-line summary pushed flush-right with empty space on the left.",
                "feedback": (
                    "Not quite. Pushing a standalone confirmation card flush-right creates an unbalanced left void and "
                    "leaves a jagged left starting edge for left-to-right readers."
                ),
            },
            {
                "verbal": "Force full justification across both the badge title and short summary lines from border to border",
                "svg": _l2_q3_forced_justified,
                "alt": "Milestone modal card where the title and three-word lines are stretched edge-to-edge with wide gaps between words.",
                "feedback": (
                    "Not quite. Full-justifying three-word lines pulls words apart with awkward gaps that break phrase "
                    "cohesion inside compact UI cards."
                ),
            },
        ],
        "explanation": "Centered alignment is effective for short, self-contained display headings and 1–2 line confirmation cards.",
    },
    {
        "num": 4,
        "stem": (
            "A narrow mobile biology callout describing chemist Antoine Lavoisier's cellular respiration research develops "
            "uneven spacing unless one word wraps with a hyphen. Which hyphenation break follows typographic best practices?"
        ),
        "correct": {
            "verbal": "Hyphenate the long lowercase noun 'mitochondria' at its syllable break as 'mito-chondria'",
            "svg": _l2_q4_correct,
            "alt": "Narrow ATP Synthesis callout keeping Lavoisier intact and breaking the long word mitochondria cleanly as mito-chondria.",
            "feedback": (
                "Correct. Breaking 'mito-chondria' splits a long lowercase technical word at a natural syllable boundary "
                "while leaving four or more letters on both sides of the hyphen."
            ),
        },
        "distractors": [
            {
                "verbal": "Hyphenate the scientist's capitalized surname 'Lavoisier' across lines as 'Lavoi-sier'",
                "svg": _l2_q4_proper_noun,
                "alt": "Narrow ATP Synthesis callout splitting the capitalized proper name Antoine Lavoi-sier across two lines.",
                "feedback": (
                    "Not quite. Proper nouns and personal names should stay unhyphenated because splitting unfamiliar "
                    "capitalized names slows word recognition."
                ),
            },
            {
                "verbal": "Hyphenate the short four-letter preposition 'into' across lines as 'in-to'",
                "svg": _l2_q4_two_letter_stub,
                "alt": "Narrow ATP Synthesis callout splitting the short word into as in- on one line and to on the next line.",
                "feedback": (
                    "Not quite. Effective hyphenation leaves at least three letters before and after the break; splitting "
                    "'in-to' leaves tiny two-letter stubs that clutter the line end."
                ),
            },
        ],
        "explanation": "When hyphenating, split multi-syllable lowercase words leaving at least three characters per side and avoid proper nouns.",
    },
    {
        "num": 5,
        "stem": (
            "On a fixed-width mobile screen about leaf photosynthesis, a flush-left paragraph develops a noticeable vertical "
            "river of white space down its center. Because the mobile viewport width is fixed, how should you repair the paragraph?"
        ),
        "correct": {
            "verbal": "Hyphenate a long multi-syllable word such as 'chloro-plasts' to redistribute spacing and close the river",
            "svg": _l2_q5_correct,
            "alt": "Fixed-width mobile card where hyphenating chloro-plasts closes the central white-space seam while keeping flush-left alignment.",
            "feedback": (
                "Correct. Rivers can form even in flush-left narrow columns; targeted hyphenation reflows line breaks "
                "and eliminates the vertical white-space channel cleanly."
            ),
        },
        "distractors": [
            {
                "verbal": "Keep the river unchanged because white-space rivers impair reading strictly in justified layouts",
                "svg": _l2_q5_unfixed_river,
                "alt": "Fixed-width mobile card with a stark vertical white gap slicing straight down through four consecutive lines.",
                "feedback": (
                    "Not quite. Although rivers occur more readily in justified text, a prominent vertical white seam in "
                    "flush-left prose still pulls the eye downward and disrupts horizontal scanning."
                ),
            },
            {
                "verbal": "Switch the narrow mobile column to unhyphenated full justification so both edges align cleanly",
                "svg": _l2_q5_justified_huge_gaps,
                "alt": "Fixed-width mobile card with unhyphenated full justification producing cavernous word gaps across two-word lines.",
                "feedback": (
                    "Not quite. Applying full justification without hyphenation on a narrow mobile screen widens word "
                    "gaps even further, amplifying rivers rather than closing them."
                ),
            },
        ],
        "explanation": "Targeted hyphenation is preferable to leaving a distracting vertical river inside a narrow mobile column.",
    },
    {
        "num": 6,
        "stem": (
            "You set body copy for an economics lesson flush-left at a comfortable 60-character measure, and the paragraph "
            "displays even word spacing with no rivers. How should you configure hyphenation for this passage?"
        ),
        "correct": {
            "verbal": "Keep hyphenation turned off so words remain whole across the clean ragged-right edge",
            "svg": _l2_q6_correct,
            "alt": "Economics mobile screen set flush-left with whole unsplit words and a gentle, clean ragged-right margin.",
            "feedback": (
                "Correct. Hyphenation is a repair tool for tight measures or rivers rather than a default ornament; "
                "keeping words intact when spacing is already clean supports faster reading."
            ),
        },
        "distractors": [
            {
                "verbal": "Enable aggressive hyphenation so four consecutive lines end with hyphenated word fragments",
                "svg": _l2_q6_over_hyphenated,
                "alt": "Economics mobile screen with stacked hyphens at the end of four consecutive lines: sup-ply, buy-ers, quan-tity, inven-tory.",
                "feedback": (
                    "Not quite. Stacking hyphens down consecutive line endings forces readers to stitch split words "
                    "together repeatedly when the column had no spacing flaw to fix."
                ),
            },
            {
                "verbal": "Switch the passage to unhyphenated full justification to eliminate the ragged-right margin",
                "svg": _l2_q6_justified_block,
                "alt": "Economics mobile screen with forced full justification and uneven gaps between four-word lines.",
                "feedback": (
                    "Not quite. Replacing a healthy ragged-right edge with unhyphenated justification introduces uneven "
                    "word gaps that hurt readability."
                ),
            },
        ],
        "explanation": "Leave hyphenation off when flush-left text at a comfortable width already reads smoothly without rivers.",
    },
    {
        "num": 7,
        "stem": (
            "A mobile museum audio-guide app displays a dark header bar above a four-line English description of a medieval "
            "bronze astrolabe. Which paragraph alignment makes the exhibit description easiest to read while walking?"
        ),
        "correct": {
            "verbal": "Set the four-line exhibit description flush-left so every line begins at a shared left margin",
            "svg": _l2_q7_correct,
            "alt": "Museum audio-guide card with dark header bar and flush-left four-line exhibit description anchored to x=34.",
            "feedback": (
                "Correct. Anchoring all four lines to a shared left edge lets museum visitors glance back to the guide "
                "and immediately find the start of the next line."
            ),
        },
        "distractors": [
            {
                "verbal": "Set the four-line exhibit description flush-right so the right margin forms a crisp vertical edge",
                "svg": _l2_q7_flush_right_prose,
                "alt": "Museum audio-guide card with four-line English exhibit description aligned flush-right and ragged on the left.",
                "feedback": (
                    "Not quite. Flush-right alignment creates a jagged left edge where every line starts at a new spot, "
                    "making multi-line English prose tiring to scan."
                ),
            },
            {
                "verbal": "Center the four-line exhibit description with alternating long and two-word lines",
                "svg": _l2_q7_centered_ragged,
                "alt": "Museum audio-guide card with erratic long and very short centered lines producing ragged edges on both sides.",
                "feedback": (
                    "Not quite. Erratic centered line lengths produce uneven rags on both sides and obscure where each "
                    "subsequent line begins."
                ),
            },
        ],
        "explanation": "Multi-line body descriptions in left-to-right languages require a consistent flush-left edge for rapid return sweeps.",
    },
]
