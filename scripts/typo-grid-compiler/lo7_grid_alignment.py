#!/usr/bin/env python3
"""
LO 7 (KC_GRID_ALIGNMENT): Evaluate horizontal and vertical alignment of text blocks
and media to grid columns and flowlines (edge, center, and optical alignment) to unify
related interface elements.
Prepares Readability Evaluation Worksheet Criterion 7 (Alignment within the Grid) & Criterion 8.
"""

from __future__ import annotations

from svg_mockup_lib import SANS_STACK, SERIF_STACK, svg_grid_guides, svg_phone_shell

LO7_META = {
    "lo_id": "OBJ_GRID_ALIGNMENT",
    "kc_id": "KC_GRID_ALIGNMENT",
    "kc_title": "Evaluate horizontal and vertical alignment to grid columns and flowlines",
    "slug": "lo7_grid_alignment",
    "topic_number": 7,
    "title": "LO 7: Alignment Within the Grid (Columns & Flowlines)",
    "container_label": "Topic 7: Grid & Flowline Alignment",
    "TargetKeys": ["b", "a", "c", "a", "b", "c", "b"],
}

LO7_LESSON_BLOCKS = [
    {
        "kind": "callout",
        "paragraphs": [
            "Learning Objective 7 (Prepares Worksheet Criterion 7 — Alignment within the Grid): Evaluate whether text blocks, icons, forms, and images align consistently to vertical grid columns and horizontal flowlines. Complete all 7 practice assessments below to unlock the Mobile App Readability Evaluation Post-Test."
        ],
    },
    {
        "kind": "paragraph",
        "text": (
            "Defining a grid is only half the task—readability and visual calm depend on how faithfully text blocks, "
            "thumbnails, buttons, and numbers snap to shared vertical column lines and horizontal flowlines. Consistent "
            "alignment creates 'invisible lines' connecting related elements across a screen."
        ),
    },
    {
        "kind": "concept_cards",
        "title": "Core Rules for Column, Flowline & Optical Alignment",
        "cards": [
            {
                "badge": "Columns & Flowlines",
                "title": "Snap Related Text & Media to Shared Vertical & Horizontal Axes",
                "body": (
                    "Align stacked headings, paragraphs, and form fields to a crisp left column axis, and align side-by-side "
                    "thumbnails, card headers, price baselines, and buttons along shared horizontal flowlines."
                ),
            },
            {
                "badge": "Tabular Comparison",
                "title": "Pair Left-Aligned Labels With Right-Aligned Numbers Across Columns",
                "body": (
                    "In menus, budgets, or leaderboards where item titles vary in length, anchor labels flush-left on Column 1 "
                    "and anchor prices or durations flush-right on the outer right column so digits align vertically."
                ),
            },
            {
                "badge": "Container & Optical",
                "title": "Align Inside Containers & Adjust Asymmetric Shapes Optically",
                "body": (
                    "Align text relative to its enclosing card or column—not the full viewport when the card sits off-center. "
                    "For asymmetric shapes such as play triangles or circular badges, adjust placement optically so visual weight feels centered."
                ),
            },
        ],
    },
]


# --- SVG Renderers for LO 7 (7 items x 3 designs = 21 SVGs) ---

def _l7_q1_correct() -> str:
    # Two sequential workbook screens landing headers, media, and activity boxes on identical column & flowline coordinates
    inner = f"""
  <line x1="24" y1="54" x2="336" y2="54" stroke="#60A5FA" stroke-dasharray="3 3" />
  <line x1="24" y1="138" x2="336" y2="138" stroke="#60A5FA" stroke-dasharray="3 3" />
  <rect x="28" y="38" width="144" height="206" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
  <text x="38" y="52" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#0F172A">Lesson 1: Serifs</text>
  <rect x="38" y="62" width="124" height="62" rx="4" fill="#DBEAFE" />
  <rect x="38" y="138" width="124" height="88" rx="4" fill="#FFFFFF" stroke="#94A3B8" />
  <text x="46" y="156" font-family="{SANS_STACK}" font-size="8.5" font-weight="700" fill="#1E293B">Check 1</text>

  <rect x="188" y="38" width="144" height="206" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
  <text x="198" y="52" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#0F172A">Lesson 2: Grids</text>
  <rect x="198" y="62" width="124" height="62" rx="4" fill="#DBEAFE" />
  <rect x="198" y="138" width="124" height="88" rx="4" fill="#FFFFFF" stroke="#94A3B8" />
  <text x="206" y="156" font-family="{SANS_STACK}" font-size="8.5" font-weight="700" fill="#1E293B">Check 2</text>
"""
    return svg_phone_shell(inner)


def _l7_q1_drifting_positions() -> str:
    inner = f"""
  <rect x="28" y="38" width="144" height="206" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
  <text x="36" y="52" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#0F172A">Lesson 1: Serifs</text>
  <rect x="36" y="62" width="124" height="54" rx="4" fill="#DBEAFE" />
  <rect x="48" y="132" width="112" height="88" rx="4" fill="#FFFFFF" stroke="#94A3B8" />

  <rect x="188" y="38" width="144" height="206" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
  <text x="226" y="74" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#0F172A">Lesson 2: Grids</text>
  <rect x="206" y="88" width="102" height="50" rx="4" fill="#DBEAFE" />
  <rect x="192" y="162" width="132" height="72" rx="4" fill="#FFFFFF" stroke="#94A3B8" />
"""
    return svg_phone_shell(inner)


def _l7_q1_flip_alignment() -> str:
    inner = f"""
  <rect x="28" y="38" width="144" height="206" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
  <text x="100" y="52" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#0F172A" text-anchor="middle">Lesson 1: Serifs</text>
  <rect x="38" y="62" width="124" height="62" rx="4" fill="#DBEAFE" />
  <text x="100" y="156" font-family="{SANS_STACK}" font-size="8.5" font-weight="700" fill="#1E293B" text-anchor="middle">Check 1</text>

  <rect x="188" y="38" width="144" height="206" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
  <text x="322" y="52" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#0F172A" text-anchor="end">Lesson 2: Grids</text>
  <rect x="198" y="62" width="124" height="62" rx="4" fill="#DBEAFE" />
  <text x="322" y="156" font-family="{SANS_STACK}" font-size="8.5" font-weight="700" fill="#1E293B" text-anchor="end">Check 2</text>
"""
    return svg_phone_shell(inner)


def _l7_q2_correct() -> str:
    # Media thumbnail in Cols 1-2 and Text + CTA in Cols 3-4 snapped to shared top (y=68) and bottom (y=188) flowlines
    guides, cols, _ = svg_grid_guides(4, x_left=34, x_right=326, y_top=44, y_bottom=238, gutter=10, opacity=0.25)
    c0, c1_end = cols[0][0], cols[1][1]
    c2, c3_end = cols[2][0], cols[3][1]
    inner = f"""
  {guides}
  <line x1="26" y1="68" x2="334" y2="68" stroke="#38BDF8" stroke-dasharray="3 2" />
  <line x1="26" y1="188" x2="334" y2="188" stroke="#38BDF8" stroke-dasharray="3 2" />
  <rect x="{c0}" y="68" width="{c1_end - c0}" height="120" rx="6" fill="#0F172A" />
  <circle cx="{(c0+c1_end)/2:.1f}" cy="128" r="24" fill="#38BDF8" opacity="0.85" />

  <text x="{c2}" y="81" font-family="{SANS_STACK}" font-size="12" font-weight="700" fill="#0F172A">Solar Cell Lab</text>
  <text x="{c2}" y="102" font-family="{SANS_STACK}" font-size="9.2" fill="#475569">Measure open-circuit</text>
  <text x="{c2}" y="117" font-family="{SANS_STACK}" font-size="9.2" fill="#475569">voltage across angles.</text>
  <rect x="{c2}" y="156" width="{c3_end - c2}" height="32" rx="6" fill="#2563EB" />
  <text x="{(c2+c3_end)/2:.1f}" y="176" font-family="{SANS_STACK}" font-size="9.5" font-weight="600" fill="#FFFFFF" text-anchor="middle">Launch Lab</text>
"""
    return svg_phone_shell(inner)


def _l7_q2_dropped_unaligned() -> str:
    guides, cols, _ = svg_grid_guides(4, x_left=34, x_right=326, y_top=44, y_bottom=238, gutter=10, opacity=0.25)
    c0, c1_end = cols[0][0], cols[1][1]
    c2, c3_end = cols[2][0], cols[3][1]
    inner = f"""
  {guides}
  <rect x="{c0}" y="54" width="{c1_end - c0}" height="110" rx="6" fill="#0F172A" />
  <circle cx="{(c0+c1_end)/2:.1f}" cy="109" r="22" fill="#38BDF8" opacity="0.85" />

  <text x="{c2}" y="106" font-family="{SANS_STACK}" font-size="12" font-weight="700" fill="#0F172A">Solar Cell Lab</text>
  <text x="{c2}" y="126" font-family="{SANS_STACK}" font-size="9.2" fill="#475569">Measure open-circuit</text>
  <text x="{c2}" y="141" font-family="{SANS_STACK}" font-size="9.2" fill="#475569">voltage across angles.</text>
  <rect x="{c2}" y="196" width="{c3_end - c2}" height="32" rx="6" fill="#2563EB" />
  <text x="{(c2+c3_end)/2:.1f}" y="216" font-family="{SANS_STACK}" font-size="9.5" font-weight="600" fill="#FFFFFF" text-anchor="middle">Launch Lab</text>
"""
    return svg_phone_shell(inner)


def _l7_q2_gutter_intrusion() -> str:
    guides, cols, _ = svg_grid_guides(4, x_left=34, x_right=326, y_top=44, y_bottom=238, gutter=10, opacity=0.35)
    inner = f"""
  {guides}
  <rect x="24" y="68" width="154" height="120" rx="6" fill="#0F172A" />
  <text x="181" y="84" font-family="{SANS_STACK}" font-size="12" font-weight="700" fill="#0F172A">Solar Cell Lab</text>
  <text x="196" y="106" font-family="{SANS_STACK}" font-size="9.2" fill="#475569">Measure open-circuit</text>
  <rect x="206" y="156" width="132" height="32" rx="6" fill="#2563EB" />
"""
    return svg_phone_shell(inner)


def _l7_q3_correct() -> str:
    # Mobile campus cafe menu: left-aligned dish names on x=38, right-aligned tabular prices on x=322
    rows_data = [
        ("Espresso", "$3.50"),
        ("Oat Matcha Latte", "$5.25"),
        ("Roasted Heirloom Tomato Soup", "$8.75"),
        ("Avocado Sourdough Toast", "$11.00"),
    ]
    lines = [
        f'<text x="38" y="54" font-family="{SANS_STACK}" font-size="14.5" font-weight="700" fill="#0F172A">Campus Cafe Menu</text>',
        '<line x1="38" y1="64" x2="322" y2="64" stroke="#E2E8F0" />',
    ]
    for i, (dish, price) in enumerate(rows_data):
        y = 90 + i * 34
        lines.append(f'<text x="38" y="{y}" font-family="{SANS_STACK}" font-size="10.2" font-weight="500" fill="#1E293B">{dish}</text>')
        lines.append(f'<text x="322" y="{y}" font-family="{SANS_STACK}" font-size="10.2" font-weight="700" fill="#0F172A" text-anchor="end">{price}</text>')
        lines.append(f'<line x1="38" y1="{y+12}" x2="322" y2="{y+12}" stroke="#F1F5F9" />')
    return svg_phone_shell("\n  ".join(lines))


def _l7_q3_inline_ragged_prices() -> str:
    rows_data = [
        "Espresso — $3.50",
        "Oat Matcha Latte — $5.25",
        "Roasted Heirloom Tomato Soup — $8.75",
        "Avocado Sourdough Toast — $11.00",
    ]
    lines = [f'<text x="38" y="54" font-family="{SANS_STACK}" font-size="14.5" font-weight="700" fill="#0F172A">Campus Cafe Menu</text>']
    for i, txt in enumerate(rows_data):
        y = 90 + i * 34
        lines.append(f'<text x="38" y="{y}" font-family="{SANS_STACK}" font-size="10.0" fill="#1E293B">{txt}</text>')
    return svg_phone_shell("\n  ".join(lines))


def _l7_q3_centered_menu() -> str:
    rows_data = [
        ("Espresso", "$3.50"),
        ("Oat Matcha Latte", "$5.25"),
        ("Roasted Heirloom Tomato Soup", "$8.75"),
        ("Avocado Sourdough Toast", "$11.00"),
    ]
    lines = [f'<text x="180" y="54" font-family="{SANS_STACK}" font-size="14.5" font-weight="700" fill="#0F172A" text-anchor="middle">Campus Cafe Menu</text>']
    for i, (dish, price) in enumerate(rows_data):
        y = 84 + i * 40
        lines.append(f'<text x="180" y="{y}" font-family="{SANS_STACK}" font-size="10.0" fill="#1E293B" text-anchor="middle">{dish}</text>')
        lines.append(f'<text x="180" y="{y+15}" font-family="{SANS_STACK}" font-size="10.0" font-weight="700" fill="#2563EB" text-anchor="middle">{price}</text>')
    return svg_phone_shell("\n  ".join(lines))


def _l7_q4_correct() -> str:
    # Callout card placed in right two columns (Cols 3-4), quote centered cleanly INSIDE the callout box
    guides, cols, _ = svg_grid_guides(4, x_left=34, x_right=326, y_top=44, y_bottom=238, gutter=10, opacity=0.28)
    c0, c1_end = cols[0][0], cols[1][1]
    c2, c3_end = cols[2][0], cols[3][1]
    mid_box = (c2 + c3_end) / 2
    inner = f"""
  {guides}
  <text x="{c0}" y="66" font-family="{SANS_STACK}" font-size="13" font-weight="700" fill="#0F172A">Unit Summary</text>
  <text x="{c0}" y="90" font-family="{SANS_STACK}" font-size="9.3" fill="#334155">Grids anchor elements</text>
  <text x="{c0}" y="105" font-family="{SANS_STACK}" font-size="9.3" fill="#334155">across complex screens.</text>

  <rect x="{c2}" y="58" width="{c3_end - c2}" height="112" rx="8" fill="#EFF6FF" stroke="#93C5FD" />
  <text x="{mid_box:.1f}" y="98" font-family="{SERIF_STACK}" font-size="10.2" font-style="italic" fill="#1E3A8A" text-anchor="middle">“Grids liberate</text>
  <text x="{mid_box:.1f}" y="115" font-family="{SERIF_STACK}" font-size="10.2" font-style="italic" fill="#1E3A8A" text-anchor="middle">creative focus.”</text>
  <text x="{mid_box:.1f}" y="140" font-family="{SANS_STACK}" font-size="8.5" font-weight="600" fill="#2563EB" text-anchor="middle">— Josef Müller-Brockmann</text>
"""
    return svg_phone_shell(inner)


def _l7_q4_centered_to_screen_spilling() -> str:
    # Quote centered at x=180 (screen center) while callout box is at x=185..326 -> text spills across left border!
    guides, cols, _ = svg_grid_guides(4, x_left=34, x_right=326, y_top=44, y_bottom=238, gutter=10, opacity=0.28)
    c0 = cols[0][0]
    c2, c3_end = cols[2][0], cols[3][1]
    inner = f"""
  {guides}
  <text x="{c0}" y="66" font-family="{SANS_STACK}" font-size="13" font-weight="700" fill="#0F172A">Unit Summary</text>
  <text x="{c0}" y="90" font-family="{SANS_STACK}" font-size="9.3" fill="#334155">Grids anchor elements.</text>

  <rect x="{c2}" y="58" width="{c3_end - c2}" height="112" rx="8" fill="#EFF6FF" stroke="#93C5FD" />
  <text x="180" y="98" font-family="{SERIF_STACK}" font-size="10.5" font-style="italic" fill="#1E3A8A" text-anchor="middle">“Grids liberate</text>
  <text x="180" y="115" font-family="{SERIF_STACK}" font-size="10.5" font-style="italic" fill="#1E3A8A" text-anchor="middle">creative focus.”</text>
  <text x="180" y="140" font-family="{SANS_STACK}" font-size="8.5" font-weight="600" fill="#2563EB" text-anchor="middle">— Müller-Brockmann</text>
"""
    return svg_phone_shell(inner)


def _l7_q4_zero_padding_border_touch() -> str:
    guides, cols, _ = svg_grid_guides(4, x_left=34, x_right=326, y_top=44, y_bottom=238, gutter=10, opacity=0.28)
    c0 = cols[0][0]
    c2, c3_end = cols[2][0], cols[3][1]
    inner = f"""
  {guides}
  <text x="{c0}" y="66" font-family="{SANS_STACK}" font-size="13" font-weight="700" fill="#0F172A">Unit Summary</text>
  <text x="{c0}" y="90" font-family="{SANS_STACK}" font-size="9.3" fill="#334155">Grids anchor elements.</text>

  <rect x="{c2}" y="58" width="{c3_end - c2}" height="112" rx="8" fill="#EFF6FF" stroke="#93C5FD" />
  <text x="{c2}" y="70" font-family="{SERIF_STACK}" font-size="10.2" font-style="italic" fill="#1E3A8A">“Grids liberate</text>
  <text x="{c3_end}" y="166" font-family="{SANS_STACK}" font-size="8.5" fill="#2563EB" text-anchor="end">creative focus.”</text>
"""
    return svg_phone_shell(inner)


def _l7_q5_correct() -> str:
    # Stacked mobile registration form aligned to crisp vertical column axes x=40..320
    inner = f"""
  <line x1="40" y1="36" x2="40" y2="246" stroke="#60A5FA" stroke-dasharray="3 2" />
  <line x1="320" y1="36" x2="320" y2="246" stroke="#60A5FA" stroke-dasharray="3 2" />
  <text x="40" y="54" font-family="{SANS_STACK}" font-size="15" font-weight="700" fill="#0F172A">Create Study Account</text>

  <text x="40" y="78" font-family="{SANS_STACK}" font-size="9.5" font-weight="600" fill="#334155">Full Name</text>
  <rect x="40" y="84" width="280" height="30" rx="5" fill="#FFFFFF" stroke="#94A3B8" />

  <text x="40" y="134" font-family="{SANS_STACK}" font-size="9.5" font-weight="600" fill="#334155">University Email</text>
  <rect x="40" y="140" width="280" height="30" rx="5" fill="#FFFFFF" stroke="#94A3B8" />

  <rect x="40" y="190" width="280" height="36" rx="6" fill="#0F172A" />
  <text x="180" y="212" font-family="{SANS_STACK}" font-size="10.5" font-weight="600" fill="#FFFFFF" text-anchor="middle">Continue</text>
"""
    return svg_phone_shell(inner)


def _l7_q5_staggered_inputs() -> str:
    inner = f"""
  <text x="34" y="54" font-family="{SANS_STACK}" font-size="15" font-weight="700" fill="#0F172A">Create Study Account</text>

  <text x="54" y="78" font-family="{SANS_STACK}" font-size="9.5" font-weight="600" fill="#334155">Full Name</text>
  <rect x="42" y="84" width="248" height="30" rx="5" fill="#FFFFFF" stroke="#94A3B8" />

  <text x="30" y="134" font-family="{SANS_STACK}" font-size="9.5" font-weight="600" fill="#334155">University Email</text>
  <rect x="64" y="140" width="262" height="30" rx="5" fill="#FFFFFF" stroke="#94A3B8" />

  <rect x="86" y="190" width="190" height="36" rx="6" fill="#0F172A" />
  <text x="181" y="212" font-family="{SANS_STACK}" font-size="10.5" font-weight="600" fill="#FFFFFF" text-anchor="middle">Continue</text>
"""
    return svg_phone_shell(inner)


def _l7_q5_right_labels_uneven() -> str:
    inner = f"""
  <text x="180" y="54" font-family="{SANS_STACK}" font-size="15" font-weight="700" fill="#0F172A" text-anchor="middle">Create Study Account</text>

  <text x="320" y="78" font-family="{SANS_STACK}" font-size="9.5" font-weight="600" fill="#334155" text-anchor="end">Full Name</text>
  <rect x="60" y="84" width="200" height="30" rx="5" fill="#FFFFFF" stroke="#94A3B8" />

  <text x="320" y="134" font-family="{SANS_STACK}" font-size="9.5" font-weight="600" fill="#334155" text-anchor="end">University Email</text>
  <rect x="40" y="140" width="240" height="30" rx="5" fill="#FFFFFF" stroke="#94A3B8" />

  <rect x="34" y="190" width="120" height="36" rx="6" fill="#0F172A" />
  <text x="94" y="212" font-family="{SANS_STACK}" font-size="10.5" font-weight="600" fill="#FFFFFF" text-anchor="middle">Continue</text>
"""
    return svg_phone_shell(inner)


def _l7_q6_correct() -> str:
    # Circular audio play button where triangular icon's centroid is optically centered (nudged slightly right of bounding box center)
    # Circle center = (180, 128), r=34 -> triangle vertices (171, 110), (171, 146), (201, 128) -> centroid x = (171+171+201)/3 = 181!
    inner = f"""
  <text x="180" y="58" font-family="{SANS_STACK}" font-size="14" font-weight="700" fill="#0F172A" text-anchor="middle">Lecture Audio Player</text>
  <circle cx="180" cy="128" r="36" fill="#2563EB" />
  <polygon points="171,110 171,146 201,128" fill="#FFFFFF" />
  <text x="180" y="192" font-family="{SANS_STACK}" font-size="10.2" fill="#475569" text-anchor="middle">Episode 4 · Typographic Rhythm</text>
"""
    return svg_phone_shell(inner)


def _l7_q6_lopsided_left_heavy() -> str:
    # Triangle shifted too far left inside circle so left corners nearly touch rim
    inner = f"""
  <text x="180" y="58" font-family="{SANS_STACK}" font-size="14" font-weight="700" fill="#0F172A" text-anchor="middle">Lecture Audio Player</text>
  <circle cx="180" cy="128" r="36" fill="#2563EB" />
  <polygon points="154,110 154,146 184,128" fill="#FFFFFF" />
  <text x="180" y="192" font-family="{SANS_STACK}" font-size="10.2" fill="#475569" text-anchor="middle">Episode 4 · Typographic Rhythm</text>
"""
    return svg_phone_shell(inner)


def _l7_q6_flat_edge_at_center() -> str:
    # Triangle's flat vertical left edge placed at circle center x=180 so tip pokes into right rim
    inner = f"""
  <text x="180" y="58" font-family="{SANS_STACK}" font-size="14" font-weight="700" fill="#0F172A" text-anchor="middle">Lecture Audio Player</text>
  <circle cx="180" cy="128" r="36" fill="#2563EB" />
  <polygon points="180,110 180,146 212,128" fill="#FFFFFF" />
  <text x="180" y="192" font-family="{SANS_STACK}" font-size="10.2" fill="#475569" text-anchor="middle">Episode 4 · Typographic Rhythm</text>
"""
    return svg_phone_shell(inner)


def _l7_q7_correct() -> str:
    # Two side-by-side plan comparison cards with shared top border, title flowline, price baseline, and CTA button flowline
    guides, cols, _ = svg_grid_guides(4, x_left=34, x_right=326, y_top=44, y_bottom=242, gutter=12, opacity=0.22)
    w = cols[1][1] - cols[0][0]
    c_left, c_right = cols[0][0], cols[2][0]
    inner = f"""
  {guides}
  <line x1="26" y1="84" x2="334" y2="84" stroke="#60A5FA" stroke-dasharray="3 2" />
  <line x1="26" y1="122" x2="334" y2="122" stroke="#60A5FA" stroke-dasharray="3 2" />
  <line x1="26" y1="192" x2="334" y2="192" stroke="#60A5FA" stroke-dasharray="3 2" />

  <rect x="{c_left}" y="56" width="{w}" height="178" rx="8" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="{c_left+12}" y="82" font-family="{SANS_STACK}" font-size="11" font-weight="700" fill="#0F172A">Starter</text>
  <text x="{c_left+12}" y="120" font-family="{SANS_STACK}" font-size="20" font-weight="800" fill="#0F172A">$0</text>
  <text x="{c_left+12}" y="146" font-family="{SANS_STACK}" font-size="9" fill="#475569">3 Projects</text>
  <rect x="{c_left+12}" y="192" width="{w-24}" height="30" rx="5" fill="#E2E8F0" />
  <text x="{c_left+w/2:.1f}" y="211" font-family="{SANS_STACK}" font-size="9.5" font-weight="600" fill="#0F172A" text-anchor="middle">Select</text>

  <rect x="{c_right}" y="56" width="{w}" height="178" rx="8" fill="#FFFFFF" stroke="#2563EB" stroke-width="1.5" />
  <text x="{c_right+12}" y="82" font-family="{SANS_STACK}" font-size="11" font-weight="700" fill="#1D4ED8">Student Pro</text>
  <text x="{c_right+12}" y="120" font-family="{SANS_STACK}" font-size="20" font-weight="800" fill="#0F172A">$9</text>
  <text x="{c_right+12}" y="146" font-family="{SANS_STACK}" font-size="9" fill="#475569">Unlimited Grids</text>
  <rect x="{c_right+12}" y="192" width="{w-24}" height="30" rx="5" fill="#2563EB" />
  <text x="{c_right+w/2:.1f}" y="211" font-family="{SANS_STACK}" font-size="9.5" font-weight="600" fill="#FFFFFF" text-anchor="middle">Upgrade</text>
"""
    return svg_phone_shell(inner)


def _l7_q7_misaligned_baselines() -> str:
    guides, cols, _ = svg_grid_guides(4, x_left=34, x_right=326, y_top=44, y_bottom=242, gutter=12, opacity=0.22)
    w = cols[1][1] - cols[0][0]
    c_left, c_right = cols[0][0], cols[2][0]
    inner = f"""
  {guides}
  <rect x="{c_left}" y="48" width="{w}" height="162" rx="8" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="{c_left+12}" y="70" font-family="{SANS_STACK}" font-size="11" font-weight="700" fill="#0F172A">Starter</text>
  <text x="{c_left+12}" y="102" font-family="{SANS_STACK}" font-size="20" font-weight="800" fill="#0F172A">$0</text>
  <rect x="{c_left+12}" y="166" width="{w-24}" height="30" rx="5" fill="#E2E8F0" />

  <rect x="{c_right}" y="72" width="{w}" height="174" rx="8" fill="#FFFFFF" stroke="#2563EB" stroke-width="1.5" />
  <text x="{c_right+26}" y="106" font-family="{SANS_STACK}" font-size="11" font-weight="700" fill="#1D4ED8">Student Pro</text>
  <text x="{c_right+26}" y="148" font-family="{SANS_STACK}" font-size="20" font-weight="800" fill="#0F172A">$9</text>
  <rect x="{c_right+8}" y="206" width="{w-16}" height="30" rx="5" fill="#2563EB" />
"""
    return svg_phone_shell(inner)


def _l7_q7_colliding_unpadded() -> str:
    inner = f"""
  <rect x="34" y="56" width="146" height="178" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="35" y="70" font-family="{SANS_STACK}" font-size="11" font-weight="700" fill="#0F172A">Starter $0</text>
  <rect x="35" y="202" width="144" height="30" fill="#E2E8F0" />

  <rect x="180" y="56" width="146" height="178" fill="#FFFFFF" stroke="#2563EB" />
  <text x="325" y="136" font-family="{SANS_STACK}" font-size="11" font-weight="700" fill="#1D4ED8" text-anchor="end">Student Pro $9</text>
  <rect x="181" y="160" width="144" height="30" fill="#2563EB" />
"""
    return svg_phone_shell(inner)


LO7_ITEMS = [
    {
        "num": 1,
        "stem": (
            "You are designing a multi-screen mobile workbook where lesson titles, diagram panels, and practice check "
            "boxes repeat on every screen. Which alignment strategy gives learners the strongest cross-screen continuity?"
        ),
        "correct": {
            "verbal": "Anchor titles, diagrams, and check boxes to identical vertical column edges and horizontal flowlines across screens",
            "svg": _l7_q1_correct,
            "alt": "Side-by-side Lesson 1 and Lesson 2 mobile screens where titles, blue diagram boxes, and Check cards align on shared horizontal flowlines.",
            "feedback": (
                "Correct. Snapping recurring components to identical column coordinates and horizontal flowlines makes "
                "multi-screen navigation predictable and effortless."
            ),
        },
        "distractors": [
            {
                "verbal": "Shift margins, diagram widths, and vertical positions freely from Lesson 1 to Lesson 2 for visual variety",
                "svg": _l7_q1_drifting_positions,
                "alt": "Side-by-side Lesson 1 and Lesson 2 screens where Lesson 2's title, diagram, and check box drift downward and inward randomly.",
                "feedback": (
                    "Not quite. Drifting column margins and vertical positions across parallel lesson screens forces "
                    "learners to re-orient visually on every page turn."
                ),
            },
            {
                "verbal": "Center titles and headings on Lesson 1 while switching Lesson 2's titles and headings to flush-right",
                "svg": _l7_q1_flip_alignment,
                "alt": "Lesson 1 centers its header and check title while Lesson 2 pushes its header and check title flush-right.",
                "feedback": (
                    "Not quite. Alternating between centered and flush-right anchors on consecutive screens breaks "
                    "structural consistency without serving any content distinction."
                ),
            },
        ],
        "explanation": "Consistent column and flowline alignment across screens anchors user expectations in multi-page apps.",
    },
    {
        "num": 2,
        "stem": (
            "A horizontal mobile lab card places a square thumbnail image across Columns 1–2 and a title, description, "
            "and 'Launch Lab' button across Columns 3–4. How should the right-hand stack align with the left-hand thumbnail?"
        ),
        "correct": {
            "verbal": "Align the title's top edge and button's bottom edge with the thumbnail's top and bottom horizontal flowlines",
            "svg": _l7_q2_correct,
            "alt": "4-column card where the Solar Cell Lab title and Launch Lab button align cleanly with the top and bottom edges of the left thumbnail.",
            "feedback": (
                "Correct. Sharing top and bottom horizontal flowlines across adjacent columns binds the media thumbnail "
                "and action stack into one cohesive rectangle."
            ),
        },
        "distractors": [
            {
                "verbal": "Start the title halfway down the thumbnail and let the 'Launch Lab' button hang well below the image bottom",
                "svg": _l7_q2_dropped_unaligned,
                "alt": "4-column card where the right-hand title starts mid-image and the blue button drops 32px below the thumbnail bottom.",
                "feedback": (
                    "Not quite. Staggering top and bottom vertical edges between paired columns creates a stepped, "
                    "unbalanced silhouette that weakens grouping."
                ),
            },
            {
                "verbal": "Extend the thumbnail across the central gutter while staggering the title, prose, and button at three x-offsets",
                "svg": _l7_q2_gutter_intrusion,
                "alt": "Card where the thumbnail invades the center gutter and the right-hand title, text, and button start at three jagged left positions.",
                "feedback": (
                    "Not quite. Invading the gutter and staggering left edges across three different x-coordinates "
                    "erases both vertical column and horizontal flowline alignment."
                ),
            },
        ],
        "explanation": "Side-by-side media and text columns cohere when they share crisp vertical column edges and top/bottom flowlines.",
    },
    {
        "num": 3,
        "stem": (
            "A mobile campus-cafe ordering screen lists drinks and soups whose names range from 'Espresso' to "
            "'Roasted Heirloom Tomato Soup' alongside prices. Which alignment supports rapid price comparison?"
        ),
        "correct": {
            "verbal": "Align item names flush-left on the outer left column and align prices flush-right on the outer right column",
            "svg": _l7_q3_correct,
            "alt": "Campus Cafe Menu with dish names flush-left at x=38 and prices flush-right at x=322 forming a crisp vertical column of numbers.",
            "feedback": (
                "Correct. Left-aligned item names create a clean scanning edge for titles while right-aligned prices "
                "stack decimals vertically for effortless comparison."
            ),
        },
        "distractors": [
            {
                "verbal": "Append each price immediately after its dish name so prices zigzag horizontally with title length",
                "svg": _l7_q3_inline_ragged_prices,
                "alt": "Campus Cafe Menu where prices follow em-dashes right after dish names, zig-zagging across four x-positions.",
                "feedback": (
                    "Not quite. Tacking prices onto ragged dish-name endings scatters numbers horizontally so buyers "
                    "cannot scan down a clean price column."
                ),
            },
            {
                "verbal": "Center every dish name and stack its price centered underneath down the middle of the screen",
                "svg": _l7_q3_centered_menu,
                "alt": "Campus Cafe Menu centering dish names and prices down x=180 with ragged starting edges.",
                "feedback": (
                    "Not quite. Centering varying menu names removes the left reading anchor and forces vertical eye "
                    "alternation between names and prices."
                ),
            },
        ],
        "explanation": "Pair flush-left text labels with flush-right numeric columns when users scan variable-length rows alongside values.",
    },
    {
        "num": 4,
        "stem": (
            "On a 4-column summary screen, body notes occupy Columns 1–2 while a bordered quote callout box occupies "
            "Columns 3–4 on the right. If you center the short two-line quote, what reference axis should it center on?"
        ),
        "correct": {
            "verbal": "Center the short quote relative to the horizontal midpoint of its enclosing Columns 3–4 callout box",
            "svg": _l7_q4_correct,
            "alt": "Summary screen where the quote is centered neatly inside the blue bordered callout card occupying Columns 3–4.",
            "feedback": (
                "Correct. Centered text inside a sub-grid container must align to that container's own horizontal "
                "axis so internal left and right padding remain balanced."
            ),
        },
        "distractors": [
            {
                "verbal": "Center the quote on the full screen's midpoint so half of the text spills outside the callout's left border",
                "svg": _l7_q4_centered_to_screen_spilling,
                "alt": "Summary screen where centering the quote at screen center x=180 causes text to slice across the left border of the right-hand callout box.",
                "feedback": (
                    "Not quite. Centering text to the full viewport when its container sits in Columns 3–4 pulls the "
                    "quote out of its box and across the central gutter."
                ),
            },
            {
                "verbal": "Push line one against the callout's top-left corner and line two against its bottom-right corner with zero padding",
                "svg": _l7_q4_zero_padding_border_touch,
                "alt": "Summary screen where quote text touches the top-left and bottom-right strokes of the callout border.",
                "feedback": (
                    "Not quite. Splitting two lines into opposite corners with zero internal padding breaks reading "
                    "continuity and crowds the container border."
                ),
            },
        ],
        "explanation": "Elements inside a bounded card or column module align relative to that module's internal padded bounds.",
    },
    {
        "num": 5,
        "stem": (
            "A mobile registration screen stacks a screen heading, two labeled text inputs ('Full Name' and 'University Email'), "
            "and a 'Continue' button. How should these stacked elements align horizontally?"
        ),
        "correct": {
            "verbal": "Snap the heading, field labels, input left/right borders, and button edges to shared outer grid columns",
            "svg": _l7_q5_correct,
            "alt": "Create Study Account form where the title, labels, two inputs, and Continue button share crisp vertical axes at x=40 and x=320.",
            "feedback": (
                "Correct. Anchoring labels, inputs, and action buttons to shared left and right column lines creates "
                "a clean vertical chute down the form."
            ),
        },
        "distractors": [
            {
                "verbal": "Offset each label, input box, and button at different horizontal indents and widths down the screen",
                "svg": _l7_q5_staggered_inputs,
                "alt": "Create Study Account form where labels, input fields, and button jitter across five different left and right edges.",
                "feedback": (
                    "Not quite. Staggered x-offsets across consecutive form controls introduce visual jitter and weaken "
                    "the connection between labels and their inputs."
                ),
            },
            {
                "verbal": "Align field labels flush-right on the right margin above narrower centered input boxes and a left-aligned button",
                "svg": _l7_q5_right_labels_uneven,
                "alt": "Create Study Account form with labels pushed to the far-right margin while input boxes float off-center.",
                "feedback": (
                    "Not quite. Separating right-aligned labels from centered inputs forces wide diagonal eye jumps "
                    "before typing into each field."
                ),
            },
        ],
        "explanation": "Stacked mobile form labels, inputs, and primary buttons read fastest when anchored to one shared left/right column span.",
    },
    {
        "num": 6,
        "stem": (
            "In a mobile lecture player, a right-pointing white 'Play' triangle sits inside a circular blue button. "
            "Aligning the triangle's geometric bounding box exactly to the circle's center makes it look lopsided. What fixes this?"
        ),
        "correct": {
            "verbal": "Nudge the triangle slightly rightward so its visual center of mass (centroid) aligns optically inside the circle",
            "svg": _l7_q6_correct,
            "alt": "Blue circular play button where the white right-pointing triangle is optically balanced around its centroid.",
            "feedback": (
                "Correct. Because a right-pointing triangle carries twice as much mass on its flat left base as at its "
                "tip, optical alignment nudges it slightly right to look balanced."
            ),
        },
        "distractors": [
            {
                "verbal": "Shift the triangle leftward so its flat vertical base presses close against the circle's left rim",
                "svg": _l7_q6_lopsided_left_heavy,
                "alt": "Blue circular play button where the white triangle sits far to the left, crowding the left rim.",
                "feedback": (
                    "Not quite. Shifting the heavy vertical base closer to the left rim exaggerates left-heaviness "
                    "and leaves an awkward void on the right."
                ),
            },
            {
                "verbal": "Place the triangle's flat left edge directly on the circle's center point so the tip pokes the right rim",
                "svg": _l7_q6_flat_edge_at_center,
                "alt": "Blue circular play button where the triangle sits entirely in the right half of the circle.",
                "feedback": (
                    "Not quite. Anchoring the left base at the circle's center pushes the entire icon into the right "
                    "hemisphere and nearly touches the right border."
                ),
            },
        ],
        "explanation": "Asymmetric icons such as play triangles require optical alignment around visual weight rather than raw bounding boxes.",
    },
    {
        "num": 7,
        "stem": (
            "A mobile pricing screen places two plan cards ('Starter' and 'Student Pro') side-by-side across a 4-column "
            "grid. How should internal titles, prices, and action buttons align between the two cards?"
        ),
        "correct": {
            "verbal": "Align card tops, plan titles, price baselines, and bottom buttons along shared horizontal flowlines",
            "svg": _l7_q7_correct,
            "alt": "Side-by-side Starter and Student Pro cards with matching top borders, aligned plan titles, aligned $0/$9 baselines, and aligned bottom buttons.",
            "feedback": (
                "Correct. Shared horizontal flowlines across side-by-side comparison cards let users scan straight "
                "across plan names, prices, and actions effortlessly."
            ),
        },
        "distractors": [
            {
                "verbal": "Offset the second card downward and place titles, prices, and buttons at different heights in each card",
                "svg": _l7_q7_misaligned_baselines,
                "alt": "Side-by-side Starter and Student Pro cards shifted vertically with mismatched title, price, and button heights.",
                "feedback": (
                    "Not quite. Staggering card tops, price baselines, and action buttons forces diagonal eye jumps "
                    "when comparing equivalent plan attributes."
                ),
            },
            {
                "verbal": "Remove the central gutter and internal card padding so text and buttons press against opposite borders",
                "svg": _l7_q7_colliding_unpadded,
                "alt": "Starter and Student Pro boxes fused together at x=180 with unpadded text and mismatched button heights.",
                "feedback": (
                    "Not quite. Eliminating the gutter and internal padding crowds text into card borders and breaks "
                    "horizontal comparison across rows."
                ),
            },
        ],
        "explanation": "Side-by-side comparison cards rely on shared horizontal flowlines so matching fields sit at identical y-coordinates.",
    },
]
