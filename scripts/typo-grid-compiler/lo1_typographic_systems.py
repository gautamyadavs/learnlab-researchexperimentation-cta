#!/usr/bin/env python3
"""
LO 1 (KC_TYPO_SYSTEMS): Evaluate effective typefaces, font pairings, and consistent
typographic systems (sizes, weights, capitalization, bold, italic, underline) for a given context.
Prepares Readability Evaluation Worksheet Criterion 1 (Typographic System) & Criterion 8.
"""

from __future__ import annotations

from svg_mockup_lib import (
    GEOM_STACK,
    HAND_STACK,
    MONO_STACK,
    SANS_STACK,
    SCRIPT_STACK,
    SERIF_STACK,
    SLAB_STACK,
    svg_phone_shell,
    svg_text_lines,
)

LO1_META = {
    "lo_id": "OBJ_TYPO_SYSTEMS",
    "kc_id": "KC_TYPO_SYSTEMS",
    "kc_title": "Evaluate typefaces, font pairings, and consistent typographic systems",
    "slug": "lo1_typographic_systems",
    "topic_number": 1,
    "title": "LO 1: Typefaces, Font Pairings & Typographic Systems",
    "container_label": "Topic 1: Typographic Systems",
    "TargetKeys": ["b", "c", "a", "b", "a", "c", "b"],
}

LO1_LESSON_BLOCKS = [
    {
        "kind": "callout",
        "paragraphs": [
            "Learning Objective 1 (Prepares Worksheet Criterion 1 — Typographic System): Evaluate which typefaces and fonts fit an interface's context and establish a consistent system of sizes, weights, capitalization, italics, and link underlines across screens. Complete all 7 practice assessments below to unlock Page 2."
        ],
    },
    {
        "kind": "paragraph",
        "text": (
            "A typeface is the overarching visual family (such as Roboto or Merriweather), whereas a font is one specific "
            "member of that family defined by weight, width, and style (such as Roboto Bold 18px or Merriweather Italic 14px). "
            "Effective mobile interfaces limit themselves to one or two well-contrasted typefaces and rely on systematic font "
            "variations within those families to signal content roles."
        ),
    },
    {
        "kind": "concept_cards",
        "title": "Core Rules for Typographic Systems on Mobile Screens",
        "cards": [
            {
                "badge": "Display vs. Text",
                "title": "Match Typeface Structure to Reading Role & Tone",
                "body": (
                    "Display typefaces carry expressive proportions suited to short headlines at large sizes, whereas text typefaces "
                    "feature open counters, generous x-height, and restrained contrast built for sustained paragraph reading. "
                    "Typeface tone must also match domain credibility (e.g., structured serif or geometric sans for academic/clinical tools rather than casual script)."
                ),
            },
            {
                "badge": "Pairing Rule",
                "title": "Pair at Most Two Contrasting Families",
                "body": (
                    "Combine at most two typefaces with unmistakable structural contrast—typically a serif header with a humanist sans-serif "
                    "body—so the pairing looks intentional rather than accidental. Avoid pairing two near-identical sans-serifs or mixing three or more families."
                ),
            },
            {
                "badge": "System Consistency",
                "title": "Assign One Stable Style per Content Role",
                "body": (
                    "Every content role (screen title, section header, body copy, caption, inline key term, warning callout) needs one "
                    "predictable size/weight/style across screens. Reserve underlining strictly for interactive hyperlinks so emphasized prose is not mistaken for a tap target."
                ),
            },
        ],
    },
]


# --- SVG Renderers for LO 1 (7 items x 3 designs = 21 SVGs) ---

def _q1_correct() -> str:
    # Two side-by-side mini cards (News + Docs) sharing identical serif title + sans subhead + body + blue info callout
    inner = f"""
  <rect x="28" y="36" width="146" height="212" rx="6" fill="#F8FAFC" stroke="#E2E8F0" />
  <text x="36" y="50" font-family="{SANS_STACK}" font-size="8" font-weight="700" fill="#2563EB" letter-spacing="0.8px">CAMPUS NEWS</text>
  <text x="36" y="67" font-family="{SERIF_STACK}" font-size="13.5" font-weight="700" fill="#0F172A">Solar Grid Upgrade</text>
  <text x="36" y="86" font-family="{SANS_STACK}" font-size="10.5" font-weight="700" fill="#1E293B">Phase 1 Schedule</text>
  {svg_text_lines(["West Hall panels go online", "Tuesday morning with zero", "classroom power outage."], 36, 102, 13.5, font_size=9.3)}
  <rect x="36" y="152" width="130" height="44" rx="4" fill="#EFF6FF" stroke="#93C5FD" />
  <text x="43" y="167" font-family="{SANS_STACK}" font-size="8.8" font-weight="700" fill="#1D4ED8">Notice</text>
  <text x="43" y="181" font-family="{SANS_STACK}" font-size="8.5" fill="#1E3A8A">Elevators stay active.</text>

  <rect x="186" y="36" width="146" height="212" rx="6" fill="#F8FAFC" stroke="#E2E8F0" />
  <text x="194" y="50" font-family="{SANS_STACK}" font-size="8" font-weight="700" fill="#2563EB" letter-spacing="0.8px">IT GUIDE</text>
  <text x="194" y="67" font-family="{SERIF_STACK}" font-size="13.5" font-weight="700" fill="#0F172A">VPN Key Setup</text>
  <text x="194" y="86" font-family="{SANS_STACK}" font-size="10.5" font-weight="700" fill="#1E293B">Step 1 Verification</text>
  {svg_text_lines(["Install the campus profile", "before signing in from off-", "campus Wi-Fi networks."], 194, 102, 13.5, font_size=9.3)}
  <rect x="194" y="152" width="130" height="44" rx="4" fill="#EFF6FF" stroke="#93C5FD" />
  <text x="201" y="167" font-family="{SANS_STACK}" font-size="8.8" font-weight="700" fill="#1D4ED8">Notice</text>
  <text x="201" y="181" font-family="{SANS_STACK}" font-size="8.5" fill="#1E3A8A">Tokens rotate monthly.</text>
"""
    return svg_phone_shell(inner)


def _q1_inconsistent_system() -> str:
    # Second screen switches to italic script/slab headers and dashed purple callout
    inner = f"""
  <rect x="28" y="36" width="146" height="212" rx="6" fill="#F8FAFC" stroke="#E2E8F0" />
  <text x="36" y="50" font-family="{SANS_STACK}" font-size="8" font-weight="700" fill="#2563EB" letter-spacing="0.8px">CAMPUS NEWS</text>
  <text x="36" y="67" font-family="{SERIF_STACK}" font-size="13.5" font-weight="700" fill="#0F172A">Solar Grid Upgrade</text>
  <text x="36" y="86" font-family="{SANS_STACK}" font-size="10.5" font-weight="700" fill="#1E293B">Phase 1 Schedule</text>
  {svg_text_lines(["West Hall panels go online", "Tuesday morning with zero", "classroom power outage."], 36, 102, 13.5, font_size=9.3)}
  <rect x="36" y="152" width="130" height="44" rx="4" fill="#EFF6FF" stroke="#93C5FD" />
  <text x="43" y="167" font-family="{SANS_STACK}" font-size="8.8" font-weight="700" fill="#1D4ED8">Notice</text>
  <text x="43" y="181" font-family="{SANS_STACK}" font-size="8.5" fill="#1E3A8A">Elevators stay active.</text>

  <rect x="186" y="36" width="146" height="212" rx="6" fill="#F8FAFC" stroke="#E2E8F0" />
  <text x="194" y="50" font-family="{MONO_STACK}" font-size="9" font-style="italic" fill="#7E22CE">it_guide</text>
  <text x="194" y="68" font-family="{SLAB_STACK}" font-size="12.5" font-style="italic" text-decoration="underline" fill="#581C87">VPN Key Setup</text>
  <text x="194" y="86" font-family="{SERIF_STACK}" font-size="11" font-style="italic" fill="#6B21A8">Step 1 Verification</text>
  {svg_text_lines(["Install the campus profile", "before signing in from off-", "campus Wi-Fi networks."], 194, 102, 13.5, font_family=SERIF_STACK, font_size=9.3)}
  <rect x="194" y="152" width="130" height="44" rx="4" fill="#FAF5FF" stroke="#A855F7" stroke-dasharray="3 2" />
  <text x="201" y="167" font-family="{SERIF_STACK}" font-size="9.5" font-style="italic" fill="#7E22CE">Notice</text>
  <text x="201" y="181" font-family="{MONO_STACK}" font-size="8" fill="#6B21A8">Tokens rotate monthly.</text>
"""
    return svg_phone_shell(inner)


def _q1_flat_hierarchy() -> str:
    # Consistent across both screens, but zero differentiation between title, heading, body, and notice
    inner = f"""
  <rect x="28" y="36" width="146" height="212" rx="6" fill="#F8FAFC" stroke="#E2E8F0" />
  {svg_text_lines(["Campus News", "Solar Grid Upgrade", "Phase 1 Schedule", "West Hall panels go online", "Tuesday morning with zero", "classroom power outage.", "Notice: Elevators stay active."], 36, 54, 16, font_size=9.5, fill="#334155")}

  <rect x="186" y="36" width="146" height="212" rx="6" fill="#F8FAFC" stroke="#E2E8F0" />
  {svg_text_lines(["IT Guide", "VPN Key Setup", "Step 1 Verification", "Install the campus profile", "before signing in from off-", "campus Wi-Fi networks.", "Notice: Tokens rotate monthly."], 194, 54, 16, font_size=9.5, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _q2_correct() -> str:
    # Merriweather-style Serif Header + Humanist Sans Body
    inner = f"""
  <text x="34" y="54" font-family="{SERIF_STACK}" font-size="19" font-weight="700" fill="#0F172A">Renaissance Frescoes</text>
  <text x="34" y="74" font-family="{SERIF_STACK}" font-size="12.5" font-weight="700" fill="#334155">Pigment Chemistry &amp; Plaster</text>
  {svg_text_lines([
      "Buon fresco binds ground mineral pigments",
      "directly into damp lime plaster. As calcium",
      "hydroxide reacts with carbon dioxide in the",
      "air, the painted surface hardens into stone.",
  ], 34, 98, 17, font_family=SANS_STACK, font_size=10.8, fill="#334155")}
  <rect x="34" y="176" width="292" height="58" rx="6" fill="#F1F5F9" />
  <text x="46" y="196" font-family="{SANS_STACK}" font-size="9.8" font-weight="600" fill="#0F172A">Curator Note</text>
  <text x="46" y="214" font-family="{SANS_STACK}" font-size="9.5" font-style="italic" fill="#475569">Daylight sections called giornate mark daily seams.</text>
"""
    return svg_phone_shell(inner)


def _q2_near_identical_sans() -> str:
    # Two very similar sans-serifs with negligible structural contrast
    inner = f"""
  <text x="34" y="54" font-family="{SANS_STACK}" font-size="14" font-weight="500" fill="#1E293B">Renaissance Frescoes</text>
  <text x="34" y="74" font-family="{GEOM_STACK}" font-size="12" font-weight="400" fill="#1E293B">Pigment Chemistry &amp; Plaster</text>
  {svg_text_lines([
      "Buon fresco binds ground mineral pigments",
      "directly into damp lime plaster. As calcium",
      "hydroxide reacts with carbon dioxide in the",
      "air, the painted surface hardens into stone.",
  ], 34, 98, 17, font_family=SANS_STACK, font_size=11.0, fill="#1E293B")}
  <rect x="34" y="176" width="292" height="58" rx="6" fill="#F1F5F9" />
  <text x="46" y="196" font-family="{GEOM_STACK}" font-size="10.5" fill="#1E293B">Curator Note</text>
  <text x="46" y="214" font-family="{SANS_STACK}" font-size="10.5" fill="#1E293B">Daylight sections called giornate mark daily seams.</text>
"""
    return svg_phone_shell(inner)


def _q2_two_display_scripts() -> str:
    # Decorative script + novelty cursive for body text
    inner = f"""
  <text x="34" y="56" font-family="{SCRIPT_STACK}" font-size="21" font-weight="700" fill="#0F172A">Renaissance Frescoes</text>
  <text x="34" y="78" font-family="{SLAB_STACK}" font-size="13" font-weight="700" letter-spacing="1.5px" fill="#334155">PIGMENT &amp; PLASTER</text>
  {svg_text_lines([
      "Buon fresco binds ground mineral pigments",
      "directly into damp lime plaster. As calcium",
      "hydroxide reacts with carbon dioxide in the",
      "air, the painted surface hardens into stone.",
  ], 34, 102, 17, font_family=HAND_STACK, font_size=11.0, fill="#334155")}
  <rect x="34" y="176" width="292" height="58" rx="6" fill="#F1F5F9" />
  <text x="46" y="196" font-family="{SCRIPT_STACK}" font-size="12" fill="#0F172A">Curator Note</text>
  <text x="46" y="214" font-family="{HAND_STACK}" font-size="10" fill="#475569">Daylight sections called giornate mark daily seams.</text>
"""
    return svg_phone_shell(inner)


def _q3_correct() -> str:
    # 2 typefaces (Serif title + Sans family with Bold subhead, Regular body, Italic caption)
    inner = f"""
  <text x="34" y="52" font-family="{SERIF_STACK}" font-size="18" font-weight="700" fill="#0F172A">2.1 First Law of Thermodynamics</text>
  <text x="34" y="76" font-family="{SANS_STACK}" font-size="12" font-weight="700" fill="#1E293B">Internal Energy &amp; Heat Transfer</text>
  {svg_text_lines([
      "Energy within an isolated system remains constant;",
      "heat added to a gas performs work or raises internal",
      "thermal energy across piston compression cycles.",
  ], 34, 96, 15.5, font_family=SANS_STACK, font_size=10.2, fill="#334155")}
  <rect x="34" y="146" width="292" height="58" rx="6" fill="#E2E8F0" />
  <circle cx="115" cy="175" r="18" fill="#94A3B8" />
  <rect x="165" y="160" width="90" height="30" rx="4" fill="#64748B" />
  <text x="34" y="222" font-family="{SANS_STACK}" font-size="9.5" font-style="italic" fill="#475569">Figure 2.4: Adiabatic cylinder compression under constant load.</text>
"""
    return svg_phone_shell(inner)


def _q3_four_typefaces() -> str:
    # 4 clashing typefaces (Serif title, Slab subhead, Mono body, Script caption)
    inner = f"""
  <text x="34" y="52" font-family="{SERIF_STACK}" font-size="17.5" font-weight="700" fill="#0F172A">2.1 First Law of Thermodynamics</text>
  <text x="34" y="76" font-family="{SLAB_STACK}" font-size="12" font-weight="700" fill="#1E293B">Internal Energy &amp; Heat Transfer</text>
  {svg_text_lines([
      "Energy within an isolated system stays",
      "constant; heat added to a gas performs",
      "work or raises thermal energy levels.",
  ], 34, 96, 15.5, font_family=MONO_STACK, font_size=9.4, fill="#334155")}
  <rect x="34" y="146" width="292" height="58" rx="6" fill="#E2E8F0" />
  <circle cx="115" cy="175" r="18" fill="#94A3B8" />
  <rect x="165" y="160" width="90" height="30" rx="4" fill="#64748B" />
  <text x="34" y="222" font-family="{HAND_STACK}" font-size="10.2" fill="#475569">Figure 2.4: Adiabatic cylinder compression under load.</text>
"""
    return svg_phone_shell(inner)


def _q3_no_font_weights() -> str:
    # Only 2 typefaces, zero font weight/italic differentiation so subhead, body, caption blur together
    inner = f"""
  <text x="34" y="52" font-family="{SERIF_STACK}" font-size="17" font-weight="400" fill="#0F172A">2.1 First Law of Thermodynamics</text>
  <text x="34" y="76" font-family="{SANS_STACK}" font-size="10.2" font-weight="400" fill="#334155">Internal Energy &amp; Heat Transfer</text>
  {svg_text_lines([
      "Energy within an isolated system remains constant;",
      "heat added to a gas performs work or raises internal",
      "thermal energy across piston compression cycles.",
  ], 34, 96, 15.5, font_family=SANS_STACK, font_size=10.2, fill="#334155")}
  <rect x="34" y="146" width="292" height="58" rx="6" fill="#E2E8F0" />
  <circle cx="115" cy="175" r="18" fill="#94A3B8" />
  <rect x="165" y="160" width="90" height="30" rx="4" fill="#64748B" />
  <text x="34" y="222" font-family="{SANS_STACK}" font-size="10.2" font-weight="400" fill="#334155">Figure 2.4: Adiabatic cylinder compression under constant load.</text>
"""
    return svg_phone_shell(inner)


def _q4_correct() -> str:
    # Credible classical serif/sans academic tutoring app banner
    inner = f"""
  <rect x="30" y="38" width="300" height="78" rx="8" fill="#0F172A" />
  <text x="46" y="68" font-family="{SERIF_STACK}" font-size="19" font-weight="700" letter-spacing="0.5px" fill="#FFFFFF">QUANTITATIVE TUTORING</text>
  <text x="46" y="92" font-family="{SANS_STACK}" font-size="10.5" fill="#CBD5E1">1-on-1 Calculus, Linear Algebra &amp; Proof Coaching</text>
  {svg_text_lines([
      "Book verified graduate mentors for structured",
      "exam preparation and diagnostic problem sets.",
  ], 34, 142, 16, font_family=SANS_STACK, font_size=10.5, fill="#334155")}
  <rect x="34" y="188" width="142" height="34" rx="6" fill="#2563EB" />
  <text x="105" y="209" font-family="{SANS_STACK}" font-size="10.5" font-weight="600" fill="#FFFFFF" text-anchor="middle">Schedule Session</text>
"""
    return svg_phone_shell(inner)


def _q4_casual_script() -> str:
    inner = f"""
  <rect x="30" y="38" width="300" height="78" rx="8" fill="#0F172A" />
  <text x="46" y="70" font-family="{SCRIPT_STACK}" font-size="23" fill="#FFFFFF">Quantitative Tutoring</text>
  <text x="46" y="92" font-family="{SANS_STACK}" font-size="10.5" fill="#CBD5E1">1-on-1 Calculus, Linear Algebra &amp; Proof Coaching</text>
  {svg_text_lines([
      "Book verified graduate mentors for structured",
      "exam preparation and diagnostic problem sets.",
  ], 34, 142, 16, font_family=SANS_STACK, font_size=10.5, fill="#334155")}
  <rect x="34" y="188" width="142" height="34" rx="6" fill="#2563EB" />
  <text x="105" y="209" font-family="{SANS_STACK}" font-size="10.5" font-weight="600" fill="#FFFFFF" text-anchor="middle">Schedule Session</text>
"""
    return svg_phone_shell(inner)


def _q4_handwriting_notes() -> str:
    inner = f"""
  <rect x="30" y="38" width="300" height="78" rx="8" fill="#0F172A" />
  <text x="46" y="68" font-family="{HAND_STACK}" font-size="18.5" fill="#FFFFFF">quantitative tutoring!!</text>
  <text x="46" y="92" font-family="{HAND_STACK}" font-size="10.5" fill="#CBD5E1">1-on-1 Calculus, Linear Algebra &amp; Proof Coaching</text>
  {svg_text_lines([
      "Book verified graduate mentors for structured",
      "exam preparation and diagnostic problem sets.",
  ], 34, 142, 16, font_family=SANS_STACK, font_size=10.5, fill="#334155")}
  <rect x="34" y="188" width="142" height="34" rx="6" fill="#2563EB" />
  <text x="105" y="209" font-family="{SANS_STACK}" font-size="10.5" font-weight="600" fill="#FFFFFF" text-anchor="middle">Schedule Session</text>
"""
    return svg_phone_shell(inner)


def _q5_correct() -> str:
    # Nested H1 > H2 > H3 + distinct amber security callout
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="18.5" font-weight="800" fill="#0F172A">Account Security</text>
  <text x="34" y="78" font-family="{SANS_STACK}" font-size="13.5" font-weight="700" fill="#1E293B">Two-Factor Sign-In</text>
  <text x="34" y="99" font-family="{SANS_STACK}" font-size="11" font-weight="600" fill="#334155">Hardware Passkeys</text>
  {svg_text_lines([
      "Register at least two passkeys so losing one phone",
      "does not lock you out of institutional services.",
  ], 34, 117, 15, font_size=9.8, fill="#475569")}
  <rect x="34" y="156" width="292" height="54" rx="6" fill="#FFFBEB" stroke="#F59E0B" />
  <text x="46" y="175" font-family="{SANS_STACK}" font-size="9.8" font-weight="700" fill="#92400E">Annual Key Check</text>
  <text x="46" y="193" font-family="{SANS_STACK}" font-size="9.3" fill="#78350F">Unverified recovery codes expire on December 31.</text>
"""
    return svg_phone_shell(inner)


def _q5_inverted_levels() -> str:
    # Subsection heading larger than parent section heading
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="18.5" font-weight="800" fill="#0F172A">Account Security</text>
  <text x="34" y="75" font-family="{SANS_STACK}" font-size="10.5" font-weight="500" fill="#475569">Two-Factor Sign-In</text>
  <text x="34" y="100" font-family="{SANS_STACK}" font-size="15.5" font-weight="800" fill="#0F172A">Hardware Passkeys</text>
  {svg_text_lines([
      "Register at least two passkeys so losing one phone",
      "does not lock you out of institutional services.",
  ], 34, 118, 15, font_size=9.8, fill="#475569")}
  <rect x="34" y="156" width="292" height="54" rx="6" fill="#FFFBEB" stroke="#F59E0B" />
  <text x="46" y="175" font-family="{SANS_STACK}" font-size="9.8" font-weight="700" fill="#92400E">Annual Key Check</text>
  <text x="46" y="193" font-family="{SANS_STACK}" font-size="9.3" fill="#78350F">Unverified recovery codes expire on December 31.</text>
"""
    return svg_phone_shell(inner)


def _q5_blended_notice() -> str:
    # Good heading steps, but reminder blends into ordinary prose without callout separation
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="18.5" font-weight="800" fill="#0F172A">Account Security</text>
  <text x="34" y="78" font-family="{SANS_STACK}" font-size="13.5" font-weight="700" fill="#1E293B">Two-Factor Sign-In</text>
  <text x="34" y="99" font-family="{SANS_STACK}" font-size="11" font-weight="600" fill="#334155">Hardware Passkeys</text>
  {svg_text_lines([
      "Register at least two passkeys so losing one phone",
      "does not lock you out of institutional services.",
  ], 34, 117, 15, font_size=9.8, fill="#475569")}
  <text x="34" y="162" font-family="{SANS_STACK}" font-size="11" font-weight="600" fill="#334155">Annual Key Check</text>
  <text x="34" y="179" font-family="{SANS_STACK}" font-size="9.8" fill="#475569">Unverified recovery codes expire on December 31.</text>
"""
    return svg_phone_shell(inner)


def _q6_correct() -> str:
    # Semibold inline terms, underlined blue actual link, distinct crimson high-risk callout
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="16" font-weight="700" fill="#0F172A">API Token Permissions</text>
  <text x="34" y="76" font-family="{SANS_STACK}" font-size="10.2" fill="#334155">Grant <tspan font-weight="700" fill="#0F172A">read-only scopes</tspan> to analytics scripts</text>
  <text x="34" y="92" font-family="{SANS_STACK}" font-size="10.2" fill="#334155">and store <tspan font-weight="700" fill="#0F172A">signing secrets</tspan> in vault variables.</text>
  <text x="34" y="114" font-family="{SANS_STACK}" font-size="10" fill="#2563EB" text-decoration="underline">View token rotation policy</text>
  <rect x="34" y="136" width="292" height="66" rx="6" fill="#FEF2F2" stroke="#EF4444" />
  <text x="46" y="156" font-family="{SANS_STACK}" font-size="10" font-weight="700" fill="#991B1B">Warning: Irreversible Revocation</text>
  <text x="46" y="173" font-family="{SANS_STACK}" font-size="9.3" fill="#7F1D1D">Deleting a production key disconnects active</text>
  <text x="46" y="187" font-family="{SANS_STACK}" font-size="9.3" fill="#7F1D1D">integrations immediately.</text>
"""
    return svg_phone_shell(inner)


def _q6_underlined_nonlinks() -> str:
    # Non-link headings and inline key terms underlined in blue, mimicking links
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="16" font-weight="700" text-decoration="underline" fill="#0F172A">API Token Permissions</text>
  <text x="34" y="76" font-family="{SANS_STACK}" font-size="10.2" fill="#334155">Grant <tspan fill="#2563EB" text-decoration="underline">read-only scopes</tspan> to analytics scripts</text>
  <text x="34" y="92" font-family="{SANS_STACK}" font-size="10.2" fill="#334155">and store <tspan fill="#2563EB" text-decoration="underline">signing secrets</tspan> in vault variables.</text>
  <text x="34" y="114" font-family="{SANS_STACK}" font-size="10" fill="#334155">View token rotation policy</text>
  <rect x="34" y="136" width="292" height="66" rx="6" fill="#FEF2F2" stroke="#EF4444" />
  <text x="46" y="156" font-family="{SANS_STACK}" font-size="10" font-weight="700" text-decoration="underline" fill="#991B1B">Warning: Irreversible Revocation</text>
  <text x="46" y="173" font-family="{SANS_STACK}" font-size="9.3" fill="#7F1D1D">Deleting a production key disconnects active</text>
  <text x="46" y="187" font-family="{SANS_STACK}" font-size="9.3" fill="#7F1D1D">integrations immediately.</text>
"""
    return svg_phone_shell(inner)


def _q6_competing_red_caps_inline() -> str:
    # Routine inline terms styled in crimson uppercase bold matching warning callout
    inner = f"""
  <text x="34" y="52" font-family="{SANS_STACK}" font-size="16" font-weight="700" fill="#0F172A">API Token Permissions</text>
  <text x="34" y="76" font-family="{SANS_STACK}" font-size="10.2" fill="#334155">Grant <tspan font-weight="800" fill="#DC2626">READ-ONLY SCOPES</tspan> to scripts</text>
  <text x="34" y="92" font-family="{SANS_STACK}" font-size="10.2" fill="#334155">and store <tspan font-weight="800" fill="#DC2626">SIGNING SECRETS</tspan> in variables.</text>
  <text x="34" y="114" font-family="{SANS_STACK}" font-size="10" fill="#2563EB" text-decoration="underline">View token rotation policy</text>
  <rect x="34" y="136" width="292" height="66" rx="6" fill="#FEF2F2" stroke="#EF4444" />
  <text x="46" y="156" font-family="{SANS_STACK}" font-size="10" font-weight="800" fill="#DC2626">WARNING: IRREVERSIBLE REVOCATION</text>
  <text x="46" y="173" font-family="{SANS_STACK}" font-size="9.3" fill="#7F1D1D">Deleting a production key disconnects active</text>
  <text x="46" y="187" font-family="{SANS_STACK}" font-size="9.3" fill="#7F1D1D">integrations immediately.</text>
"""
    return svg_phone_shell(inner)


def _q7_correct() -> str:
    # Editorial article where pull quote stands out from body yet stays subordinate to Headline & Section Heading
    inner = f"""
  <text x="34" y="52" font-family="{SERIF_STACK}" font-size="18.5" font-weight="700" fill="#0F172A">Designing Calm Transit Maps</text>
  <text x="34" y="75" font-family="{SANS_STACK}" font-size="12.5" font-weight="700" fill="#1E293B">Reducing Rider Wayfinding Load</text>
  {svg_text_lines([
      "Commuters glance at station signage for less than",
      "three seconds while walking toward platform stairs.",
  ], 34, 94, 14.5, font_size=9.8, fill="#334155")}
  <line x1="38" y1="122" x2="38" y2="162" stroke="#2563EB" stroke-width="3" />
  <text x="50" y="138" font-family="{SERIF_STACK}" font-size="11.5" font-style="italic" fill="#1E293B">“Clarity at a glance matters more than</text>
  <text x="50" y="155" font-family="{SERIF_STACK}" font-size="11.5" font-style="italic" fill="#1E293B">geographic exactness underground.”</text>
  {svg_text_lines([
      "Simplified forty-five degree trunk lines help riders",
      "count transfer stops without visual clutter.",
  ], 34, 184, 14.5, font_size=9.8, fill="#334155")}
"""
    return svg_phone_shell(inner)


def _q7_overpowering_quote() -> str:
    # Pull quote larger and heavier than article headline & section heading
    inner = f"""
  <text x="34" y="48" font-family="{SERIF_STACK}" font-size="13" font-weight="700" fill="#334155">Designing Calm Transit Maps</text>
  <text x="34" y="66" font-family="{SANS_STACK}" font-size="10.5" font-weight="600" fill="#475569">Reducing Rider Wayfinding Load</text>
  {svg_text_lines([
      "Commuters glance at station signage for less than",
      "three seconds while walking toward platform stairs.",
  ], 34, 83, 13.5, font_size=9.2, fill="#475569")}
  <rect x="30" y="106" width="300" height="72" rx="6" fill="#0F172A" />
  <text x="42" y="135" font-family="{SANS_STACK}" font-size="17" font-weight="900" fill="#FFFFFF">“CLARITY AT A GLANCE</text>
  <text x="42" y="158" font-family="{SANS_STACK}" font-size="17" font-weight="900" fill="#FFFFFF">MATTERS MOST!”</text>
  {svg_text_lines([
      "Simplified forty-five degree trunk lines help riders",
      "count transfer stops without visual clutter.",
  ], 34, 198, 13.5, font_size=9.2, fill="#475569")}
"""
    return svg_phone_shell(inner)


def _q7_unstyled_quote() -> str:
    # Pull quote identical to body prose so it cannot be scanned
    inner = f"""
  <text x="34" y="52" font-family="{SERIF_STACK}" font-size="18.5" font-weight="700" fill="#0F172A">Designing Calm Transit Maps</text>
  <text x="34" y="75" font-family="{SANS_STACK}" font-size="12.5" font-weight="700" fill="#1E293B">Reducing Rider Wayfinding Load</text>
  {svg_text_lines([
      "Commuters glance at station signage for less than",
      "three seconds while walking toward platform stairs.",
      "Clarity at a glance matters more than geographic",
      "exactness underground.",
      "Simplified forty-five degree trunk lines help riders",
      "count transfer stops without visual clutter.",
  ], 34, 96, 15, font_size=9.8, fill="#334155")}
"""
    return svg_phone_shell(inner)


LO1_ITEMS = [
    {
        "num": 1,
        "stem": (
            "A university mobile app shares one typographic system across Campus News stories and IT Setup Guides. "
            "Readers need to recognize equivalent content roles across both screen types while distinguishing screen titles, "
            "section headings, body copy, and notice boxes. Which design choice best satisfies these goals?"
        ),
        "correct": {
            "verbal": "Apply one consistent serif title, bold sans section heading, regular sans body, and blue notice box across both screen types",
            "svg": _q1_correct,
            "alt": "Two mobile cards for Campus News and IT Guide sharing identical serif titles, bold sans section headings, regular sans body text, and solid blue notice boxes.",
            "feedback": (
                "Correct. Keeping identical size, weight, and callout treatments for matching roles across screen types "
                "builds a predictable typographic system while preserving clear hierarchy on each screen."
            ),
        },
        "distractors": [
            {
                "verbal": "Give Campus News a serif-and-sans system, then switch IT Guides to underlined slab-italic headers and dashed purple notices",
                "svg": _q1_inconsistent_system,
                "alt": "Campus News uses serif and sans styles, while IT Guide switches to italic underlined slab headers, serif body text, and a dashed purple notice box.",
                "feedback": (
                    "Not quite. Switching header fonts, italics, underlines, and callout borders between screen types breaks "
                    "system consistency and forces readers to relearn content roles on each page."
                ),
            },
            {
                "verbal": "Set titles, section headings, body paragraphs, and notice text in one uniform regular sans-serif size across both screen types",
                "svg": _q1_flat_hierarchy,
                "alt": "Both Campus News and IT Guide cards render titles, headings, body text, and notices in the exact same small regular sans-serif font.",
                "feedback": (
                    "Not quite. Although uniform styling looks consistent across screens, removing size and weight contrast "
                    "eliminates the visual hierarchy needed to distinguish titles, headings, body text, and notices."
                ),
            },
        ],
        "explanation": "An effective typographic system pairs strong role differentiation within each screen with consistent styling for equivalent roles across screens.",
    },
    {
        "num": 2,
        "stem": (
            "You are designing a mobile art-history lesson featuring a chapter title, a section heading, multi-line explanatory "
            "body paragraphs, and a curator note. Which typeface pairing best supports clear role contrast and comfortable reading?"
        ),
        "correct": {
            "verbal": "Pair a sturdy serif typeface for titles and headings with a clean humanist sans-serif typeface for body copy and notes",
            "svg": _q2_correct,
            "alt": "Mobile art-history screen pairing a bold serif title and subheading with clean sans-serif body paragraphs and an italic sans-serif curator note.",
            "feedback": (
                "Correct. Pairing a serif heading family with a clean sans-serif body family creates unmistakable structural "
                "contrast between headings and prose while keeping multi-line paragraphs easy to read."
            ),
        },
        "distractors": [
            {
                "verbal": "Pair two similarly proportioned sans-serif text typefaces at close weights for headings and body paragraphs",
                "svg": _q2_near_identical_sans,
                "alt": "Mobile art-history screen using two nearly indistinguishable sans-serif fonts at similar sizes and weights for headers and body text.",
                "feedback": (
                    "Not quite. Pairing two sans-serif typefaces with similar proportions produces weak contrast, making "
                    "the shift look like an accidental inconsistency rather than a deliberate hierarchy."
                ),
            },
            {
                "verbal": "Pair an ornate brush-script display typeface for titles with an informal handwriting typeface for body paragraphs",
                "svg": _q2_two_display_scripts,
                "alt": "Mobile art-history screen pairing a cursive brush script header with comic handwriting body paragraphs.",
                "feedback": (
                    "Not quite. Expressive script and handwriting typefaces impair sustained paragraph legibility and compete "
                    "for attention instead of supporting calm explanatory reading."
                ),
            },
        ],
        "explanation": "Strong pairings combine at most two structurally contrasting families—such as a serif header and a legible sans-serif text face.",
    },
    {
        "num": 3,
        "stem": (
            "A mobile thermodynamics module contains chapter titles, subsection headings, body explanations, and diagram captions. "
            "How should you structure typefaces and fonts across these four content roles?"
        ),
        "correct": {
            "verbal": "Use two contrasting typefaces—a serif for chapter titles and one sans-serif family varied by bold, regular, and italic fonts",
            "svg": _q3_correct,
            "alt": "Thermodynamics screen using a bold serif chapter title, bold sans subsection heading, regular sans body text, and italic sans figure caption.",
            "feedback": (
                "Correct. Limiting the screen to two contrasting typefaces and using bold, regular, and italic fonts within "
                "the sans-serif family cleanly separates four roles without visual clutter."
            ),
        },
        "distractors": [
            {
                "verbal": "Assign four separate typefaces—serif title, slab-serif subheading, monospace body text, and handwritten figure caption",
                "svg": _q3_four_typefaces,
                "alt": "Thermodynamics screen mixing four unrelated typefaces: serif title, slab subhead, monospace body copy, and handwritten caption.",
                "feedback": (
                    "Not quite. Combining four distinct typefaces on one screen fragments visual cohesion and reduces body "
                    "readability; weight and italic variations within two families are cleaner."
                ),
            },
            {
                "verbal": "Use two contrasting typefaces—a regular serif title and one unvaried regular-weight sans-serif font for subheadings, body, and captions",
                "svg": _q3_no_font_weights,
                "alt": "Thermodynamics screen with a serif title but identical regular-weight 10px sans-serif text for the subheading, body paragraph, and caption.",
                "feedback": (
                    "Not quite. Without weight, size, or italic font variations inside the body typeface family, subsection "
                    "headings and image captions blend into ordinary body prose."
                ),
            },
        ],
        "explanation": "Stay within a two-typeface budget and create finer hierarchy levels using weight, size, and italic fonts inside those families.",
    },
    {
        "num": 4,
        "stem": (
            "A university mathematics center is launching a mobile app where students book 1-on-1 calculus and proof-writing tutoring. "
            "Which hero heading typography best establishes domain credibility and readability?"
        ),
        "correct": {
            "verbal": "Set the primary banner heading in a poised, classical high-contrast serif paired with a clean sans-serif subtitle",
            "svg": _q4_correct,
            "alt": "Dark navy tutoring banner with crisp classical serif uppercase title QUANTITATIVE TUTORING and clean sans-serif subtitle.",
            "feedback": (
                "Correct. Structured classical serif letterforms paired with a crisp sans-serif subtitle project academic "
                "credibility and remain effortlessly legible at mobile banner sizes."
            ),
        },
        "distractors": [
            {
                "verbal": "Set the primary banner heading in a flowing, relaxed brush-script display typeface paired with a sans-serif subtitle",
                "svg": _q4_casual_script,
                "alt": "Dark navy tutoring banner with a looping casual brush-script title Quantitative Tutoring.",
                "feedback": (
                    "Not quite. Although brush-script display faces suit casual lifestyle or cafe branding, their playful "
                    "tone undercuts academic rigor in a university mathematics tutoring tool."
                ),
            },
            {
                "verbal": "Set both the banner heading and subtitle in an informal, bouncy notebook-handwriting typeface",
                "svg": _q4_handwriting_notes,
                "alt": "Dark navy tutoring banner set in casual lowercase comic handwriting font with exclamation marks.",
                "feedback": (
                    "Not quite. Informal handwriting fonts mimic hasty personal scribbles, weakening institutional trust "
                    "and reducing letterform clarity across mobile screens."
                ),
            },
        ],
        "explanation": "Effective typeface selection aligns letterform tone and legibility with the audience's expectations for the domain.",
    },
    {
        "num": 5,
        "stem": (
            "A mobile Account Security screen includes three nested heading levels—screen title, section heading, and subsection heading—"
            "plus body copy and an annual key-expiration reminder. Which typographic system communicates this structure clearly?"
        ),
        "correct": {
            "verbal": "Step down progressively in size and weight across the three heading levels while placing the expiration reminder in a distinct amber callout",
            "svg": _q5_correct,
            "alt": "Account Security screen stepping cleanly from 18.5px extra-bold title to 13.5px bold section heading to 11px semibold subsection heading, plus an amber callout box.",
            "feedback": (
                "Correct. A monotonic step-down in size and weight communicates parent-child containment across headings, "
                "while the bordered amber callout separates the reminder from structural headings."
            ),
        },
        "distractors": [
            {
                "verbal": "Set the subsection heading larger and heavier than its parent section heading while keeping the amber expiration callout",
                "svg": _q5_inverted_levels,
                "alt": "Account Security screen where the child subsection heading Hardware Passkeys is much larger and bolder than its parent Two-Factor Sign-In heading.",
                "feedback": (
                    "Not quite. Making a child subsection heading larger and bolder than its parent section heading inverts "
                    "the containment hierarchy and confuses how topics are grouped."
                ),
            },
            {
                "verbal": "Step down progressively across the three heading levels, and style the expiration reminder identically to a subsection and body paragraph",
                "svg": _q5_blended_notice,
                "alt": "Account Security screen with stepped headings, but Annual Key Check is styled as plain text indistinguishable from a regular subsection.",
                "feedback": (
                    "Not quite. Formatting a time-sensitive security reminder as ordinary subsection prose causes scanners "
                    "to overlook critical expiration details."
                ),
            },
        ],
        "explanation": "Nested headings must step down monotonically in visual prominence, and special notices need a dedicated role distinct from prose.",
    },
    {
        "num": 6,
        "stem": (
            "A mobile developer-settings screen contains body instructions with two inline key terms, one interactive documentation link, "
            "and a high-risk key-deletion warning box. Which styling system prevents role confusion?"
        ),
        "correct": {
            "verbal": "Style inline key terms in dark semibold, reserve blue underlining strictly for the documentation link, and isolate the warning in a crimson box",
            "svg": _q6_correct,
            "alt": "Settings screen with dark semibold inline terms, one blue underlined link, and a separate red-bordered irreversible revocation warning box.",
            "feedback": (
                "Correct. Dark semibold highlights inline terms smoothly, blue underlining uniquely signals tap-target links, "
                "and crimson containment is reserved for genuine high-risk warnings."
            ),
        },
        "distractors": [
            {
                "verbal": "Underline the screen title, inline key terms, and warning header in blue or dark ink while leaving the documentation link unstyled",
                "svg": _q6_underlined_nonlinks,
                "alt": "Settings screen where non-clickable headings and inline key terms are underlined in blue, while the actual policy link is plain gray text.",
                "feedback": (
                    "Not quite. Underlining non-interactive headers and inline terms mimics hyperlink affordances on mobile "
                    "screens while hiding the actual tap target."
                ),
            },
            {
                "verbal": "Style routine inline key terms in bold uppercase crimson matching the high-risk deletion warning header",
                "svg": _q6_competing_red_caps_inline,
                "alt": "Settings screen where routine inline terms READ-ONLY SCOPES and SIGNING SECRETS appear in loud red uppercase bold matching the warning box.",
                "feedback": (
                    "Not quite. Giving routine inline vocabulary the exact crimson uppercase alarm style as an irreversible "
                    "warning creates visual false alarms and dilutes critical risk cues."
                ),
            },
        ],
        "explanation": "Assign distinct, proportional styles to inline emphasis, interactive links (underlined), and high-severity warnings.",
    },
    {
        "num": 7,
        "stem": (
            "A mobile design magazine pairs an article headline, section headings, and body paragraphs with a highlighted pull quote. "
            "Which typographic treatment makes the pull quote scannable while keeping it subordinate to structural headings?"
        ),
        "correct": {
            "verbal": "Set the pull quote in medium italic serif beside a slim vertical accent bar at a smaller scale than the headline",
            "svg": _q7_correct,
            "alt": "Editorial mobile screen with bold 18.5px serif headline, 12.5px bold sans subheading, and an indented 11.5px italic serif pull quote with a blue left rule.",
            "feedback": (
                "Correct. An italic serif style with a vertical accent rule distinguishes the pull quote from body copy "
                "during scanning while keeping the main headline and section heading dominant."
            ),
        },
        "distractors": [
            {
                "verbal": "Place the pull quote inside a solid black banner in heavy uppercase letters larger than the article headline",
                "svg": _q7_overpowering_quote,
                "alt": "Editorial mobile screen dominated by a huge black rectangle with 17px heavy white uppercase quote text overpowering a tiny 13px headline.",
                "feedback": (
                    "Not quite. Making the pull quote larger, heavier, and darker than the article headline overpowers "
                    "the primary entry point and fractures the reading sequence."
                ),
            },
            {
                "verbal": "Set the pull quote in the exact same regular sans-serif size, weight, and left margin as surrounding body paragraphs",
                "svg": _q7_unstyled_quote,
                "alt": "Editorial mobile screen where the quote appears in the exact same 9.8px regular sans-serif font and margin as surrounding paragraphs.",
                "feedback": (
                    "Not quite. Removing all typographic contrast merges the pull quote into surrounding body prose so "
                    "readers scanning the screen cannot spot it as a callout."
                ),
            },
        ],
        "explanation": "Secondary callouts such as pull quotes need distinct styling to separate them from prose without outranking structural headings.",
    },
]
