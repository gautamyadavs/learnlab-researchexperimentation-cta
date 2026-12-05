#!/usr/bin/env python3
"""
Renders and XML-validates all 147 (49 items x 3 choices) precision SVG UI mockups
into public/courses/typo-grid-v1/visuals/lo{1..7}/q{1..7}_{a,b,c}.svg
matching each item's exact target answer-key arrangement.
"""

from __future__ import annotations

import xml.etree.ElementTree as ET
from pathlib import Path

from lo1_typographic_systems import LO1_ITEMS, LO1_META
from lo2_width_alignment import LO2_ITEMS, LO2_META
from lo3_leading_spacing import LO3_ITEMS, LO3_META
from lo4_grouping_hierarchy import LO4_ITEMS, LO4_META
from lo5_grid_types_elements import LO5_ITEMS, LO5_META
from lo6_responsive_grids import LO6_ITEMS, LO6_META
from lo7_grid_alignment import LO7_ITEMS, LO7_META

ROOT = Path(__file__).resolve().parents[2]
VISUALS_ROOT = ROOT / "public" / "courses" / "typo-grid-v1" / "visuals"

ALL_LOS = [
    (LO1_META, LO1_ITEMS),
    (LO2_META, LO2_ITEMS),
    (LO3_META, LO3_ITEMS),
    (LO4_META, LO4_ITEMS),
    (LO5_META, LO5_ITEMS),
    (LO6_META, LO6_ITEMS),
    (LO7_META, LO7_ITEMS),
]


def arrange_three_choices(item: dict, target_letter: str) -> list[tuple[str, dict, bool]]:
    letters = ["a", "b", "c"]
    assert target_letter in letters
    assert len(item["distractors"]) == 2
    target_idx = letters.index(target_letter)
    d_iter = iter(item["distractors"])
    arranged: list[tuple[str, dict, bool]] = []
    for idx, letter in enumerate(letters):
        if idx == target_idx:
            arranged.append((letter, item["correct"], True))
        else:
            arranged.append((letter, next(d_iter), False))
    return arranged


def render_all_visuals() -> int:
    total_written = 0
    for meta, items in ALL_LOS:
        lo_num = meta["topic_number"]
        lo_dir = VISUALS_ROOT / f"lo{lo_num}"
        lo_dir.mkdir(parents=True, exist_ok=True)
        assert len(items) == 7 and len(meta["TargetKeys"]) == 7

        for item, target_key in zip(items, meta["TargetKeys"]):
            q_num = item["num"]
            arranged = arrange_three_choices(item, target_key)
            for letter, spec, _ in arranged:
                svg_str = spec["svg"]().strip() + "\n"
                # Validate well-formed XML and root <svg> dimensions
                root = ET.fromstring(svg_str)
                assert root.tag.endswith("svg"), f"Invalid root tag in lo{lo_num}/q{q_num}_{letter}"
                assert root.attrib.get("viewBox") == "0 0 360 270"
                assert len(svg_str) >= 350, f"Unexpectedly small SVG in lo{lo_num}/q{q_num}_{letter}"

                out_file = lo_dir / f"q{q_num}_{letter}.svg"
                out_file.write_text(svg_str, encoding="utf-8")
                total_written += 1

    assert total_written == 147, f"Expected 147 SVGs, wrote {total_written}"
    return total_written


if __name__ == "__main__":
    count = render_all_visuals()
    print(f"Rendered and XML-validated {count} SVG visual mockups under {VISUALS_ROOT}")
