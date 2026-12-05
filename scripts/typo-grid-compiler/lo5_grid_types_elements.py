#!/usr/bin/env python3
"""
LO 5 (KC_GRID_TYPES): Identify underlying grid structures (manuscript, column,
modular, hierarchical) and structural elements (margins, gutters, columns, rows,
modules, flowlines) in interface layouts.
Prepares Readability Evaluation Worksheet Criterion 6 (Underlying Grid Structure) & Criterion 8.
"""

from __future__ import annotations

from svg_mockup_lib import (
    SANS_STACK,
    SERIF_STACK,
    svg_desktop_shell,
    svg_grid_guides,
    svg_phone_shell,
    svg_text_lines,
)

LO5_META = {
    "lo_id": "OBJ_GRID_TYPES",
    "kc_id": "KC_GRID_TYPES",
    "kc_title": "Identify appropriate grid types and structural grid elements",
    "slug": "lo5_grid_types_elements",
    "topic_number": 5,
    "title": "LO 5: Grid Types & Structural Elements",
    "container_label": "Topic 5: Grid Types & Anatomy",
    "TargetKeys": ["c", "b", "a", "c", "b", "a", "b"],
}

LO5_LESSON_BLOCKS = [
    {
        "kind": "callout",
        "paragraphs": [
            "Learning Objective 5 (Prepares Worksheet Criterion 6 — Underlying Grid Structure): Identify the four primary layout grid types (manuscript, column, modular, hierarchical) and core structural elements (margins, columns, rows, gutters, modules, flowlines). Complete all 7 practice assessments below to unlock Page 6."
        ],
    },
    {
        "kind": "paragraph",
        "text": (
            "An underlying grid divides a screen into predictable vertical and horizontal zones so content elements "
            "share clear structural relationships. Selecting the right grid depends on whether content flows as one "
            "continuous narrative, parallel vertical streams, a repeated matrix of cards, or custom priority zones."
        ),
    },
    {
        "kind": "concept_cards",
        "title": "Grid Anatomy & Primary Grid Families",
        "cards": [
            {
                "badge": "Grid Anatomy",
                "title": "Margins, Columns, Rows, Gutters, Modules & Flowlines",
                "body": (
                    "Margins frame the outer negative space between content and screen edges. Columns (vertical) and rows "
                    "(horizontal) hold content, separated by gutters (internal negative space). Intersecting columns and rows "
                    "form modules, while horizontal flowlines guide the eye across bands."
                ),
            },
            {
                "badge": "Manuscript & Column",
                "title": "Single Continuous Flow vs. Parallel Vertical Streams",
                "body": (
                    "A manuscript grid defines one primary rectangular text block for sustained reading (books, essays). "
                    "A column grid splits horizontal width into two or more vertical fields so independent streams (e.g., article + glossary rail) run side by side."
                ),
            },
            {
                "badge": "Modular & Hierarchical",
                "title": "Repeated Card Matrices vs. Content-Driven Priority Zones",
                "body": (
                    "A modular grid intersects columns and rows into a matrix ideal for product catalogs and dashboards. "
                    "A hierarchical grid builds custom, asymmetric proportions around distinct content priorities (hero + secondary + utility zones)."
                ),
            },
        ],
    },
]


# --- SVG Renderers for LO 5 (7 items x 3 designs = 21 SVGs) ---

def _l5_q1_correct() -> str:
    # Clean single-column manuscript grid for philosophy seminar reader
    guides, _, _ = svg_grid_guides(1, x_left=44, x_right=316, y_top=38, y_bottom=244, opacity=0.28)
    inner = f"""
  {guides}
  <rect x="44" y="38" width="272" height="206" rx="4" fill="none" stroke="#93C5FD" stroke-dasharray="3 3" />
  <text x="54" y="60" font-family="{SERIF_STACK}" font-size="15.5" font-weight="700" fill="#0F172A">Chapter 4: Epistemic Virtue</text>
  {svg_text_lines([
      "Aristotle distinguishes intellectual inquiry from",
      "habitual character, arguing that sound judgment",
      "grows through sustained deliberation over cases.",
      "",
      "Modern epistemology revisits this claim when",
      "evaluating how communities weigh testimony,",
      "calibrate uncertainty, and revise shared beliefs",
      "in light of new empirical observations.",
  ], 54, 84, 16.5, font_family=SERIF_STACK, font_size=10.2, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l5_q1_modular_chopped() -> str:
    guides, cols, rows = svg_grid_guides(2, x_left=36, x_right=324, y_top=38, y_bottom=242, gutter=10, rows=3, row_gutter=10, opacity=0.32)
    boxes = []
    snippets = [
        ("Chapter 4", "Aristotle distinguishes"),
        ("Part B", "intellectual inquiry"),
        ("Part C", "from habitual"),
        ("Part D", "character, arguing"),
        ("Part E", "that sound judgment"),
        ("Part F", "grows over time."),
    ]
    idx = 0
    for r0, r1 in rows:
        for c0, c1 in cols:
            h, b = snippets[idx]
            idx += 1
            boxes.append(f'<rect x="{c0}" y="{r0}" width="{c1-c0}" height="{r1-r0}" rx="4" fill="#FFFFFF" stroke="#94A3B8" />')
            boxes.append(f'<text x="{c0+8}" y="{r0+20}" font-family="{SANS_STACK}" font-size="9" font-weight="700" fill="#0F172A">{h}</text>')
            boxes.append(f'<text x="{c0+8}" y="{r0+36}" font-family="{SERIF_STACK}" font-size="8.5" fill="#475569">{b}</text>')
    return svg_phone_shell(guides + "\n  " + "\n  ".join(boxes))


def _l5_q1_three_skinny_cols() -> str:
    guides, cols, _ = svg_grid_guides(3, x_left=30, x_right=330, y_top=38, y_bottom=242, gutter=8, opacity=0.35)
    c_svg = []
    col_lines = [
        ["Aristotle", "separates", "inquiry", "from", "habitual", "character", "in ethics."],
        ["Sound", "judgment", "develops", "through", "careful", "practice", "daily."],
        ["Modern", "scholars", "apply", "this rule", "to weigh", "shared", "evidence."],
    ]
    for (c0, _), lines in zip(cols, col_lines):
        c_svg.append(svg_text_lines(lines, c0 + 4, 58, 16, font_family=SERIF_STACK, font_size=9.2))
    return svg_phone_shell(guides + "\n  " + "\n  ".join(c_svg))


def _l5_q2_correct() -> str:
    # Desktop 2-column asymmetric column grid: main passage + persistent glossary side rail
    inner = f"""
  <rect x="28" y="40" width="200" height="204" rx="4" fill="#EFF6FF" opacity="0.45" stroke="#93C5FD" stroke-dasharray="3 2" />
  <rect x="242" y="40" width="90" height="204" rx="4" fill="#EFF6FF" opacity="0.45" stroke="#93C5FD" stroke-dasharray="3 2" />
  <text x="36" y="60" font-family="{SANS_STACK}" font-size="14" font-weight="700" fill="#0F172A">Membrane Transport</text>
  {svg_text_lines([
      "Carrier proteins bind solute molecules",
      "and change conformation to move ions",
      "across the lipid bilayer.",
      "",
      "Active pumps expend ATP to move",
      "sodium ions against steep electro-",
      "chemical gradients.",
  ], 36, 82, 16, font_size=9.6, fill="#334155")}
  <text x="250" y="58" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#1D4ED8">Key Terms</text>
  <text x="250" y="76" font-family="{SANS_STACK}" font-size="8.5" font-weight="700" fill="#0F172A">Bilayer</text>
  <text x="250" y="89" font-family="{SANS_STACK}" font-size="8" fill="#475569">Dual lipid sheet</text>
  <text x="250" y="114" font-family="{SANS_STACK}" font-size="8.5" font-weight="700" fill="#0F172A">ATP</text>
  <text x="250" y="127" font-family="{SANS_STACK}" font-size="8" fill="#475569">Cell energy unit</text>
"""
    return svg_desktop_shell(inner)


def _l5_q2_single_manuscript() -> str:
    # Single manuscript column where glossary terms interrupt prose mid-stream with no side region
    inner = f"""
  <rect x="34" y="40" width="292" height="204" rx="4" fill="#EFF6FF" opacity="0.4" stroke="#93C5FD" stroke-dasharray="3 2" />
  <text x="44" y="60" font-family="{SANS_STACK}" font-size="14" font-weight="700" fill="#0F172A">Membrane Transport</text>
  {svg_text_lines([
      "Carrier proteins bind solute molecules and change",
      "conformation across the lipid bilayer.",
      "[Key Term — Bilayer: Dual lipid sheet]",
      "Active pumps expend ATP to move sodium ions",
      "against steep electrochemical gradients.",
      "[Key Term — ATP: Cell energy unit]",
  ], 44, 84, 18, font_size=9.5, fill="#334155")}
"""
    return svg_desktop_shell(inner)


def _l5_q2_rigid_modular_cells() -> str:
    guides, cols, rows = svg_grid_guides(3, x_left=28, x_right=332, y_top=40, y_bottom=244, gutter=8, rows=3, row_gutter=8, opacity=0.45)
    boxes = []
    for r0, r1 in rows:
        for c0, c1 in cols:
            boxes.append(f'<rect x="{c0}" y="{r0}" width="{c1-c0}" height="{r1-r0}" rx="3" fill="#FFFFFF" stroke="#94A3B8" />')
            boxes.append(f'<rect x="{c0+6}" y="{r0+10}" width="{(c1-c0)*0.7:.0f}" height="6" rx="2" fill="#CBD5E1" />')
            boxes.append(f'<rect x="{c0+6}" y="{r0+22}" width="{(c1-c0)*0.82:.0f}" height="5" rx="2" fill="#E2E8F0" />')
    return svg_desktop_shell(guides + "\n  " + "\n  ".join(boxes))


def _l5_q3_correct() -> str:
    # 2x3 Modular matrix of uniform skill mastery cards aligned across shared columns and rows
    guides, cols, rows = svg_grid_guides(2, x_left=32, x_right=328, y_top=52, y_bottom=244, gutter=12, rows=3, row_gutter=10, opacity=0.3)
    titles = ["Leading", "Hierarchy", "Measure", "Column Grid", "Modular", "Flowlines"]
    cards = [f'<text x="32" y="44" font-family="{SANS_STACK}" font-size="12.5" font-weight="700" fill="#0F172A">Skill Mastery Matrix</text>']
    idx = 0
    for r0, r1 in rows:
        for c0, c1 in cols:
            t = titles[idx]
            pct = 65 + (idx * 6) % 30
            idx += 1
            cards.append(f'<rect x="{c0}" y="{r0}" width="{c1-c0}" height="{r1-r0}" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />')
            cards.append(f'<text x="{c0+10}" y="{r0+20}" font-family="{SANS_STACK}" font-size="9.8" font-weight="700" fill="#0F172A">{t}</text>')
            cards.append(f'<rect x="{c0+10}" y="{r0+31}" width="{c1-c0-20}" height="6" rx="3" fill="#E2E8F0" />')
            cards.append(f'<rect x="{c0+10}" y="{r0+31}" width="{(c1-c0-20)*pct/100:.1f}" height="6" rx="3" fill="#2563EB" />')
    return svg_phone_shell(guides + "\n  " + "\n  ".join(cards))


def _l5_q3_unaligned_heights() -> str:
    # Column-only staggered cards where horizontal rows never align
    inner = f"""
  <text x="32" y="44" font-family="{SANS_STACK}" font-size="12.5" font-weight="700" fill="#0F172A">Skill Mastery Matrix</text>
  <rect x="32" y="54" width="142" height="44" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="42" y="76" font-family="{SANS_STACK}" font-size="9.8" font-weight="700" fill="#0F172A">Leading</text>
  <rect x="32" y="106" width="142" height="76" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="42" y="132" font-family="{SANS_STACK}" font-size="9.8" font-weight="700" fill="#0F172A">Measure</text>
  <rect x="32" y="190" width="142" height="50" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="42" y="216" font-family="{SANS_STACK}" font-size="9.8" font-weight="700" fill="#0F172A">Modular</text>

  <rect x="186" y="54" width="142" height="68" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="196" y="82" font-family="{SANS_STACK}" font-size="9.8" font-weight="700" fill="#0F172A">Hierarchy</text>
  <rect x="186" y="130" width="142" height="42" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="196" y="154" font-family="{SANS_STACK}" font-size="9.8" font-weight="700" fill="#0F172A">Column Grid</text>
  <rect x="186" y="180" width="142" height="62" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="196" y="210" font-family="{SANS_STACK}" font-size="9.8" font-weight="700" fill="#0F172A">Flowlines</text>
"""
    return svg_phone_shell(inner)


def _l5_q3_manuscript_prose() -> str:
    inner = f"""
  <text x="34" y="48" font-family="{SANS_STACK}" font-size="12.5" font-weight="700" fill="#0F172A">Skill Mastery Matrix</text>
  {svg_text_lines([
      "Leading mastery is currently 65 percent complete,",
      "Hierarchy mastery is 71 percent complete, Measure",
      "is 77 percent complete, Column Grid is 83 percent,",
      "Modular is 89 percent, and Flowlines is 72 percent.",
  ], 34, 74, 17, font_size=10.0, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l5_q4_correct() -> str:
    # Consistent outer margins framing mobile content cleanly away from screen bevel
    inner = f"""
  <rect x="18" y="26" width="22" height="234" fill="#FEF3C7" opacity="0.55" />
  <rect x="320" y="26" width="22" height="234" fill="#FEF3C7" opacity="0.55" />
  <rect x="40" y="26" width="280" height="16" fill="#FEF3C7" opacity="0.55" />
  <rect x="40" y="244" width="280" height="16" fill="#FEF3C7" opacity="0.55" />
  <text x="40" y="58" font-family="{SANS_STACK}" font-size="15" font-weight="700" fill="#0F172A">Daily Flashcard Review</text>
  {svg_text_lines([
      "Consistent breathing space around the outer",
      "perimeter prevents text and cards from pressing",
      "against the curved mobile screen edge.",
  ], 40, 80, 16, font_size=10.0, fill="#334155")}
  <rect x="40" y="138" width="280" height="84" rx="8" fill="#F8FAFC" stroke="#CBD5E1" />
  <text x="54" y="166" font-family="{SANS_STACK}" font-size="11" font-weight="700" fill="#1E293B">Prompt 4 of 12</text>
  <text x="54" y="188" font-family="{SANS_STACK}" font-size="9.8" fill="#475569">Define retrieval practice spacing.</text>
"""
    return svg_phone_shell(inner)


def _l5_q4_zero_margins_bleed() -> str:
    # Text and card touch the physical left/right screen border x=19..341
    inner = f"""
  <text x="19" y="42" font-family="{SANS_STACK}" font-size="15" font-weight="700" fill="#0F172A">Daily Flashcard Review</text>
  {svg_text_lines([
      "Zero outer space causes every line of text and border",
      "to press right up against the physical phone frame",
      "from edge to edge without any visual breathing room.",
  ], 19, 62, 16, font_size=9.8, fill="#334155")}
  <rect x="19" y="116" width="322" height="142" rx="0" fill="#F8FAFC" stroke="#94A3B8" />
  <text x="21" y="142" font-family="{SANS_STACK}" font-size="11" font-weight="700" fill="#1E293B">Prompt 4 of 12</text>
  <text x="21" y="164" font-family="{SANS_STACK}" font-size="9.8" fill="#475569">Define retrieval practice spacing.</text>
"""
    return svg_phone_shell(inner)


def _l5_q4_huge_gutter_zero_margin() -> str:
    # Touching outer frame edges while leaving a huge gap down the middle
    inner = f"""
  <rect x="19" y="34" width="130" height="218" fill="#F8FAFC" stroke="#CBD5E1" />
  <rect x="211" y="34" width="130" height="218" fill="#F8FAFC" stroke="#CBD5E1" />
  <rect x="149" y="34" width="62" height="218" fill="#DBEAFE" opacity="0.55" />
  <text x="21" y="56" font-family="{SANS_STACK}" font-size="10.5" font-weight="700" fill="#0F172A">Daily Review</text>
  {svg_text_lines(["Left text touches", "the outer frame", "bevel directly."], 21, 76, 15, font_size=9.2)}
  <text x="213" y="56" font-family="{SANS_STACK}" font-size="10.5" font-weight="700" fill="#0F172A">Prompt 4</text>
  {svg_text_lines(["Right text hits", "the right frame", "edge directly."], 213, 76, 15, font_size=9.2)}
"""
    return svg_phone_shell(inner)


def _l5_q5_correct() -> str:
    # Clean 24px vertical gutter separating Question Editor and Live Learner View
    inner = f"""
  <rect x="28" y="42" width="142" height="200" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
  <rect x="170" y="42" width="20" height="200" fill="#DCFCE7" opacity="0.65" />
  <rect x="190" y="42" width="142" height="200" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
  <text x="38" y="62" font-family="{SANS_STACK}" font-size="10.5" font-weight="700" fill="#0F172A">Question Editor</text>
  {svg_text_lines(["Edit stem wording,", "distractor choices,", "and hint prompts."], 38, 82, 15, font_size=9.0)}
  <text x="200" y="62" font-family="{SANS_STACK}" font-size="10.5" font-weight="700" fill="#0F172A">Learner Preview</text>
  {svg_text_lines(["Inspect rendered", "mobile typography", "and option cards."], 200, 82, 15, font_size=9.0)}
"""
    return svg_desktop_shell(inner)


def _l5_q5_zero_gutter_collision() -> str:
    # Zero gutter: left panel text runs straight into right panel text
    inner = f"""
  <rect x="28" y="42" width="152" height="200" fill="#F8FAFC" stroke="#E2E8F0" />
  <rect x="180" y="42" width="152" height="200" fill="#F8FAFC" stroke="#E2E8F0" />
  <text x="34" y="62" font-family="{SANS_STACK}" font-size="10.5" font-weight="700" fill="#0F172A">Question Editor</text>
  {svg_text_lines(["Edit stem wording, choice", "distractors, and feedback", "for each assessment item."], 34, 82, 15, font_size=9.4)}
  <text x="181" y="62" font-family="{SANS_STACK}" font-size="10.5" font-weight="700" fill="#0F172A">Learner Preview</text>
  {svg_text_lines(["Inspect rendered mobile", "typography and card", "choices side by side."], 181, 82, 15, font_size=9.4)}
"""
    return svg_desktop_shell(inner)


def _l5_q5_stacked_rows_only() -> str:
    # Horizontal stacked bands instead of side-by-side columns with vertical gutter
    inner = f"""
  <rect x="28" y="42" width="304" height="88" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
  <text x="38" y="62" font-family="{SANS_STACK}" font-size="10.5" font-weight="700" fill="#0F172A">Question Editor</text>
  <text x="38" y="80" font-family="{SANS_STACK}" font-size="9.2" fill="#475569">Edit stem wording above without side-by-side comparison.</text>
  <rect x="28" y="150" width="304" height="88" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
  <text x="38" y="170" font-family="{SANS_STACK}" font-size="10.5" font-weight="700" fill="#0F172A">Learner Preview</text>
  <text x="38" y="188" font-family="{SANS_STACK}" font-size="9.2" fill="#475569">Scroll downward to check preview panel below.</text>
"""
    return svg_desktop_shell(inner)


def _l5_q6_correct() -> str:
    # Hierarchical grid: Dominant exhibition hero + asymmetric secondary feature + compact ticket tile
    inner = f"""
  <rect x="32" y="38" width="296" height="106" rx="8" fill="#0F172A" />
  <text x="46" y="62" font-family="{SANS_STACK}" font-size="8.5" font-weight="700" fill="#93C5FD" letter-spacing="1px">FEATURED EXHIBITION</text>
  <text x="46" y="88" font-family="{SERIF_STACK}" font-size="18.5" font-weight="700" fill="#FFFFFF">Bauhaus Type &amp; Form</text>
  <text x="46" y="110" font-family="{SANS_STACK}" font-size="9.8" fill="#CBD5E1">Through January 24 · East Wing</text>

  <rect x="32" y="154" width="184" height="90" rx="8" fill="#EFF6FF" stroke="#BFDBFE" />
  <text x="44" y="176" font-family="{SANS_STACK}" font-size="11" font-weight="700" fill="#1E3A8A">Curator Audio Tour</text>
  {svg_text_lines(["14 narrated stops on", "grid geometry."], 44, 195, 14, font_size=9.2, fill="#1E40AF")}

  <rect x="226" y="154" width="102" height="41" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
  <text x="277" y="178" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#0F172A" text-anchor="middle">Hours</text>
  <rect x="226" y="203" width="102" height="41" rx="6" fill="#2563EB" />
  <text x="277" y="227" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#FFFFFF" text-anchor="middle">Tickets</text>
"""
    return svg_phone_shell(inner)


def _l5_q6_uniform_matrix() -> str:
    # 2x2 equal cells where hero gets zero priority over Hours
    guides, cols, rows = svg_grid_guides(2, x_left=32, x_right=328, y_top=40, y_bottom=244, gutter=10, rows=2, row_gutter=10, opacity=0.2)
    labels = ["Bauhaus Exhibit", "Curator Audio", "Museum Hours", "Buy Tickets"]
    items = []
    for (r0, r1), pair in zip(rows, [labels[:2], labels[2:]]):
        for (c0, c1), lbl in zip(cols, pair):
            items.append(f'<rect x="{c0}" y="{r0}" width="{c1-c0}" height="{r1-r0}" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />')
            items.append(f'<text x="{(c0+c1)/2:.1f}" y="{(r0+r1)/2+4:.1f}" font-family="{SANS_STACK}" font-size="10.2" font-weight="600" fill="#334155" text-anchor="middle">{lbl}</text>')
    return svg_phone_shell(guides + "\n  " + "\n  ".join(items))


def _l5_q6_single_prose_block() -> str:
    inner = f"""
  <text x="34" y="54" font-family="{SERIF_STACK}" font-size="14" font-weight="700" fill="#0F172A">Museum Information</text>
  {svg_text_lines([
      "The Bauhaus Type and Form exhibition runs through",
      "January 24 in the East Wing. Visitors can listen",
      "to a 14-stop curator audio tour, check museum",
      "hours, or purchase admission tickets at the desk.",
  ], 34, 78, 17, font_size=10.2, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _l5_q7_correct() -> str:
    # Featured banner spans cleanly from col 1 outer left edge to col 3 outer right edge above 3 metric modules
    guides, cols, _ = svg_grid_guides(3, x_left=30, x_right=330, y_top=40, y_bottom=244, gutter=12, opacity=0.35)
    c0_left = cols[0][0]
    c2_right = cols[2][1]
    tiles = []
    for (x0, x1), title, val in zip(cols, ["Active", "Mastery", "Latency"], ["94%", "86%", "180ms"]):
        tiles.append(f'<rect x="{x0}" y="150" width="{x1-x0}" height="82" rx="6" fill="#FFFFFF" stroke="#94A3B8" />')
        tiles.append(f'<text x="{x0+8}" y="174" font-family="{SANS_STACK}" font-size="9" fill="#64748B">{title}</text>')
        tiles.append(f'<text x="{x0+8}" y="202" font-family="{SANS_STACK}" font-size="15" font-weight="800" fill="#0F172A">{val}</text>')
    inner = f"""
  {guides}
  <rect x="{c0_left}" y="46" width="{c2_right - c0_left}" height="90" rx="6" fill="#0F172A" />
  <text x="44" y="74" font-family="{SANS_STACK}" font-size="13" font-weight="700" fill="#FFFFFF">Weekly Cohort Overview</text>
  <polyline points="44,120 96,108 148,112 204,92 260,84 314,76" fill="none" stroke="#38BDF8" stroke-width="2.5" />
  {"".join(tiles)}
"""
    return svg_desktop_shell(inner)


def _l5_q7_gutter_overhang() -> str:
    # Featured banner starts/stops mid-gutter and metric cards overhang into gutters
    guides, cols, _ = svg_grid_guides(3, x_left=30, x_right=330, y_top=40, y_bottom=244, gutter=12, opacity=0.45)
    inner = f"""
  {guides}
  <rect x="20" y="46" width="298" height="90" rx="6" fill="#0F172A" />
  <text x="34" y="74" font-family="{SANS_STACK}" font-size="13" font-weight="700" fill="#FFFFFF">Weekly Cohort Overview</text>
  <rect x="24" y="150" width="98" height="82" rx="6" fill="#FFFFFF" stroke="#94A3B8" />
  <rect x="128" y="150" width="106" height="82" rx="6" fill="#FFFFFF" stroke="#94A3B8" />
  <rect x="240" y="150" width="98" height="82" rx="6" fill="#FFFFFF" stroke="#94A3B8" />
"""
    return svg_desktop_shell(inner)


def _l5_q7_cramped_single_col() -> str:
    # Wide trend chart squeezed into Column 1 leaving Columns 2–3 empty on top
    guides, cols, _ = svg_grid_guides(3, x_left=30, x_right=330, y_top=40, y_bottom=244, gutter=12, opacity=0.38)
    x0, x1 = cols[0]
    tiles = []
    for (cx0, cx1), title, val in zip(cols, ["Active", "Mastery", "Latency"], ["94%", "86%", "180ms"]):
        tiles.append(f'<rect x="{cx0}" y="150" width="{cx1-cx0}" height="82" rx="6" fill="#FFFFFF" stroke="#94A3B8" />')
        tiles.append(f'<text x="{cx0+8}" y="174" font-family="{SANS_STACK}" font-size="9" fill="#64748B">{title}</text>')
        tiles.append(f'<text x="{cx0+8}" y="202" font-family="{SANS_STACK}" font-size="15" font-weight="800" fill="#0F172A">{val}</text>')
    inner = f"""
  {guides}
  <rect x="{x0}" y="46" width="{x1-x0}" height="90" rx="6" fill="#0F172A" />
  <text x="{x0+6}" y="68" font-family="{SANS_STACK}" font-size="8.5" font-weight="700" fill="#FFFFFF">Cohort Trend</text>
  <polyline points="{x0+6},120 {x0+30},108 {x0+56},95 {x1-8},78" fill="none" stroke="#38BDF8" stroke-width="2" />
  {"".join(tiles)}
"""
    return svg_desktop_shell(inner)


LO5_ITEMS = [
    {
        "num": 1,
        "stem": (
            "A team is building a mobile seminar reader where assigned philosophy chapters appear as one continuous stream "
            "of prose with no sidebars or card widgets. Which underlying grid structure best fits this content?"
        ),
        "correct": {
            "verbal": "A manuscript grid defining one primary reading column framed by consistent outer margins",
            "svg": _l5_q1_correct,
            "alt": "Mobile reader showing a single wide manuscript text block framed by clean margins for continuous chapter reading.",
            "feedback": (
                "Correct. A manuscript grid centers attention on a single continuous text area framed by margins, "
                "supporting uninterrupted long-form reading."
            ),
        },
        "distractors": [
            {
                "verbal": "A 2-by-3 modular grid dividing the chapter passage into six separate boxed cells",
                "svg": _l5_q1_modular_chopped,
                "alt": "Mobile reader chopping a single continuous philosophy sentence across six separate boxed modular cells.",
                "feedback": (
                    "Not quite. A modular matrix excels at independent cards, whereas slicing continuous narrative prose "
                    "into grid cells fragments reading flow."
                ),
            },
            {
                "verbal": "A three-column grid splitting the narrow phone screen into three skinny parallel strips",
                "svg": _l5_q1_three_skinny_cols,
                "alt": "Mobile reader splitting a narrow phone screen into three one-word-wide vertical newspaper columns.",
                "feedback": (
                    "Not quite. Dividing a compact mobile viewport into three narrow text columns creates cramped "
                    "one-to-two-word lines that impair comprehension."
                ),
            },
        ],
        "explanation": "Use a single-field manuscript grid when the interface presents one sustained, continuous reading stream.",
    },
    {
        "num": 2,
        "stem": (
            "A tablet biology lesson pairs a main stream of explanatory prose with a narrower persistent side region holding "
            "glossary definitions that extend independently beside the passage. Which grid structure supports this layout?"
        ),
        "correct": {
            "verbal": "An asymmetric two-column grid dividing horizontal space into a wide prose field and a narrow side field",
            "svg": _l5_q2_correct,
            "alt": "Tablet lesson divided into a wide left reading column and a narrower right Key Terms column separated by a clean gutter.",
            "feedback": (
                "Correct. Column grids partition horizontal space into parallel vertical fields—equal or asymmetric—"
                "so primary prose and persistent side references flow independently."
            ),
        },
        "distractors": [
            {
                "verbal": "A single-field manuscript grid that splices glossary definitions inline between body sentences",
                "svg": _l5_q2_single_manuscript,
                "alt": "Tablet lesson using one full-width column where bracketed glossary definitions interrupt the passage mid-paragraph.",
                "feedback": (
                    "Not quite. A manuscript grid provides one text block without a separate parallel field for a "
                    "persistent side-by-side glossary rail."
                ),
            },
            {
                "verbal": "A uniform 3-by-3 modular matrix constraining prose and definitions into nine equal square boxes",
                "svg": _l5_q2_rigid_modular_cells,
                "alt": "Tablet lesson divided into nine equal small modular cells instead of two continuous vertical columns.",
                "feedback": (
                    "Not quite. Enforcing nine equal horizontal-and-vertical modules prevents the main passage and "
                    "glossary rail from extending smoothly at different heights."
                ),
            },
        ],
        "explanation": "Column grids organize parallel vertical content streams (symmetric or asymmetric) separated by gutters.",
    },
    {
        "num": 3,
        "stem": (
            "A mobile learning dashboard displays six repeated skill-progress cards—each holding a skill name and progress bar—"
            "that need to align both horizontally and vertically. Which grid system best organizes these six units?"
        ),
        "correct": {
            "verbal": "A 2-by-3 modular grid where intersecting columns and rows create six uniform aligned modules",
            "svg": _l5_q3_correct,
            "alt": "Skill Mastery screen organizing six uniform skill cards cleanly across two columns and three aligned horizontal rows.",
            "feedback": (
                "Correct. Intersecting vertical columns with horizontal rows forms a modular matrix so repeated "
                "cards share crisp edges both across and down the screen."
            ),
        },
        "distractors": [
            {
                "verbal": "A two-column grid with arbitrary card heights where horizontal top and bottom edges stagger randomly",
                "svg": _l5_q3_unaligned_heights,
                "alt": "Skill Mastery screen with six cards of mismatched heights creating jagged horizontal gaps across columns.",
                "feedback": (
                    "Not quite. Giving equivalent repeated cards arbitrary heights breaks horizontal row alignment and "
                    "makes side-by-side comparison harder."
                ),
            },
            {
                "verbal": "A single manuscript paragraph writing out all six skill names and percentages in running prose",
                "svg": _l5_q3_manuscript_prose,
                "alt": "Skill Mastery screen replacing visual progress cards with a dense four-line sentence listing percentages.",
                "feedback": (
                    "Not quite. Burying six parallel progress metrics inside running prose eliminates scannable card "
                    "boundaries and visual progress comparisons."
                ),
            },
        ],
        "explanation": "Modular grids intersect columns and rows into uniform cells ideal for repeated cards, tiles, and galleries.",
    },
    {
        "num": 4,
        "stem": (
            "On a mobile flashcard study app, reviewers note that headings and prompt cards press uncomfortably close "
            "to the physical screen bezel. Which structural grid element provides outer breathing room?"
        ),
        "correct": {
            "verbal": "Consistent outer margins framing the perimeter between the content column and the screen edges",
            "svg": _l5_q4_correct,
            "alt": "Mobile flashcard screen with clear outer margins around all four sides keeping the title, text, and card away from the bezel.",
            "feedback": (
                "Correct. Margins define the protective negative space around the outer edges of the grid so content "
                "never collides with the viewport frame."
            ),
        },
        "distractors": [
            {
                "verbal": "Zero-margin full-bleed columns running text and card borders directly into the left and right edges",
                "svg": _l5_q4_zero_margins_bleed,
                "alt": "Mobile flashcard screen where text and card borders touch the physical left and right edges of the phone screen.",
                "feedback": (
                    "Not quite. Eliminating outer margins pushes letterforms against the physical bezel, creating visual "
                    "tension and reducing peripheral readability."
                ),
            },
            {
                "verbal": "An oversized central gutter splitting two columns while outer text still touches the screen bevel",
                "svg": _l5_q4_huge_gutter_zero_margin,
                "alt": "Mobile screen with a wide empty gap down the center while outer left and right text touches the phone bezel.",
                "feedback": (
                    "Not quite. Gutters separate internal columns from one another; they do not replace the outer margins "
                    "needed around the perimeter of the screen."
                ),
            },
        ],
        "explanation": "Margins are the outer negative space framing the grid; gutters are the internal spaces between columns or rows.",
    },
    {
        "num": 5,
        "stem": (
            "An edtech authoring screen places a Question Editor panel in the left column and a Learner Preview panel in "
            "the right column. Which grid element prevents text in the left column from colliding into the right column?"
        ),
        "correct": {
            "verbal": "A consistent vertical gutter providing negative space between the left and right columns",
            "svg": _l5_q5_correct,
            "alt": "Desktop authoring screen with two side-by-side panels cleanly separated by a highlighted vertical gutter.",
            "feedback": (
                "Correct. A vertical gutter establishes dedicated negative space between adjacent columns so parallel "
                "panels remain visually distinct."
            ),
        },
        "distractors": [
            {
                "verbal": "Zero-width column separation so the Question Editor's right text abuts the Learner Preview's left text",
                "svg": _l5_q5_zero_gutter_collision,
                "alt": "Desktop authoring screen where Question Editor and Learner Preview touch at x=180 with zero gutter space.",
                "feedback": (
                    "Not quite. Omitting the gutter between side-by-side columns causes neighboring lines of prose to "
                    "crowd together across the boundary."
                ),
            },
            {
                "verbal": "Full-width stacked horizontal rows that eliminate side-by-side comparison between editor and preview",
                "svg": _l5_q5_stacked_rows_only,
                "alt": "Desktop authoring screen stacking Question Editor above Learner Preview in full-width horizontal bands.",
                "feedback": (
                    "Not quite. Stacking panels vertically removes simultaneous side-by-side inspection on a wide "
                    "authoring viewport where a two-column guttered grid fits naturally."
                ),
            },
        ],
        "explanation": "Gutters provide essential internal breathing room between adjacent vertical columns or horizontal rows.",
    },
    {
        "num": 6,
        "stem": (
            "A mobile art-museum home screen needs to highlight one dominant featured exhibition, a medium audio-tour "
            "promo, and two compact 'Hours' and 'Tickets' tiles sized by user priority. Which grid type fits best?"
        ),
        "correct": {
            "verbal": "A hierarchical grid with custom-proportioned zones tailored to primary, secondary, and utility content",
            "svg": _l5_q6_correct,
            "alt": "Museum home screen featuring a full-width dark exhibition hero above an asymmetric 2/3 audio tour card and two stacked 1/3 Hours/Tickets tiles.",
            "feedback": (
                "Correct. A hierarchical grid proportions spatial zones deliberately around content importance while "
                "maintaining clean edge alignment across asymmetric blocks."
            ),
        },
        "distractors": [
            {
                "verbal": "A 2-by-2 equal-cell modular grid giving the featured exhibition the exact same footprint as 'Hours'",
                "svg": _l5_q6_uniform_matrix,
                "alt": "Museum home screen giving Bauhaus Exhibit, Curator Audio, Museum Hours, and Buy Tickets four identical gray boxes.",
                "feedback": (
                    "Not quite. Equal-sized matrix cells flatten visual priority so the flagship exhibition no longer "
                    "commands primary attention over routine utility links."
                ),
            },
            {
                "verbal": "A single manuscript text block combining exhibition dates, audio tour info, hours, and tickets into prose",
                "svg": _l5_q6_single_prose_block,
                "alt": "Museum home screen displaying one four-line paragraph of plain text with no distinct hero or action tiles.",
                "feedback": (
                    "Not quite. Merging distinct navigation tasks and featured events into one prose paragraph obscures "
                    "quick-action entry points such as Tickets and Hours."
                ),
            },
        ],
        "explanation": "Hierarchical grids use deliberate, asymmetric zone proportions aligned to shared edges when items differ in priority.",
    },
    {
        "num": 7,
        "stem": (
            "On a three-column analytics dashboard, a wide 'Weekly Cohort Overview' trend chart sits above three single-column "
            "metric cards. How should the wide trend chart span across the underlying three-column grid?"
        ),
        "correct": {
            "verbal": "Span the chart cleanly from the outer left edge of Column 1 to the outer right edge of Column 3",
            "svg": _l5_q7_correct,
            "alt": "Three-column dashboard where the top dark trend card aligns flush with Column 1's left edge and Column 3's right edge above three aligned cards.",
            "feedback": (
                "Correct. Multi-column elements span full columns plus the internal gutters between them, starting "
                "and stopping cleanly on outer column edges."
            ),
        },
        "distractors": [
            {
                "verbal": "Extend the chart and metric cards halfway into surrounding gutters and outer margins at irregular widths",
                "svg": _l5_q7_gutter_overhang,
                "alt": "Three-column dashboard where the top banner and bottom cards overhang inconsistently into gutters and margins.",
                "feedback": (
                    "Not quite. Stopping containers inside gutters or margins violates column boundaries and destroys "
                    "the crisp vertical edges that unify the grid."
                ),
            },
            {
                "verbal": "Squeeze the wide trend chart into Column 1 alone while leaving Columns 2 and 3 blank on the top row",
                "svg": _l5_q7_cramped_single_col,
                "alt": "Three-column dashboard cramming the trend chart into Column 1 with empty space across Columns 2 and 3.",
                "feedback": (
                    "Not quite. Multi-column grids permit spanning across adjacent columns; confining a wide time-series "
                    "chart to one narrow column wastes two-thirds of the row."
                ),
            },
        ],
        "explanation": "Elements on column and modular grids may span multiple columns, always starting and ending at column edges—never inside gutters.",
    },
]
