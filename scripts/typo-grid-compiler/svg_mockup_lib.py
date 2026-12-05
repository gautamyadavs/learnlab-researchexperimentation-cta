#!/usr/bin/env python3
"""
Precision parametric SVG UI mockup renderer for Study 4 (typo_grid_v1).
Generates crisp, self-contained 360x270 SVG mobile/interface screens exhibiting
authentic typographic, hierarchical, and grid-system treatments with zero
meta-labels or giveaway annotations inside the artwork.
"""

from __future__ import annotations

import html
from typing import Iterable

SANS_STACK = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
GEOM_STACK = "'Trebuchet MS', 'Gill Sans', Montserrat, Inter, sans-serif"
SERIF_STACK = "Georgia, 'Times New Roman', Cambria, serif"
SLAB_STACK = "'Rockwell', 'Courier New', Georgia, serif"
SCRIPT_STACK = "'Brush Script MT', 'Comic Sans MS', 'Snell Roundhand', cursive"
HAND_STACK = "'Comic Sans MS', ' Bradley Hand', cursive"
MONO_STACK = "'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace"


def esc(text: str) -> str:
    return html.escape(str(text), quote=True)


def svg_phone_shell(inner_svg: str, bg: str = "#F8FAFC", card_bg: str = "#FFFFFF", accent_bar: str = "#0F172A") -> str:
    """Wraps content inside a clean 360x270 viewport with a subtle mobile screen frame."""
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 270" width="360" height="270" role="img">
  <rect x="0" y="0" width="360" height="270" rx="14" fill="{bg}" />
  <rect x="18" y="10" width="324" height="250" rx="14" fill="{card_bg}" stroke="#CBD5E1" stroke-width="1.5" />
  <rect x="148" y="16" width="64" height="4" rx="2" fill="#CBD5E1" />
  <line x1="18" y1="26" x2="342" y2="26" stroke="#E2E8F0" stroke-width="1" />
  <circle cx="32" cy="18" r="2.5" fill="{accent_bar}" opacity="0.45" />
  {inner_svg}
</svg>
"""


def svg_desktop_shell(inner_svg: str, bg: str = "#F8FAFC", card_bg: str = "#FFFFFF") -> str:
    """Wraps content inside a clean 360x270 viewport with a browser/desktop frame."""
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 270" width="360" height="270" role="img">
  <rect x="0" y="0" width="360" height="270" rx="14" fill="{bg}" />
  <rect x="14" y="12" width="332" height="246" rx="10" fill="{card_bg}" stroke="#CBD5E1" stroke-width="1.5" />
  <rect x="14" y="12" width="332" height="18" rx="10" fill="#F1F5F9" />
  <line x1="14" y1="30" x2="346" y2="30" stroke="#E2E8F0" stroke-width="1" />
  <circle cx="26" cy="21" r="2.8" fill="#94A3B8" />
  <circle cx="35" cy="21" r="2.8" fill="#94A3B8" />
  <circle cx="44" cy="21" r="2.8" fill="#94A3B8" />
  {inner_svg}
</svg>
"""


def svg_text_lines(
    lines: Iterable[str],
    x: float,
    y_start: float,
    line_step: float,
    *,
    font_family: str = SANS_STACK,
    font_size: float = 10.5,
    font_weight: str | int = 400,
    font_style: str = "normal",
    fill: str = "#334155",
    anchor: str = "start",
    letter_spacing: float = 0.0,
    text_decoration: str = "none",
    word_spacing: float = 0.0,
) -> str:
    out: list[str] = []
    extra = []
    if letter_spacing != 0.0:
        extra.append(f'letter-spacing="{letter_spacing}px"')
    if word_spacing != 0.0:
        extra.append(f'word-spacing="{word_spacing}px"')
    if text_decoration != "none":
        extra.append(f'text-decoration="{text_decoration}"')
    if font_style != "normal":
        extra.append(f'font-style="{font_style}"')
    extra_attr = (" " + " ".join(extra)) if extra else ""
    for idx, ln in enumerate(lines):
        y = round(y_start + idx * line_step, 2)
        out.append(
            f'<text x="{x}" y="{y}" font-family="{font_family}" font-size="{font_size}" '
            f'font-weight="{font_weight}" fill="{fill}" text-anchor="{anchor}"{extra_attr}>{esc(ln)}</text>'
        )
    return "\n  ".join(out)


def svg_justified_line(
    words: list[str],
    x_left: float,
    x_right: float,
    y: float,
    *,
    font_family: str = SANS_STACK,
    font_size: float = 10.2,
    fill: str = "#334155",
    avg_char_px: float = 5.3,
) -> str:
    """Places each word explicitly across [x_left, x_right] so justified 'rivers' render deterministically."""
    if len(words) <= 1:
        return (
            f'<text x="{x_left}" y="{y}" font-family="{font_family}" '
            f'font-size="{font_size}" fill="{fill}">{esc(words[0] if words else "")}</text>'
        )
    word_widths = [len(w) * avg_char_px for w in words]
    total_word_w = sum(word_widths)
    span = max(20.0, x_right - x_left)
    gap = max(2.5, (span - total_word_w) / (len(words) - 1))
    parts: list[str] = []
    cursor = x_left
    for i, w in enumerate(words):
        if i == len(words) - 1:
            parts.append(
                f'<text x="{round(x_right, 1)}" y="{y}" font-family="{font_family}" '
                f'font-size="{font_size}" fill="{fill}" text-anchor="end">{esc(w)}</text>'
            )
        else:
            parts.append(
                f'<text x="{round(cursor, 1)}" y="{y}" font-family="{font_family}" '
                f'font-size="{font_size}" fill="{fill}">{esc(w)}</text>'
            )
            cursor += word_widths[i] + gap
    return "\n  ".join(parts)


def svg_grid_guides(
    cols: int,
    x_left: float = 34.0,
    x_right: float = 326.0,
    y_top: float = 34.0,
    y_bottom: float = 250.0,
    gutter: float = 10.0,
    *,
    rows: int = 0,
    row_gutter: float = 8.0,
    tint: str = "#DBEAFE",
    opacity: float = 0.42,
) -> tuple[str, list[tuple[float, float]], list[tuple[float, float]]]:
    """Draws faint structural column/module guides and returns (svg_str, col_spans, row_spans)."""
    total_w = x_right - x_left
    col_w = (total_w - gutter * (cols - 1)) / cols
    col_spans: list[tuple[float, float]] = []
    rects: list[str] = []
    for c in range(cols):
        cx = x_left + c * (col_w + gutter)
        col_spans.append((round(cx, 2), round(cx + col_w, 2)))
        if rows <= 0:
            rects.append(
                f'<rect x="{cx:.1f}" y="{y_top:.1f}" width="{col_w:.1f}" '
                f'height="{y_bottom - y_top:.1f}" fill="{tint}" opacity="{opacity}" rx="2" />'
            )

    row_spans: list[tuple[float, float]] = []
    if rows > 0:
        total_h = y_bottom - y_top
        row_h = (total_h - row_gutter * (rows - 1)) / rows
        for r in range(rows):
            ry = y_top + r * (row_h + row_gutter)
            row_spans.append((round(ry, 2), round(ry + row_h, 2)))
            for cx, cx2 in col_spans:
                rects.append(
                    f'<rect x="{cx:.1f}" y="{ry:.1f}" width="{cx2 - cx:.1f}" '
                    f'height="{row_h:.1f}" fill="{tint}" opacity="{opacity}" rx="2" />'
                )
    return "\n  ".join(rects), col_spans, row_spans
