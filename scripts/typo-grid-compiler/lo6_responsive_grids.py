#!/usr/bin/env python3
"""
LO 6 (KC_GRID_RESPONSIVE): Evaluate responsive mobile and multi-device grid layouts
to maintain consistent structure, adequate gutters/margins, and logical content flow
across columns and down the screen.
Prepares Readability Evaluation Worksheet Criterion 6 (Underlying Grid Structure & Flow) & Criterion 8.
"""

from __future__ import annotations

from svg_mockup_lib import SANS_STACK, svg_grid_guides, svg_phone_shell, svg_text_lines

LO6_META = {
    "lo_id": "OBJ_GRID_RESPONSIVE",
    "kc_id": "KC_GRID_RESPONSIVE",
    "kc_title": "Evaluate responsive mobile grid layouts and logical content flow",
    "slug": "lo6_responsive_grids",
    "topic_number": 6,
    "title": "LO 6: Responsive Mobile Grids & Content Flow",
    "container_label": "Topic 6: Responsive Grids & Flow",
    "TargetKeys": ["a", "c", "b", "c", "a", "b", "c"],
}

LO6_LESSON_BLOCKS = [
    {
        "kind": "callout",
        "paragraphs": [
            "Learning Objective 6 (Prepares Worksheet Criterion 6 — Grid Consistency & Logical Flow): Evaluate how responsive grids adapt column counts across breakpoints, keep grid margins and gutters consistent down a mobile screen, and preserve logical reading order when content reflows. Complete all 7 practice assessments below to unlock Page 7."
        ],
    },
    {
        "kind": "paragraph",
        "text": (
            "Mobile screens offer roughly a quarter of the horizontal width of a laptop display. Rather than shrinking "
            "a 12-column desktop layout down to unreadable micro-type, responsive grids adjust column counts at breakpoints "
            "(for example, 12 columns on desktop, 8 on tablet, and 4 on mobile) so cards and text blocks reflow cleanly."
        ),
    },
    {
        "kind": "concept_cards",
        "title": "Core Rules for Responsive Mobile Grids & Flow",
        "cards": [
            {
                "badge": "Breakpoints & Reflow",
                "title": "Reduce Column Counts & Stack Cleanly on Narrow Screens",
                "body": (
                    "Use fluid columns that adapt within a device range and step down to fewer columns (e.g., 4 columns on mobile) "
                    "at breakpoints. Multi-column desktop cards reflow vertically so touch targets and text stay legible without horizontal scrolling."
                ),
            },
            {
                "badge": "Logical Flow",
                "title": "Preserve Paired Semantic Order During Vertical Reflow",
                "body": (
                    "When side-by-side pairs (such as Diagram 1 + Caption 1) stack into one mobile column, keep related items "
                    "grouped in sequence (Diagram 1 -> Caption 1 -> Diagram 2 -> Caption 2) rather than detaching all images above all text."
                ),
            },
            {
                "badge": "Grid Consistency",
                "title": "Keep Shared Margins & Column Edges Down the Entire Screen",
                "body": (
                    "Even when a mobile screen mixes a full-width hero, 2-up metric tiles, and stacked list cards, every section "
                    "should snap to the same underlying 4-column grid, outer margins, and gutters from top to bottom."
                ),
            },
        ],
    },
]


# --- SVG Renderers for LO 6 (7 items x 3 designs = 21 SVGs) ---

def _l6_q1_correct() -> str:
    # 4-column mobile grid reflowing course cards vertically at full 4-column width
    guides, cols, _ = svg_grid_guides(4, x_left=34, x_right=326, y_top=36, y_bottom=246, gutter=10, opacity=0.32)
    x0, x1 = cols[0][0], cols[3][1]
    inner = f"""
  {guides}
  <text x="{x0}" y="52" font-family="{SANS_STACK}" font-size="14" font-weight="700" fill="#0F172A">Enrolled Courses</text>
  <rect x="{x0}" y="64" width="{x1-x0}" height="52" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="{x0+12}" y="84" font-family="{SANS_STACK}" font-size="10.5" font-weight="700" fill="#0F172A">Interaction Design</text>
  <text x="{x0+12}" y="102" font-family="{SANS_STACK}" font-size="9.2" fill="#475569">Module 2 · Grid Systems</text>

  <rect x="{x0}" y="126" width="{x1-x0}" height="52" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="{x0+12}" y="146" font-family="{SANS_STACK}" font-size="10.5" font-weight="700" fill="#0F172A">Cognitive Modeling</text>
  <text x="{x0+12}" y="164" font-family="{SANS_STACK}" font-size="9.2" fill="#475569">Module 4 · Skill Curves</text>

  <rect x="{x0}" y="188" width="{x1-x0}" height="52" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="{x0+12}" y="208" font-family="{SANS_STACK}" font-size="10.5" font-weight="700" fill="#0F172A">Learning Analytics</text>
  <text x="{x0+12}" y="226" font-family="{SANS_STACK}" font-size="9.2" fill="#475569">Module 1 · Telemetry</text>
"""
    return svg_phone_shell(inner)


def _l6_q1_shrunk_desktop() -> str:
    # 12 tiny columns squeezed onto phone with 3 microscopic cards side-by-side
    guides, cols, _ = svg_grid_guides(12, x_left=26, x_right=334, y_top=36, y_bottom=246, gutter=4, opacity=0.35)
    inner = f"""
  {guides}
  <text x="26" y="50" font-family="{SANS_STACK}" font-size="9" font-weight="700" fill="#0F172A">Enrolled Courses</text>
  <rect x="26" y="60" width="96" height="58" rx="4" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="30" y="76" font-family="{SANS_STACK}" font-size="6.2" font-weight="700" fill="#0F172A">Interaction Design</text>
  <text x="30" y="88" font-family="{SANS_STACK}" font-size="5.5" fill="#475569">Module 2 · Grids</text>

  <rect x="132" y="60" width="96" height="58" rx="4" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="136" y="76" font-family="{SANS_STACK}" font-size="6.2" font-weight="700" fill="#0F172A">Cognitive Model</text>
  <text x="136" y="88" font-family="{SANS_STACK}" font-size="5.5" fill="#475569">Module 4 · Curves</text>

  <rect x="238" y="60" width="96" height="58" rx="4" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="242" y="76" font-family="{SANS_STACK}" font-size="6.2" font-weight="700" fill="#0F172A">Learning Data</text>
  <text x="242" y="88" font-family="{SANS_STACK}" font-size="5.5" fill="#475569">Module 1 · Logs</text>
"""
    return svg_phone_shell(inner)


def _l6_q1_clipped_overflow() -> str:
    # Fixed desktop width clipped off right edge of phone screen with horizontal scrollbar
    inner = f"""
  <clipPath id="phoneClipQ1"><rect x="19" y="27" width="322" height="232" /></clipPath>
  <g clip-path="url(#phoneClipQ1)">
    <text x="34" y="52" font-family="{SANS_STACK}" font-size="14" font-weight="700" fill="#0F172A">Enrolled Courses</text>
    <rect x="34" y="66" width="180" height="90" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
    <text x="46" y="92" font-family="{SANS_STACK}" font-size="11" font-weight="700" fill="#0F172A">Interaction Design</text>
    <rect x="228" y="66" width="180" height="90" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
    <text x="240" y="92" font-family="{SANS_STACK}" font-size="11" font-weight="700" fill="#0F172A">Cognitive Modeling</text>
    <rect x="24" y="246" width="130" height="6" rx="3" fill="#64748B" />
  </g>
"""
    return svg_phone_shell(inner)


def _l6_q2_correct() -> str:
    # 4 metrics inside visible 2-col card containers on 4-col mobile grid
    guides, cols, _ = svg_grid_guides(4, x_left=34, x_right=326, y_top=36, y_bottom=246, gutter=10, opacity=0.3)
    left_w = cols[1][1] - cols[0][0]
    c_left = cols[0][0]
    c_right = cols[2][0]
    inner = f"""
  {guides}
  <text x="{c_left}" y="52" font-family="{SANS_STACK}" font-size="14" font-weight="700" fill="#0F172A">Study Progress</text>
  <rect x="{c_left}" y="66" width="{left_w}" height="74" rx="7" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="{c_left+12}" y="88" font-family="{SANS_STACK}" font-size="9" fill="#64748B">Streak</text>
  <text x="{c_left+12}" y="116" font-family="{SANS_STACK}" font-size="18" font-weight="800" fill="#0F172A">12 Days</text>

  <rect x="{c_right}" y="66" width="{left_w}" height="74" rx="7" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="{c_right+12}" y="88" font-family="{SANS_STACK}" font-size="9" fill="#64748B">Accuracy</text>
  <text x="{c_right+12}" y="116" font-family="{SANS_STACK}" font-size="18" font-weight="800" fill="#0F172A">89%</text>

  <rect x="{c_left}" y="152" width="{left_w}" height="74" rx="7" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="{c_left+12}" y="174" font-family="{SANS_STACK}" font-size="9" fill="#64748B">Cards Due</text>
  <text x="{c_left+12}" y="202" font-family="{SANS_STACK}" font-size="18" font-weight="800" fill="#0F172A">24</text>

  <rect x="{c_right}" y="152" width="{left_w}" height="74" rx="7" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="{c_right+12}" y="174" font-family="{SANS_STACK}" font-size="9" fill="#64748B">Mastered</text>
  <text x="{c_right+12}" y="202" font-family="{SANS_STACK}" font-size="18" font-weight="800" fill="#0F172A">148</text>
"""
    return svg_phone_shell(inner)


def _l6_q2_uncontained_floating() -> str:
    # Invisible columns alone with no containers, floating numbers/labels
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="14" font-weight="700" fill="#0F172A">Study Progress</text>
  <text x="34" y="88" font-family="{SANS_STACK}" font-size="10" fill="#475569">Streak 12 Days</text>
  <text x="184" y="88" font-family="{SANS_STACK}" font-size="10" fill="#475569">Accuracy 89%</text>
  <text x="34" y="112" font-family="{SANS_STACK}" font-size="10" fill="#475569">Cards Due 24</text>
  <text x="184" y="112" font-family="{SANS_STACK}" font-size="10" fill="#475569">Mastered 148</text>
"""
    return svg_phone_shell(inner)


def _l6_q2_four_cramped_single_row() -> str:
    guides, cols, _ = svg_grid_guides(4, x_left=34, x_right=326, y_top=36, y_bottom=246, gutter=10, opacity=0.3)
    tiles = [f'<text x="34" y="52" font-family="{SANS_STACK}" font-size="14" font-weight="700" fill="#0F172A">Study Progress</text>']
    for (x0, x1), lbl, val in zip(cols, ["Streak", "Acc.", "Due", "Done"], ["12d", "89%", "24", "148"]):
        tiles.append(f'<rect x="{x0}" y="68" width="{x1-x0}" height="156" rx="5" fill="#FFFFFF" stroke="#CBD5E1" />')
        tiles.append(f'<text x="{x0+5}" y="88" font-family="{SANS_STACK}" font-size="7.5" fill="#64748B">{lbl}</text>')
        tiles.append(f'<text x="{x0+5}" y="110" font-family="{SANS_STACK}" font-size="10" font-weight="700" fill="#0F172A">{val}</text>')
    return svg_phone_shell(guides + "\n  " + "\n  ".join(tiles))


def _l6_q3_correct() -> str:
    # Asymmetric hero (3 cols text + 1 col badge) + 2+2 symmetrical product cards ALL sharing the exact 4-col grid
    guides, cols, _ = svg_grid_guides(4, x_left=34, x_right=326, y_top=36, y_bottom=246, gutter=10, opacity=0.34)
    c0, c3_end = cols[0][0], cols[3][1]
    c2_end = cols[2][1]
    c3_start = cols[3][0]
    half_w = cols[1][1] - cols[0][0]
    right_start = cols[2][0]
    inner = f"""
  {guides}
  <rect x="{c0}" y="44" width="{c2_end - c0}" height="82" rx="7" fill="#0F172A" />
  <text x="{c0+12}" y="70" font-family="{SANS_STACK}" font-size="12.5" font-weight="700" fill="#FFFFFF">Design Studio</text>
  <text x="{c0+12}" y="90" font-family="{SANS_STACK}" font-size="9" fill="#CBD5E1">Fall Portfolio Critiques</text>
  <rect x="{c3_start}" y="44" width="{c3_end - c3_start}" height="82" rx="7" fill="#2563EB" />
  <text x="{(c3_start+c3_end)/2:.1f}" y="88" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#FFFFFF" text-anchor="middle">Join</text>

  <rect x="{c0}" y="138" width="{half_w}" height="94" rx="7" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="{c0+10}" y="164" font-family="{SANS_STACK}" font-size="10" font-weight="700" fill="#0F172A">Typography</text>
  <text x="{c0+10}" y="182" font-family="{SANS_STACK}" font-size="8.8" fill="#475569">5 Lessons</text>

  <rect x="{right_start}" y="138" width="{half_w}" height="94" rx="7" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="{right_start+10}" y="164" font-family="{SANS_STACK}" font-size="10" font-weight="700" fill="#0F172A">Grid Systems</text>
  <text x="{right_start+10}" y="182" font-family="{SANS_STACK}" font-size="8.8" fill="#475569">4 Lessons</text>
"""
    return svg_phone_shell(inner)


def _l6_q3_offgrid_hero() -> str:
    guides, cols, _ = svg_grid_guides(4, x_left=34, x_right=326, y_top=36, y_bottom=246, gutter=10, opacity=0.38)
    half_w = cols[1][1] - cols[0][0]
    inner = f"""
  {guides}
  <rect x="20" y="44" width="212" height="82" rx="7" fill="#0F172A" />
  <text x="30" y="70" font-family="{SANS_STACK}" font-size="12.5" font-weight="700" fill="#FFFFFF">Design Studio</text>
  <rect x="248" y="52" width="92" height="68" rx="7" fill="#2563EB" />
  <text x="294" y="90" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#FFFFFF" text-anchor="middle">Join</text>

  <rect x="{cols[0][0]}" y="138" width="{half_w}" height="94" rx="7" fill="#FFFFFF" stroke="#CBD5E1" />
  <rect x="{cols[2][0]}" y="138" width="{half_w}" height="94" rx="7" fill="#FFFFFF" stroke="#CBD5E1" />
"""
    return svg_phone_shell(inner)


def _l6_q3_gutter_aligned_cards() -> str:
    guides, cols, _ = svg_grid_guides(4, x_left=34, x_right=326, y_top=36, y_bottom=246, gutter=12, opacity=0.45)
    # Cards start and stop right inside the gutters instead of column edges
    inner = f"""
  {guides}
  <rect x="94" y="44" width="172" height="82" rx="7" fill="#0F172A" />
  <text x="180" y="88" font-family="{SANS_STACK}" font-size="12" font-weight="700" fill="#FFFFFF" text-anchor="middle">Design Studio</text>
  <rect x="94" y="138" width="80" height="94" rx="7" fill="#FFFFFF" stroke="#CBD5E1" />
  <rect x="186" y="138" width="80" height="94" rx="7" fill="#FFFFFF" stroke="#CBD5E1" />
"""
    return svg_phone_shell(inner)


def _l6_q4_correct() -> str:
    # Logical mobile vertical flow: Step 1 Visual -> Step 1 Text -> Step 2 Visual -> Step 2 Text
    inner = f"""
  <rect x="34" y="38" width="292" height="44" rx="6" fill="#DBEAFE" />
  <text x="180" y="64" font-family="{SANS_STACK}" font-size="9.8" font-weight="700" fill="#1E40AF" text-anchor="middle">[Diagram 1: Mitosis Prophase]</text>
  <text x="34" y="98" font-family="{SANS_STACK}" font-size="10.2" font-weight="700" fill="#0F172A">Step 1: Prophase Condensation</text>
  <text x="34" y="113" font-family="{SANS_STACK}" font-size="9.2" fill="#475569">Chromatin condenses into visible sister chromatids.</text>

  <rect x="34" y="134" width="292" height="44" rx="6" fill="#DCFCE7" />
  <text x="180" y="160" font-family="{SANS_STACK}" font-size="9.8" font-weight="700" fill="#166534" text-anchor="middle">[Diagram 2: Metaphase Plate]</text>
  <text x="34" y="194" font-family="{SANS_STACK}" font-size="10.2" font-weight="700" fill="#0F172A">Step 2: Equatorial Alignment</text>
  <text x="34" y="209" font-family="{SANS_STACK}" font-size="9.2" fill="#475569">Spindle fibers align chromosomes along the center.</text>
"""
    return svg_phone_shell(inner)


def _l6_q4_detached_diagrams() -> str:
    # Both diagrams grouped together at top, detached from their explanations below
    inner = f"""
  <rect x="34" y="38" width="292" height="44" rx="6" fill="#DBEAFE" />
  <text x="180" y="64" font-family="{SANS_STACK}" font-size="9.8" font-weight="700" fill="#1E40AF" text-anchor="middle">[Diagram 1: Mitosis Prophase]</text>
  <rect x="34" y="90" width="292" height="44" rx="6" fill="#DCFCE7" />
  <text x="180" y="116" font-family="{SANS_STACK}" font-size="9.8" font-weight="700" fill="#166534" text-anchor="middle">[Diagram 2: Metaphase Plate]</text>

  <text x="34" y="156" font-family="{SANS_STACK}" font-size="10.2" font-weight="700" fill="#0F172A">Step 1: Prophase Condensation</text>
  <text x="34" y="171" font-family="{SANS_STACK}" font-size="9.2" fill="#475569">Chromatin condenses into visible sister chromatids.</text>
  <text x="34" y="198" font-family="{SANS_STACK}" font-size="10.2" font-weight="700" fill="#0F172A">Step 2: Equatorial Alignment</text>
  <text x="34" y="213" font-family="{SANS_STACK}" font-size="9.2" fill="#475569">Spindle fibers align chromosomes along the center.</text>
"""
    return svg_phone_shell(inner)


def _l6_q4_reversed_pairs() -> str:
    # Step 2 explanation placed above Diagram 1
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="10.2" font-weight="700" fill="#0F172A">Step 2: Equatorial Alignment</text>
  <text x="34" y="67" font-family="{SANS_STACK}" font-size="9.2" fill="#475569">Spindle fibers align chromosomes along the center.</text>
  <rect x="34" y="82" width="292" height="44" rx="6" fill="#DBEAFE" />
  <text x="180" y="108" font-family="{SANS_STACK}" font-size="9.8" font-weight="700" fill="#1E40AF" text-anchor="middle">[Diagram 1: Mitosis Prophase]</text>
  <text x="34" y="148" font-family="{SANS_STACK}" font-size="10.2" font-weight="700" fill="#0F172A">Step 1: Prophase Condensation</text>
  <rect x="34" y="164" width="292" height="44" rx="6" fill="#DCFCE7" />
  <text x="180" y="190" font-family="{SANS_STACK}" font-size="9.8" font-weight="700" fill="#166534" text-anchor="middle">[Diagram 2: Metaphase Plate]</text>
"""
    return svg_phone_shell(inner)


def _l6_q5_correct() -> str:
    # Fluid 4-column grid adapting cleanly across compact and slightly wider phone viewports with intact gutters
    inner = f"""
  <rect x="26" y="42" width="132" height="196" rx="10" fill="#FFFFFF" stroke="#94A3B8" />
  <text x="92" y="58" font-family="{SANS_STACK}" font-size="8.5" font-weight="700" fill="#475569" text-anchor="middle">360px Phone</text>
  <rect x="36" y="68" width="52" height="72" rx="5" fill="#EFF6FF" stroke="#93C5FD" />
  <rect x="96" y="68" width="52" height="72" rx="5" fill="#EFF6FF" stroke="#93C5FD" />
  <rect x="36" y="148" width="112" height="74" rx="5" fill="#F8FAFC" stroke="#CBD5E1" />

  <rect x="174" y="42" width="160" height="196" rx="10" fill="#FFFFFF" stroke="#94A3B8" />
  <text x="254" y="58" font-family="{SANS_STACK}" font-size="8.5" font-weight="700" fill="#475569" text-anchor="middle">430px Phone</text>
  <rect x="186" y="68" width="64" height="72" rx="5" fill="#EFF6FF" stroke="#93C5FD" />
  <rect x="258" y="68" width="64" height="72" rx="5" fill="#EFF6FF" stroke="#93C5FD" />
  <rect x="186" y="148" width="136" height="74" rx="5" fill="#F8FAFC" stroke="#CBD5E1" />
"""
    return svg_phone_shell(inner)


def _l6_q5_fixed_overflow() -> str:
    inner = f"""
  <rect x="26" y="42" width="132" height="196" rx="10" fill="#FFFFFF" stroke="#94A3B8" />
  <text x="92" y="58" font-family="{SANS_STACK}" font-size="8.5" font-weight="700" fill="#475569" text-anchor="middle">360px Phone</text>
  <clipPath id="miniClip"><rect x="27" y="64" width="130" height="172" /></clipPath>
  <g clip-path="url(#miniClip)">
    <rect x="36" y="68" width="84" height="72" rx="5" fill="#FEE2E2" stroke="#EF4444" />
    <rect x="128" y="68" width="84" height="72" rx="5" fill="#FEE2E2" stroke="#EF4444" />
    <rect x="36" y="148" width="176" height="74" rx="5" fill="#F8FAFC" stroke="#CBD5E1" />
  </g>

  <rect x="174" y="42" width="160" height="196" rx="10" fill="#FFFFFF" stroke="#94A3B8" />
  <text x="254" y="58" font-family="{SANS_STACK}" font-size="8.5" font-weight="700" fill="#475569" text-anchor="middle">430px Phone</text>
  <rect x="186" y="68" width="64" height="72" rx="5" fill="#EFF6FF" stroke="#93C5FD" />
  <rect x="258" y="68" width="64" height="72" rx="5" fill="#EFF6FF" stroke="#93C5FD" />
  <rect x="186" y="148" width="136" height="74" rx="5" fill="#F8FAFC" stroke="#CBD5E1" />
"""
    return svg_phone_shell(inner)


def _l6_q5_collapsed_zero_gutters() -> str:
    inner = f"""
  <rect x="26" y="42" width="132" height="196" rx="10" fill="#FFFFFF" stroke="#94A3B8" />
  <text x="92" y="58" font-family="{SANS_STACK}" font-size="8.5" font-weight="700" fill="#475569" text-anchor="middle">360px Phone</text>
  <rect x="27" y="68" width="65" height="76" fill="#EFF6FF" stroke="#93C5FD" />
  <rect x="92" y="68" width="65" height="76" fill="#EFF6FF" stroke="#93C5FD" />
  <rect x="27" y="144" width="130" height="92" fill="#F8FAFC" stroke="#CBD5E1" />

  <rect x="174" y="42" width="160" height="196" rx="10" fill="#FFFFFF" stroke="#94A3B8" />
  <text x="254" y="58" font-family="{SANS_STACK}" font-size="8.5" font-weight="700" fill="#475569" text-anchor="middle">430px Phone</text>
  <rect x="175" y="68" width="79" height="76" fill="#EFF6FF" stroke="#93C5FD" />
  <rect x="254" y="68" width="79" height="76" fill="#EFF6FF" stroke="#93C5FD" />
  <rect x="175" y="144" width="158" height="92" fill="#F8FAFC" stroke="#CBD5E1" />
"""
    return svg_phone_shell(inner)


def _l6_q6_correct() -> str:
    # Featured diagram spans all 4 mobile columns cleanly above 2+2 comparison cards
    guides, cols, _ = svg_grid_guides(4, x_left=34, x_right=326, y_top=36, y_bottom=246, gutter=10, opacity=0.32)
    c0, c3_end = cols[0][0], cols[3][1]
    half_w = cols[1][1] - cols[0][0]
    inner = f"""
  {guides}
  <rect x="{c0}" y="44" width="{c3_end - c0}" height="96" rx="7" fill="#0F172A" />
  <circle cx="180" cy="92" r="26" fill="none" stroke="#38BDF8" stroke-width="2.5" />
  <text x="48" y="64" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#E2E8F0">Cardiac Valve Diagram</text>

  <rect x="{c0}" y="152" width="{half_w}" height="82" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="{c0+10}" y="176" font-family="{SANS_STACK}" font-size="10" font-weight="700" fill="#0F172A">Systole</text>
  <text x="{c0+10}" y="194" font-family="{SANS_STACK}" font-size="8.8" fill="#475569">Ventricles contract</text>

  <rect x="{cols[2][0]}" y="152" width="{half_w}" height="82" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="{cols[2][0]+10}" y="176" font-family="{SANS_STACK}" font-size="10" font-weight="700" fill="#0F172A">Diastole</text>
  <text x="{cols[2][0]+10}" y="194" font-family="{SANS_STACK}" font-size="8.8" fill="#475569">Chambers refill</text>
"""
    return svg_phone_shell(inner)


def _l6_q6_single_col_postage_stamp() -> str:
    guides, cols, _ = svg_grid_guides(4, x_left=34, x_right=326, y_top=36, y_bottom=246, gutter=10, opacity=0.35)
    c0, c0_end = cols[0]
    half_w = cols[1][1] - cols[0][0]
    inner = f"""
  {guides}
  <rect x="{c0}" y="44" width="{c0_end - c0}" height="96" rx="7" fill="#0F172A" />
  <circle cx="{(c0+c0_end)/2:.1f}" cy="92" r="14" fill="none" stroke="#38BDF8" stroke-width="2" />
  <rect x="{c0}" y="152" width="{half_w}" height="82" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
  <rect x="{cols[2][0]}" y="152" width="{half_w}" height="82" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
"""
    return svg_phone_shell(inner)


def _l6_q6_lopsided_bleed() -> str:
    guides, cols, _ = svg_grid_guides(4, x_left=34, x_right=326, y_top=36, y_bottom=246, gutter=10, opacity=0.35)
    half_w = cols[1][1] - cols[0][0]
    inner = f"""
  {guides}
  <rect x="19" y="44" width="276" height="96" rx="0" fill="#0F172A" />
  <circle cx="155" cy="92" r="24" fill="none" stroke="#38BDF8" stroke-width="2.5" />
  <rect x="{cols[0][0]}" y="152" width="{half_w}" height="82" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
  <rect x="{cols[2][0]}" y="152" width="{half_w}" height="82" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
"""
    return svg_phone_shell(inner)


def _l6_q7_correct() -> str:
    # Recipe app maintaining consistent 4-column grid, outer margins (34..326), and 10px gutters from top to bottom
    guides, cols, _ = svg_grid_guides(4, x_left=34, x_right=326, y_top=36, y_bottom=246, gutter=10, opacity=0.28)
    c0, c3_end = cols[0][0], cols[3][1]
    half_w = cols[1][1] - cols[0][0]
    inner = f"""
  {guides}
  <rect x="{c0}" y="42" width="{c3_end - c0}" height="58" rx="7" fill="#0F172A" />
  <text x="{c0+12}" y="68" font-family="{SANS_STACK}" font-size="13" font-weight="700" fill="#FFFFFF">Roasted Chickpea Bowl</text>
  <text x="{c0+12}" y="86" font-family="{SANS_STACK}" font-size="8.8" fill="#CBD5E1">25 mins · High Fiber</text>

  <rect x="{c0}" y="110" width="{half_w}" height="48" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
  <text x="{c0+10}" y="132" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#0F172A">Prep Time</text>
  <text x="{c0+10}" y="148" font-family="{SANS_STACK}" font-size="9" fill="#475569">10 minutes</text>

  <rect x="{cols[2][0]}" y="110" width="{half_w}" height="48" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
  <text x="{cols[2][0]+10}" y="132" font-family="{SANS_STACK}" font-size="9.5" font-weight="700" fill="#0F172A">Cook Time</text>
  <text x="{cols[2][0]+10}" y="148" font-family="{SANS_STACK}" font-size="9" fill="#475569">15 minutes</text>

  <rect x="{c0}" y="168" width="{c3_end - c0}" height="68" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="{c0+12}" y="190" font-family="{SANS_STACK}" font-size="10" font-weight="700" fill="#0F172A">Step 1: Toss &amp; Roast</text>
  <text x="{c0+12}" y="208" font-family="{SANS_STACK}" font-size="9" fill="#475569">Coat rinsed chickpeas in olive oil and cumin at 425°F.</text>
"""
    return svg_phone_shell(inner)


def _l6_q7_shifting_margins_grids() -> str:
    # Every band uses a different outer margin and arbitrary column split
    inner = f"""
  <rect x="22" y="42" width="316" height="54" rx="7" fill="#0F172A" />
  <text x="34" y="72" font-family="{SANS_STACK}" font-size="13" font-weight="700" fill="#FFFFFF">Roasted Chickpea Bowl</text>

  <rect x="52" y="106" width="82" height="48" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
  <rect x="140" y="106" width="82" height="48" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
  <rect x="228" y="106" width="82" height="48" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />

  <rect x="38" y="166" width="248" height="68" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
  <text x="50" y="192" font-family="{SANS_STACK}" font-size="10" font-weight="700" fill="#0F172A">Step 1: Toss &amp; Roast</text>
"""
    return svg_phone_shell(inner)


def _l6_q7_cramped_zero_gutter_tiles() -> str:
    inner = f"""
  <rect x="34" y="42" width="292" height="58" fill="#0F172A" />
  <text x="46" y="74" font-family="{SANS_STACK}" font-size="13" font-weight="700" fill="#FFFFFF">Roasted Chickpea Bowl</text>
  <rect x="34" y="100" width="146" height="54" fill="#F8FAFC" stroke="#94A3B8" />
  <rect x="180" y="100" width="146" height="54" fill="#F8FAFC" stroke="#94A3B8" />
  <rect x="34" y="154" width="292" height="82" fill="#FFFFFF" stroke="#94A3B8" />
  <text x="36" y="178" font-family="{SANS_STACK}" font-size="10" font-weight="700" fill="#0F172A">Step 1: Toss &amp; Roast</text>
"""
    return svg_phone_shell(inner)


LO6_ITEMS = [
    {
        "num": 1,
        "stem": (
            "A university portal displays three course cards side-by-side on a 12-column desktop screen. "
            "How should the grid adapt when a student opens the same portal on a portrait mobile phone?"
        ),
        "correct": {
            "verbal": "Step down to a 4-column mobile grid and reflow the three course cards into full-width vertical cards",
            "svg": _l6_q1_correct,
            "alt": "4-column mobile screen stacking the three Enrolled Courses cards vertically across all four columns at legible text size.",
            "feedback": (
                "Correct. Reducing column count at the mobile breakpoint and stacking cards vertically preserves "
                "comfortable tap targets and readable typography."
            ),
        },
        "distractors": [
            {
                "verbal": "Preserve all 12 desktop columns on the phone and shrink the three side-by-side cards to 6px micro-type",
                "svg": _l6_q1_shrunk_desktop,
                "alt": "Mobile screen squeezing 12 tiny columns and three minuscule side-by-side cards onto a narrow viewport.",
                "feedback": (
                    "Not quite. Scaling a 12-column desktop row proportionally onto a phone screen shrinks titles "
                    "and touch targets below legible mobile thresholds."
                ),
            },
            {
                "verbal": "Lock the three-card row at its desktop pixel width so cards clip off the right edge with horizontal scroll",
                "svg": _l6_q1_clipped_overflow,
                "alt": "Mobile screen clipping the second course card off the right bezel with a horizontal scrollbar at the bottom.",
                "feedback": (
                    "Not quite. Fixed desktop widths that overflow the mobile viewport hide key courses off-screen "
                    "and force awkward horizontal scrolling."
                ),
            },
        ],
        "explanation": "Responsive breakpoints reduce column counts on smaller viewports (e.g., 12 -> 8 -> 4) so multi-card rows stack cleanly.",
    },
    {
        "num": 2,
        "stem": (
            "On a 4-column mobile study dashboard, you want four summary metrics (Streak, Accuracy, Cards Due, Mastered) "
            "to read as distinct, scannable units without feeling cramped. Which grid arrangement works best?"
        ),
        "correct": {
            "verbal": "Place each metric inside a visible 2-column card container arranged in a 2-by-2 grid separated by gutters",
            "svg": _l6_q2_correct,
            "alt": "4-column mobile Study Progress dashboard with four bordered 2-column metric cards arranged in two clean rows.",
            "feedback": (
                "Correct. Spanning each bordered card across two of the four mobile columns creates a balanced 2-by-2 "
                "layout with clear gutters and generous space for numbers."
            ),
        },
        "distractors": [
            {
                "verbal": "Float bare metric labels and numbers directly on the canvas without containers or clear spacing",
                "svg": _l6_q2_uncontained_floating,
                "alt": "Mobile Study Progress screen with four plain text strings floating without card containers or hierarchy.",
                "feedback": (
                    "Not quite. Invisible grid columns do not create visual containment on their own; without cards "
                    "or strong typographic contrast, adjacent metrics blur together."
                ),
            },
            {
                "verbal": "Squeeze all four metric cards side-by-side into a single 1-column-each row across the narrow phone",
                "svg": _l6_q2_four_cramped_single_row,
                "alt": "Mobile Study Progress screen cramming four skinny tall cards into one row with truncated labels.",
                "feedback": (
                    "Not quite. Forcing four separate metric cards across one narrow mobile row truncates labels "
                    "and leaves tall, awkward empty space inside each strip."
                ),
            },
        ],
        "explanation": "Visible card containers snapped to 2-column spans on a 4-column mobile grid balance containment and breathing room.",
    },
    {
        "num": 3,
        "stem": (
            "A mobile course landing screen pairs an asymmetric top banner (wide title block + compact 'Join' tile) "
            "above two symmetrical module cards. How should the underlying grid organize these two sections?"
        ),
        "correct": {
            "verbal": "Align both the asymmetric 3+1 top banner and the symmetrical 2+2 module cards to one shared 4-column grid",
            "svg": _l6_q3_correct,
            "alt": "4-column mobile landing screen where a 3-column dark banner + 1-column Join tile aligns cleanly with two 2-column module cards below.",
            "feedback": (
                "Correct. Using one shared 4-column grid lets the top row divide asymmetrically (3+1) and the bottom "
                "row divide symmetrically (2+2) while maintaining unified outer edges and gutters."
            ),
        },
        "distractors": [
            {
                "verbal": "Place the asymmetric top banner off-grid into the outer margins while aligning only the bottom cards",
                "svg": _l6_q3_offgrid_hero,
                "alt": "Mobile screen where the top dark banner and Join button jut past the left and right margins of the cards below.",
                "feedback": (
                    "Not quite. Taking the asymmetric banner off-grid breaks the shared vertical margin lines that "
                    "tie the top and bottom sections together."
                ),
            },
            {
                "verbal": "Anchor both the top banner and bottom cards inside the central gutters rather than on column edges",
                "svg": _l6_q3_gutter_aligned_cards,
                "alt": "Mobile screen where narrow boxes float in the center gutters leaving outer columns unused.",
                "feedback": (
                    "Not quite. Gutters exist to separate columns with negative space; content containers should "
                    "start and stop on column edges."
                ),
            },
        ],
        "explanation": "One consistent multi-column grid supports both asymmetric (3+1) and symmetric (2+2) rows with unified outer margins.",
    },
    {
        "num": 4,
        "stem": (
            "On desktop, a mitosis lesson places 'Diagram 1' beside 'Step 1 Text' on Row 1, and 'Diagram 2' beside "
            "'Step 2 Text' on Row 2. When reflowing into a single mobile column, which vertical order preserves logical flow?"
        ),
        "correct": {
            "verbal": "Stack Diagram 1 immediately above Step 1 Text, followed by Diagram 2 immediately above Step 2 Text",
            "svg": _l6_q4_correct,
            "alt": "Mobile screen ordering Diagram 1 -> Step 1 Prophase Text -> Diagram 2 -> Step 2 Metaphase Text.",
            "feedback": (
                "Correct. Preserving each diagram-and-explanation pair sequentially down the mobile column keeps "
                "visual evidence contiguous with its matching step."
            ),
        },
        "distractors": [
            {
                "verbal": "Group Diagram 1 and Diagram 2 together at the top of the screen above both Step 1 and Step 2 explanations",
                "svg": _l6_q4_detached_diagrams,
                "alt": "Mobile screen stacking Diagram 1 and Diagram 2 together at the top while pushing Step 1 and Step 2 text below.",
                "feedback": (
                    "Not quite. Detaching all diagrams from their paired text creates split-attention load as learners "
                    "scroll up and down on a small mobile viewport."
                ),
            },
            {
                "verbal": "Place Step 2's explanation at the top above Diagram 1, followed by Step 1's heading and Diagram 2",
                "svg": _l6_q4_reversed_pairs,
                "alt": "Mobile screen placing Step 2 text first above Diagram 1, scrambling the chronological mitosis sequence.",
                "feedback": (
                    "Not quite. Scrambling the sequence during responsive reflow breaks chronological continuity "
                    "between Step 1 and Step 2."
                ),
            },
        ],
        "explanation": "Responsive vertical reflow must maintain contiguous semantic pairings and chronological reading order.",
    },
    {
        "num": 5,
        "stem": (
            "Students open a mobile study app across phones ranging from compact 360px screens to wider 430px screens. "
            "Which grid behavior adapts cleanly across these phone widths?"
        ),
        "correct": {
            "verbal": "Use fluid percentage-based column widths with intact margins and gutters so cards scale smoothly",
            "svg": _l6_q5_correct,
            "alt": "Side-by-side 360px and 430px phone frames where fluid 2-up and full-width cards expand smoothly while keeping margins and gutters.",
            "feedback": (
                "Correct. Fluid column widths stretch proportionally across nearby phone sizes while preserving "
                "clean outer margins and internal gutters."
            ),
        },
        "distractors": [
            {
                "verbal": "Lock cards to fixed 430px-phone pixel widths so content clips off the right edge on 360px phones",
                "svg": _l6_q5_fixed_overflow,
                "alt": "360px phone frame clipping red-bordered fixed-width cards off the right bezel beside a 430px phone.",
                "feedback": (
                    "Not quite. Hardcoding pixel widths for larger phones causes clipped cards and horizontal "
                    "overflow on compact 360px mobile devices."
                ),
            },
            {
                "verbal": "Collapse outer margins and internal gutters to zero pixels so cards press together edge-to-edge",
                "svg": _l6_q5_collapsed_zero_gutters,
                "alt": "360px and 430px phone frames where cards touch both outer bezels and each other with zero gutters.",
                "feedback": (
                    "Not quite. Collapsing margins and gutters to zero removes the negative space needed to separate "
                    "neighboring cards and protect text from screen edges."
                ),
            },
        ],
        "explanation": "Fluid mobile grids scale column widths flexibly across phone sizes while maintaining protective margins and gutters.",
    },
    {
        "num": 6,
        "stem": (
            "You are placing a featured 'Cardiac Valve Diagram' above two 2-column comparison cards ('Systole' and 'Diastole') "
            "on a 4-column mobile screen. How should the featured diagram sit on the grid?"
        ),
        "correct": {
            "verbal": "Span the featured diagram cleanly across all four mobile columns from outer left edge to outer right edge",
            "svg": _l6_q6_correct,
            "alt": "4-column mobile screen with Cardiac Valve Diagram spanning Columns 1–4 cleanly above two 2-column Systole and Diastole cards.",
            "feedback": (
                "Correct. Spanning all four columns gives detailed visual diagrams maximum legible width while "
                "aligning its left and right edges with the 2-column cards underneath."
            ),
        },
        "distractors": [
            {
                "verbal": "Confine the featured diagram inside Column 1 alone, leaving Columns 2 through 4 blank beside it",
                "svg": _l6_q6_single_col_postage_stamp,
                "alt": "4-column mobile screen shrinking the Cardiac Valve Diagram into Column 1 while Columns 2–4 sit empty.",
                "feedback": (
                    "Not quite. Restricting a featured anatomy diagram to a single 65px mobile column makes details "
                    "illegible and wastes three-quarters of the row."
                ),
            },
            {
                "verbal": "Bleed the featured diagram flush against the left screen bezel while stopping short of Column 4 on the right",
                "svg": _l6_q6_lopsided_bleed,
                "alt": "4-column mobile screen where the top diagram bleeds into the left bezel at x=19 and ends unevenly mid-column on the right.",
                "feedback": (
                    "Not quite. Asymmetric accidental overhang into one outer margin breaks alignment with the "
                    "two-column comparison cards below."
                ),
            },
        ],
        "explanation": "Featured mobile media should span full grid columns cleanly so outer edges align with the layout below.",
    },
    {
        "num": 7,
        "stem": (
            "A scrollable mobile recipe screen displays a dish banner, Prep/Cook time tiles, and numbered preparation steps. "
            "How should the grid behave as the user scrolls down these three bands?"
        ),
        "correct": {
            "verbal": "Maintain one consistent 4-column grid with shared outer margins and 10px gutters across every vertical band",
            "svg": _l6_q7_correct,
            "alt": "Recipe screen where the 4-col dish banner, 2+2 Prep/Cook tiles, and 4-col Step 1 card all align to x=34..326.",
            "feedback": (
                "Correct. Holding outer margins and column divisions steady down the entire scroll path creates "
                "visual continuity and effortless top-to-bottom scanning."
            ),
        },
        "distractors": [
            {
                "verbal": "Switch outer margins and column counts on every band—wide banner, indented 3-tile row, and lopsided step card",
                "svg": _l6_q7_shifting_margins_grids,
                "alt": "Recipe screen where the banner, three indented tiles, and narrower step card each start and end at different x-coordinates.",
                "feedback": (
                    "Not quite. Shifting outer margins and column structures arbitrarily from band to band creates "
                    "jagged vertical edges and visual instability."
                ),
            },
            {
                "verbal": "Eliminate horizontal and vertical gutters so the dish banner, time tiles, and step card fuse into one block",
                "svg": _l6_q7_cramped_zero_gutter_tiles,
                "alt": "Recipe screen where banner, Prep/Cook boxes, and Step 1 card touch with zero vertical or horizontal gutters.",
                "feedback": (
                    "Not quite. Removing vertical and horizontal gutters fuses distinct recipe stages together "
                    "and crowds text near container borders."
                ),
            },
        ],
        "explanation": "Consistent grid margins and gutters across vertical scroll bands unify diverse card formats into one coherent screen.",
    },
]
