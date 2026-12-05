#!/usr/bin/env python3
"""
LO 3 (KC_TYPO_LEADING): Apply principles of vertical line spacing (leading),
tracking, and kerning so text neither feels cramped nor disconnected and guides
the eye smoothly across lines.
Prepares Readability Evaluation Worksheet Criterion 3 (Vertical Line Spacing) & Criterion 8.
"""

from __future__ import annotations

from svg_mockup_lib import SANS_STACK, SERIF_STACK, svg_phone_shell, svg_text_lines

LO3_META = {
    "lo_id": "OBJ_TYPO_LEADING",
    "kc_id": "KC_TYPO_LEADING",
    "kc_title": "Apply vertical line spacing (leading), tracking, and kerning for smooth reading",
    "slug": "lo3_leading_spacing",
    "topic_number": 3,
    "title": "LO 3: Vertical Line Spacing (Leading), Tracking & Kerning",
    "container_label": "Topic 3: Leading, Tracking & Kerning",
    "TargetKeys": ["c", "a", "b", "c", "a", "b", "c"],
}

LO3_LESSON_BLOCKS = [
    {
        "kind": "callout",
        "paragraphs": [
            "Learning Objective 3 (Prepares Worksheet Criterion 3 — Vertical Line Spacing): Diagnose cramped vs. disconnected vertical line spacing (leading), uniform letter-spacing (tracking), and pair-specific optical spacing (kerning). Complete all 7 practice assessments below to unlock Page 4."
        ],
    },
    {
        "kind": "paragraph",
        "text": (
            "White space inside and between lines of text governs how smoothly the eye tracks horizontally and steps vertically. "
            "Leading measures baseline-to-baseline vertical spacing; tracking adjusts horizontal spacing uniformly across a range "
            "of characters; and kerning fine-tunes optical gaps between specific adjacent letter pairs such as W-A or T-o."
        ),
    },
    {
        "kind": "concept_cards",
        "title": "Core Rules for Leading, Tracking & Kerning",
        "cards": [
            {
                "badge": "Body Leading",
                "title": "Target 120%–150% Leading for Body Copy",
                "body": (
                    "Cramped leading (~100% of font size) causes ascenders and descenders to collide so readers accidentally "
                    "re-read lines. Over-loose leading (>200%) disconnects lines into isolated strips. Aim for roughly 120%–150% for body prose."
                ),
            },
            {
                "badge": "Display Leading",
                "title": "Tighten Relative Leading on Large Multi-Line Headings",
                "body": (
                    "At 20px–32px display sizes, standard 150% body leading looks gappy and splits a two-line title apart. "
                    "Tighten multi-line display headings to roughly 108%–120% so the title holds together without colliding."
                ),
            },
            {
                "badge": "Tracking & Kerning",
                "title": "Track Short All-Caps Lightly; Kern Optical Display Gaps",
                "body": (
                    "Short uppercase labels benefit from slight positive tracking (+0.8px to +1.5px), whereas multi-line body prose "
                    "should keep normal tracking to preserve word shapes. Use optical kerning when diagonal capitals (AV, WA, To) leave uneven gaps."
                ),
            },
        ],
    },
]


# --- SVG Renderers for LO 3 (7 items x 3 designs = 21 SVGs) ---

def _l3_q1_correct() -> str:
    # Comfortable ~145% leading (16px on 11px font)
    inner = f"""
  <text x="34" y="54" font-family="{SANS_STACK}" font-size="15.5" font-weight="700" fill="#0F172A">Pythagorean Theorem</text>
  {svg_text_lines([
      "For every planar right triangle, the square",
      "of the hypotenuse equals the sum of squares",
      "of the two perpendicular legs. Clay tablets",
      "show Babylonian surveyors applied this rule",
      "more than a millennium before Pythagoras.",
  ], 34, 82, 16.5, font_size=11.0, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l3_q1_cramped() -> str:
    # 10.5px step on 11px font -> cramped colliding lines
    inner = f"""
  <text x="34" y="54" font-family="{SANS_STACK}" font-size="15.5" font-weight="700" fill="#0F172A">Pythagorean Theorem</text>
  {svg_text_lines([
      "For every planar right triangle, the square",
      "of the hypotenuse equals the sum of squares",
      "of the two perpendicular legs. Clay tablets",
      "show Babylonian surveyors applied this rule",
      "more than a millennium before Pythagoras.",
  ], 34, 80, 10.8, font_size=11.0, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l3_q1_cramped_plus_wide_tracking() -> str:
    # Cramped leading AND stretched letter tracking
    inner = f"""
  <text x="34" y="54" font-family="{SANS_STACK}" font-size="15.5" font-weight="700" fill="#0F172A">Pythagorean Theorem</text>
  {svg_text_lines([
      "For every right triangle, the",
      "square of the hypotenuse",
      "equals the sum of squares",
      "of the perpendicular legs.",
  ], 34, 80, 11.2, font_size=10.5, letter_spacing=2.4, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l3_q2_correct() -> str:
    # Cohesive 140% leading on Treaty of Westphalia
    inner = f"""
  <text x="34" y="52" font-family="{SERIF_STACK}" font-size="16" font-weight="700" fill="#0F172A">Treaty of Westphalia</text>
  {svg_text_lines([
      "Signed in 1648, the peace accords ended the",
      "Thirty Years' War and established territorial",
      "sovereignty across European states, clarifying",
      "diplomatic boundaries that shape modern law.",
  ], 34, 80, 16.0, font_size=10.8, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l3_q2_disconnected() -> str:
    # Over-loose 34px line spacing disconnecting lines
    inner = f"""
  <text x="34" y="48" font-family="{SERIF_STACK}" font-size="16" font-weight="700" fill="#0F172A">Treaty of Westphalia</text>
  {svg_text_lines([
      "Signed in 1648, the peace accords ended the",
      "Thirty Years' War and established territorial",
      "sovereignty across European states, clarifying",
      "diplomatic boundaries that shape modern law.",
  ], 34, 82, 36.0, font_size=10.8, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l3_q2_tiny_font_wide_gaps() -> str:
    inner = f"""
  <text x="34" y="48" font-family="{SERIF_STACK}" font-size="16" font-weight="700" fill="#0F172A">Treaty of Westphalia</text>
  {svg_text_lines([
      "Signed in 1648, the peace accords ended the",
      "Thirty Years' War and established territorial",
      "sovereignty across European states, clarifying",
      "diplomatic boundaries that shape modern law.",
  ], 34, 82, 32.0, font_size=8.0, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l3_q3_correct() -> str:
    # Multi-line large hero headline at ~114% leading (25px on 22px font)
    inner = f"""
  <text x="34" y="54" font-family="{SANS_STACK}" font-size="9" font-weight="700" fill="#2563EB" letter-spacing="1px">OCEANOGRAPHY</text>
  <text x="34" y="84" font-family="{SANS_STACK}" font-size="21.5" font-weight="800" fill="#0F172A">Mapping Deep</text>
  <text x="34" y="109" font-family="{SANS_STACK}" font-size="21.5" font-weight="800" fill="#0F172A">Ocean Currents</text>
  {svg_text_lines([
      "Autonomous floats drift two kilometers below",
      "the surface to log salinity and heat transport.",
  ], 34, 142, 16, font_size=10.5, fill="#475569")}
"""
    return svg_phone_shell(inner)


def _l3_q3_loose_headline() -> str:
    # Gappy 44px leading splitting two-line headline apart
    inner = f"""
  <text x="34" y="54" font-family="{SANS_STACK}" font-size="9" font-weight="700" fill="#2563EB" letter-spacing="1px">OCEANOGRAPHY</text>
  <text x="34" y="84" font-family="{SANS_STACK}" font-size="21.5" font-weight="800" fill="#0F172A">Mapping Deep</text>
  <text x="34" y="130" font-family="{SANS_STACK}" font-size="21.5" font-weight="800" fill="#0F172A">Ocean Currents</text>
  {svg_text_lines([
      "Autonomous floats drift two kilometers below",
      "the surface to log salinity and heat transport.",
  ], 34, 156, 16, font_size=10.5, fill="#475569")}
"""
    return svg_phone_shell(inner)


def _l3_q3_overlapping_headline() -> str:
    # Colliding 15px step on 21.5px font ("p" descender crashes into "O" and "C")
    inner = f"""
  <text x="34" y="54" font-family="{SANS_STACK}" font-size="9" font-weight="700" fill="#2563EB" letter-spacing="1px">OCEANOGRAPHY</text>
  <text x="34" y="84" font-family="{SANS_STACK}" font-size="21.5" font-weight="800" fill="#0F172A">Mapping Deep</text>
  <text x="34" y="99" font-family="{SANS_STACK}" font-size="21.5" font-weight="800" fill="#0F172A">Ocean Currents</text>
  {svg_text_lines([
      "Autonomous floats drift two kilometers below",
      "the surface to log salinity and heat transport.",
  ], 34, 134, 16, font_size=10.5, fill="#475569")}
"""
    return svg_phone_shell(inner)


def _l3_q4_correct() -> str:
    # Short uppercase category kicker with subtle +1.3px tracking
    inner = f"""
  <text x="34" y="58" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#2563EB" letter-spacing="1.4px">MODULE 04 · BIOCHEMISTRY</text>
  <text x="34" y="84" font-family="{SANS_STACK}" font-size="18" font-weight="700" fill="#0F172A">Enzyme Catalysis</text>
  {svg_text_lines([
      "Enzymes lower activation barriers by stabilizing",
      "transition-state geometry inside active pockets.",
  ], 34, 112, 16.5, font_size=10.5, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l3_q4_cramped_negative_tracking() -> str:
    inner = f"""
  <text x="34" y="58" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#2563EB" letter-spacing="-1.2px">MODULE 04 · BIOCHEMISTRY</text>
  <text x="34" y="84" font-family="{SANS_STACK}" font-size="18" font-weight="700" fill="#0F172A">Enzyme Catalysis</text>
  {svg_text_lines([
      "Enzymes lower activation barriers by stabilizing",
      "transition-state geometry inside active pockets.",
  ], 34, 112, 16.5, font_size=10.5, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l3_q4_exploded_tracking() -> str:
    inner = f"""
  <text x="34" y="58" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#2563EB" letter-spacing="6.8px">MODULE 04</text>
  <text x="34" y="74" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#2563EB" letter-spacing="6.8px">BIOCHEM</text>
  <text x="34" y="100" font-family="{SANS_STACK}" font-size="18" font-weight="700" fill="#0F172A">Enzyme Catalysis</text>
  {svg_text_lines([
      "Enzymes lower activation barriers by stabilizing",
      "transition-state geometry inside active pockets.",
  ], 34, 126, 16.5, font_size=10.5, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l3_q5_correct() -> str:
    # Normal 0px tracking on body prose
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="16" font-weight="700" fill="#0F172A">Dosage Timing</text>
  {svg_text_lines([
      "Take one sustained-release tablet with water",
      "thirty minutes before breakfast so plasma",
      "concentration stays steady across twelve hours.",
  ], 34, 80, 17, font_size=10.6, letter_spacing=0.0, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l3_q5_wide_body_tracking() -> str:
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="16" font-weight="700" fill="#0F172A">Dosage Timing</text>
  {svg_text_lines([
      "Take one release tablet with",
      "water before breakfast so",
      "plasma concentration stays",
      "steady across twelve hours.",
  ], 34, 80, 17, font_size=10.2, letter_spacing=3.1, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l3_q5_tight_negative_body() -> str:
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="16" font-weight="700" fill="#0F172A">Dosage Timing</text>
  {svg_text_lines([
      "Take one sustained-release tablet with water",
      "thirty minutes before breakfast so plasma",
      "concentration stays steady across twelve hours.",
  ], 34, 80, 17, font_size=10.8, letter_spacing=-1.15, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l3_q6_correct() -> str:
    # Optically kerned WAVE OPTICS display title
    inner = f"""
  <rect x="30" y="42" width="300" height="84" rx="8" fill="#0F172A" />
  <text x="52" y="94" font-family="{SANS_STACK}" font-size="28" font-weight="800" fill="#FFFFFF">W<tspan dx="-2.6">A</tspan><tspan dx="-2.4">V</tspan><tspan dx="-0.5">E</tspan> OPTICS</text>
  {svg_text_lines([
      "Interference fringes reveal phase differences",
      "when coherent light passes through twin slits.",
  ], 34, 154, 17, font_size=10.5, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l3_q6_unkerned_gap() -> str:
    # Noticeable huge optical gap between W - A - V while E OPTICS is normal
    inner = f"""
  <rect x="30" y="42" width="300" height="84" rx="8" fill="#0F172A" />
  <text x="40" y="94" font-family="{SANS_STACK}" font-size="27" font-weight="800" fill="#FFFFFF">W<tspan dx="6.5">A</tspan><tspan dx="6.5">V</tspan><tspan dx="0">E</tspan> OPTICS</text>
  {svg_text_lines([
      "Interference fringes reveal phase differences",
      "when coherent light passes through twin slits.",
  ], 34, 154, 17, font_size=10.5, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l3_q6_global_expanded_tracking() -> str:
    # Expands tracking across every letter instead of kerning W-A-V, still leaving W-A-V wider
    inner = f"""
  <rect x="30" y="42" width="300" height="84" rx="8" fill="#0F172A" />
  <text x="38" y="92" font-family="{SANS_STACK}" font-size="21" font-weight="800" letter-spacing="4.8px" fill="#FFFFFF">WAVE OPTICS</text>
  {svg_text_lines([
      "Interference fringes reveal phase differences",
      "when coherent light passes through twin slits.",
  ], 34, 154, 11, font_size=10.5, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l3_q7_correct() -> str:
    # Two consecutive paragraphs: 15.5px internal line step + 26px inter-paragraph gap
    inner = f"""
  <text x="34" y="50" font-family="{SANS_STACK}" font-size="15.5" font-weight="700" fill="#0F172A">Cellular Hydration</text>
  {svg_text_lines([
      "Electrolytes regulate osmotic pressure across",
      "semi-permeable membranes during endurance",
      "exercise in warm climates.",
  ], 34, 74, 15.5, font_size=10.3, fill="#334155")}
  {svg_text_lines([
      "Replacing water without sodium dilutes serum",
      "solutes and slows fluid absorption across the",
      "intestinal wall.",
  ], 34, 134, 15.5, font_size=10.3, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l3_q7_inverted_para_gap() -> str:
    # Internal line step (25px) wider than gap between paragraphs (13px)
    inner = f"""
  <text x="34" y="50" font-family="{SANS_STACK}" font-size="15.5" font-weight="700" fill="#0F172A">Cellular Hydration</text>
  {svg_text_lines([
      "Electrolytes regulate osmotic pressure across",
      "semi-permeable membranes during endurance",
      "exercise in warm climates.",
  ], 34, 74, 24.5, font_size=10.3, fill="#334155")}
  {svg_text_lines([
      "Replacing water without sodium dilutes serum",
      "solutes and slows fluid absorption across the",
      "intestinal wall.",
  ], 34, 136, 24.5, font_size=10.3, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l3_q7_wall_of_text() -> str:
    # Zero extra paragraph spacing + tight 12px leading
    inner = f"""
  <text x="34" y="50" font-family="{SANS_STACK}" font-size="15.5" font-weight="700" fill="#0F172A">Cellular Hydration</text>
  {svg_text_lines([
      "Electrolytes regulate osmotic pressure across",
      "semi-permeable membranes during endurance",
      "exercise in warm climates.",
      "Replacing water without sodium dilutes serum",
      "solutes and slows fluid absorption across the",
      "intestinal wall.",
  ], 34, 74, 12.2, font_size=10.3, fill="#334155")}
"""
    return svg_phone_shell(inner)


LO3_ITEMS = [
    {
        "num": 1,
        "stem": (
            "In a mobile geometry lesson on the Pythagorean theorem, learners report that consecutive lines feel jammed "
            "together and descenders nearly touch the capitals below. Which adjustment best repairs readability?"
        ),
        "correct": {
            "verbal": "Increase vertical line spacing (leading) to roughly 135%–145% of the body font size while keeping normal letter-tracking",
            "svg": _l3_q1_correct,
            "alt": "Pythagorean Theorem card with comfortable 145% vertical line spacing and natural horizontal letter spacing.",
            "feedback": (
                "Correct. Opening body leading into the 120%–150% range creates a clear horizontal channel between "
                "baselines so the eye moves smoothly from line to line."
            ),
        },
        "distractors": [
            {
                "verbal": "Keep vertical line spacing equal to 100% of the body font size so five lines fit in minimum vertical height",
                "svg": _l3_q1_cramped,
                "alt": "Pythagorean Theorem card with cramped 100% line spacing where descenders touch capitals on the next line.",
                "feedback": (
                    "Not quite. Setting solid 100% leading crowds ascenders and descenders together, causing vertical "
                    "visual interference and accidental line skipping."
                ),
            },
            {
                "verbal": "Keep 100% vertical line spacing while adding wide +2.4px horizontal tracking across every body word",
                "svg": _l3_q1_cramped_plus_wide_tracking,
                "alt": "Pythagorean Theorem card with cramped vertical line spacing and stretched horizontal spaces between every letter.",
                "feedback": (
                    "Not quite. Expanding horizontal letter-tracking pulls word shapes apart without relieving the cramped "
                    "vertical collision between baselines."
                ),
            },
        ],
        "explanation": "Cramped paragraphs need increased leading (roughly 120%–150% of type size), not expanded horizontal tracking.",
    },
    {
        "num": 2,
        "stem": (
            "A mobile European-history passage on the Treaty of Westphalia has such wide vertical gaps between lines that "
            "each line reads like a separate list item rather than one continuous thought. What change best restores flow?"
        ),
        "correct": {
            "verbal": "Decrease leading toward roughly 140% of the body font size so lines cohere as a unified paragraph",
            "svg": _l3_q2_correct,
            "alt": "Treaty of Westphalia card with balanced 140% vertical line spacing grouping the four lines into one clear paragraph.",
            "feedback": (
                "Correct. Tightening overly loose leading back toward ~140% reconnects consecutive lines visually so "
                "the eye steps downward smoothly without losing paragraph unity."
            ),
        },
        "distractors": [
            {
                "verbal": "Preserve 300% vertical line spacing so generous white bands isolate each individual line of text",
                "svg": _l3_q2_disconnected,
                "alt": "Treaty of Westphalia card with huge 36px vertical gaps separating each line into isolated horizontal strips.",
                "feedback": (
                    "Not quite. Excessive leading breaks vertical proximity between lines, forcing the eye to jump "
                    "across wide white gaps on every return sweep."
                ),
            },
            {
                "verbal": "Reduce the body font size to 8px while keeping wide 32px vertical spacing between baselines",
                "svg": _l3_q2_tiny_font_wide_gaps,
                "alt": "Treaty of Westphalia card with tiny 8px body text floating across wide 32px vertical line gaps.",
                "feedback": (
                    "Not quite. Shrinking type size while preserving wide baseline distances makes the ratio even looser "
                    "and impairs character legibility on mobile screens."
                ),
            },
        ],
        "explanation": "When lines feel disconnected, reduce leading into the 120%–150% body range so consecutive lines group cohesively.",
    },
    {
        "num": 3,
        "stem": (
            "A mobile oceanography lesson opens with a large 22px two-line hero headline ('Mapping Deep / Ocean Currents') "
            "above a brief intro paragraph. How should leading be set on the two-line display headline?"
        ),
        "correct": {
            "verbal": "Use tighter relative leading around 110%–115% on the 22px headline so both lines read as one title",
            "svg": _l3_q3_correct,
            "alt": "Oceanography card where the two-line 22px bold headline Mapping Deep / Ocean Currents sits cohesively at ~114% leading.",
            "feedback": (
                "Correct. Large display type carries bigger internal counters and white space, so ~110%–115% leading "
                "binds a multi-line headline together without descender collisions."
            ),
        },
        "distractors": [
            {
                "verbal": "Apply 200% leading to the 22px headline so a wide blank band separates the first and second title lines",
                "svg": _l3_q3_loose_headline,
                "alt": "Oceanography card where a wide gap splits Mapping Deep from Ocean Currents so they look like two separate titles.",
                "feedback": (
                    "Not quite. Applying wide leading at large display sizes splits a two-line headline into two "
                    "disconnected fragments and pushes the second line too close to body prose."
                ),
            },
            {
                "verbal": "Compress headline leading below 70% so the descender of 'p' overlaps the capitals on line two",
                "svg": _l3_q3_overlapping_headline,
                "alt": "Oceanography card where Mapping Deep crashes directly into Ocean Currents with overlapping letterforms.",
                "feedback": (
                    "Not quite. Sub-100% leading causes descenders on line one to collide with capitals on line two, "
                    "degrading word recognition."
                ),
            },
        ],
        "explanation": "Multi-line display headings require tighter percentage leading (~108%–120%) than body text (~120%–150%).",
    },
    {
        "num": 4,
        "stem": (
            "Above a mobile lesson title ('Enzyme Catalysis'), you include a short uppercase category label "
            "('MODULE 04 · BIOCHEMISTRY'). How should horizontal letter-spacing (tracking) be applied to this uppercase label?"
        ),
        "correct": {
            "verbal": "Add subtle positive tracking (+1px to +1.5px) across the short uppercase label while leaving body tracking normal",
            "svg": _l3_q4_correct,
            "alt": "Enzyme Catalysis card with a crisp uppercase MODULE 04 · BIOCHEMISTRY label opened by subtle +1.4px tracking.",
            "feedback": (
                "Correct. Capital letters form dense rectangular blocks; slight positive tracking opens breathability "
                "between capitals in short labels without disrupting word grouping."
            ),
        },
        "distractors": [
            {
                "verbal": "Apply tight negative tracking (-1.2px) to the uppercase label so neighboring capitals touch",
                "svg": _l3_q4_cramped_negative_tracking,
                "alt": "Enzyme Catalysis card where MODULE 04 · BIOCHEMISTRY is squeezed tightly together with negative tracking.",
                "feedback": (
                    "Not quite. Negative tracking at small uppercase sizes crowds vertical stems together and makes "
                    "adjacent letters blur on mobile displays."
                ),
            },
            {
                "verbal": "Apply extreme +7px tracking so the short uppercase label wraps awkwardly across two wide-spaced lines",
                "svg": _l3_q4_exploded_tracking,
                "alt": "Enzyme Catalysis card where extreme letter spacing explodes MODULE 04 BIOCHEM into isolated single letters across two lines.",
                "feedback": (
                    "Not quite. Excessive tracking destroys word boundaries so readers must spell out individual letters "
                    "rather than recognizing the label at a glance."
                ),
            },
        ],
        "explanation": "Short all-caps labels benefit from modest positive tracking (+5% to +15%), avoiding cramped or exploded extremes.",
    },
    {
        "num": 5,
        "stem": (
            "A mobile medication-adherence app displays a three-line dosage instruction paragraph. Which horizontal "
            "tracking setting best preserves fast, accurate word recognition across the paragraph?"
        ),
        "correct": {
            "verbal": "Maintain standard zero-offset tracking across the lowercase body paragraph paired with comfortable leading",
            "svg": _l3_q5_correct,
            "alt": "Dosage Timing screen with natural letter spacing and clear word boundaries across three comfortable lines.",
            "feedback": (
                "Correct. Text typefaces are engineered with balanced default side-bearings; preserving standard body "
                "tracking keeps familiar lowercase word silhouettes intact."
            ),
        },
        "distractors": [
            {
                "verbal": "Add wide +3px positive tracking across every word of the three-line dosage paragraph",
                "svg": _l3_q5_wide_body_tracking,
                "alt": "Dosage Timing screen where wide +3.1px tracking stretches every lowercase word so letter gaps rival spaces between words.",
                "feedback": (
                    "Not quite. Wide tracking in body paragraphs makes intra-word letter gaps compete with spaces between "
                    "words, slowing sentence comprehension."
                ),
            },
            {
                "verbal": "Apply tight -1.2px negative tracking across the three-line dosage paragraph to fit extra words per line",
                "svg": _l3_q5_tight_negative_body,
                "alt": "Dosage Timing screen where negative tracking jams lowercase letters together into dense dark clusters.",
                "feedback": (
                    "Not quite. Squeezing body prose with negative tracking fuses adjacent strokes such as 'rn' and 'm', "
                    "increasing misreading risk on clinical instructions."
                ),
            },
        ],
        "explanation": "Avoid wide positive or tight negative tracking in multi-line body copy so cohesive word shapes remain legible.",
    },
    {
        "num": 6,
        "stem": (
            "On a physics exhibition banner titled 'WAVE OPTICS', diagonal strokes leave noticeable gaps around 'W-A-V' "
            "while 'OPTICS' looks evenly spaced. Which adjustment solves this uneven spacing?"
        ),
        "correct": {
            "verbal": "Tighten optical kerning selectively between the 'W-A' and 'A-V' pairs while keeping 'OPTICS' unchanged",
            "svg": _l3_q6_correct,
            "alt": "Dark navy banner WAVE OPTICS with balanced optical kerning closing the diagonal gaps between W, A, and V.",
            "feedback": (
                "Correct. Kerning adjusts spacing between specific diagonal letter pairs ('W-A', 'A-V') so perceived "
                "white space matches the rest of the headline."
            ),
        },
        "distractors": [
            {
                "verbal": "Leave 'W-A-V' widened so 'WAVE' splits visually into 'W A V E' beside a tighter 'OPTICS'",
                "svg": _l3_q6_unkerned_gap,
                "alt": "Dark navy banner where large gaps isolate W, A, and V while E OPTICS sits at normal spacing.",
                "feedback": (
                    "Not quite. Uncorrected diagonal gaps between 'W', 'A', and 'V' fracture the first word's visual "
                    "rhythm at large display sizes."
                ),
            },
            {
                "verbal": "Increase global tracking across the entire banner while compressing body leading below",
                "svg": _l3_q6_global_expanded_tracking,
                "alt": "Dark navy banner with uniform wide tracking across every character and cramped body lines underneath.",
                "feedback": (
                    "Not quite. Uniform tracking shifts every letter pair equally, so the disproportionate gap between "
                    "diagonal pairs 'W-A-V' remains unbalanced."
                ),
            },
        ],
        "explanation": "Use kerning (pair-specific spacing)—not global tracking—to equalize optical white space between diagonal display letters.",
    },
    {
        "num": 7,
        "stem": (
            "A mobile sports-science screen presents two consecutive three-line paragraphs on cellular hydration. "
            "How should internal line leading relate to the vertical space between the two paragraphs?"
        ),
        "correct": {
            "verbal": "Keep comfortable ~145% leading inside each paragraph and add a visibly larger vertical gap between paragraphs",
            "svg": _l3_q7_correct,
            "alt": "Cellular Hydration card with cohesive 15.5px line spacing inside each paragraph and a clear gap separating paragraph one from paragraph two.",
            "feedback": (
                "Correct. Making inter-paragraph spacing noticeably larger than intra-paragraph leading preserves line "
                "continuity inside each idea while signaling where a new thought begins."
            ),
        },
        "distractors": [
            {
                "verbal": "Set internal line leading wider than the vertical space separating paragraph one from paragraph two",
                "svg": _l3_q7_inverted_para_gap,
                "alt": "Cellular Hydration card where internal lines are spaced 24.5px apart while paragraph two sits just 13px below paragraph one.",
                "feedback": (
                    "Not quite. When internal line spacing exceeds the gap between paragraphs, the boundary between "
                    "paragraphs disappears and adjacent lines from different paragraphs falsely group together."
                ),
            },
            {
                "verbal": "Eliminate extra space between paragraphs and compress all six lines to tight 115% leading",
                "svg": _l3_q7_wall_of_text,
                "alt": "Cellular Hydration card merging all six lines into one cramped, undifferentiated wall of text.",
                "feedback": (
                    "Not quite. Removing paragraph spacing while tightening leading merges separate ideas into a dense "
                    "wall of prose that is harder to scan on mobile."
                ),
            },
        ],
        "explanation": "External spacing between paragraphs must exceed internal leading between lines so paragraph boundaries remain unmistakable.",
    },
]
