"""
Forms A and B (20 audited 4-option scenario MCQs: DFA-Q01A..DFA-Q10A and DFA-Q01B..DFA-Q10B)
for Study AI 01 (CMU 05-823 Module 9: Quantitative CTA - Difficulty Factors Assessment).

Audited against MCQ-Quality-Coach (19-IWF + validate.py + learner feedback rules) and
Learning Engineer (LE) Agent Rubric v0.5.0 (A1-A5, S1-S5, IWF-01..19, FB-S1..S2, FB-M1..M3, PK-1):
- Strictly 5 KC1 (9.1) + 5 KC2 (9.2) items per 10-item form.
- Zero Flagged items on validate.py (#3, #4, #6, #9, #10, #11, #12, #14, #15, #16, #17, #19).
- Zero specialist STEM/syntax barriers (PK-1 / S4) while preserving counter-intuitive DFA rigor.
"""

QUIZ_ITEMS_AB = [
    # ==================== FORM A (Silent Pre-Test: 5 KC1 + 5 KC2) ====================
    {
        "activityId": "DFA-Q01A",
        "formId": "Form_A",
        "kcId": "KC1",
        "title": "Synthesizing Cell 11 in an Algebra Story x Unknown DFA",
        "stem": (
            "A 2x2 DFA crosses Representation (Equation vs. Story) with Unknown Position "
            "(Result-Unknown [answer isolated] vs. Start-Unknown [input x inside operations]):\n"
            "- Cell 00 (Equation, Result-Unknown): Solve 5 * 4 + 18 = x\n"
            "- Cell 10 (Story, Result-Unknown): Mia saves $5/week for 4 weeks plus an $18 gift. Find total saved.\n"
            "- Cell 01 (Equation, Start-Unknown): Solve 5x + 18 = 38\n"
            "Which prompt validly completes Cell 11 (Story, Start-Unknown)?"
        ),
        "choices": [
            ("a", "Mia saves $5/week plus an $18 gift to reach $38 total. Find how many weeks she saved.", True, "Correct. Pairing the Mia story with whole numbers 5, 18, and 38 holds arithmetic constant while making weeks saved start-unknown like 5x + 18 = 38."),
            ("b", "Mia saves $5.50/week plus an $18.25 gift to reach $40.25 total. Find weeks saved.", False, "Not quite. Switching from whole numbers to decimals ($5.50, $18.25, $40.25) adds a decimal-computation factor absent from Cells 00, 10, and 01; keep 5, 18, and 38."),
            ("c", "Mia saves $5/week for 4 weeks and spends $18 of her gift. Find how much remains.", False, "Not quite. Giving 4 weeks keeps the unknown isolated at the end (result-unknown) and switches addition to subtraction instead of matching 5x + 18 = 38."),
            ("d", "Take an unknown number x, multiply by 5, and add 18 to reach 38. Find x.", False, "Not quite. Bare operational phrasing omits the grounded Mia savings story from Cell 10, failing to instantiate the Story level of Representation."),
        ],
        "explanation": "In a 2x2 DFA (KC 9.1), Cell 11 must combine Cell 10's exact Mia story context with Cell 01's start-unknown whole-number equation (5x + 18 = 38).",
    },
    {
        "activityId": "DFA-Q02A",
        "formId": "Form_A",
        "kcId": "KC1",
        "title": "Isolating Two-Operation Symbolizing in Expression Writing",
        "stem": (
            "To test Operator Count (1-Op vs. 2-Op) crossed with Story Theme in algebraic expression writing, "
            "a designer drafts:\n"
            "- Cell 00 (1-Op): 'Leo has 60 tickets and uses n tickets. Write an algebraic expression for tickets left.'\n"
            "- Cell 10 (2-Op): 'Leo has 60 tickets, uses 12 tickets, and splits the rest among 3 friends. Find each share.'\n"
            "Which unintended change invalidates the contrast from Cell 00 to Cell 10?"
        ),
        "choices": [
            ("a", "Replacing letter n with constant 12 removes algebraic symbolizing from Cell 10.", True, "Correct. Substituting 12 for letter n turns Cell 10 into pure arithmetic ((60 - 12)/3 = 16) instead of isolating 2-op expression writing ((60 - n)/3)."),
            ("b", "Dividing 48 remaining tickets among 3 friends yields a non-integer remainder.", False, "Not quite. (60 - 12)/3 equals exact integer 16; the real confound is replacing symbolic letter n with constant 12 and asking for a numeric share."),
            ("c", "Combining subtraction with division violates two-operation algebraic rules.", False, "Not quite. Combining subtraction and division in (60 - n)/3 validly instantiates a 2-op expression once symbolic letter n is preserved."),
            ("d", "Using discrete tickets in Cell 10 conflicts with Cell 00's quantity unit.", False, "Not quite. Cell 00 and Cell 10 use the exact same ticket unit; the defect is replacing letter n with 12 instead of keeping n symbolic."),
        ],
        "explanation": "Moving from 1-Op to 2-Op in a symbolization DFA must preserve unknown letter n ('uses n tickets, splits the rest among 3 friends' -> (60 - n)/3) (KC 9.1).",
    },
    {
        "activityId": "DFA-Q03A",
        "formId": "Form_A",
        "kcId": "KC1",
        "title": "Counterbalancing Cover Stories Across DFA Quiz Forms",
        "stem": (
            "A designer builds 4 matched cells (00, 10, 01, 11) from one 'Bakery Profit' scenario. "
            "She places those 4 'Bakery Profit' items on the same 4-question quiz taken by each learner. "
            "What threat compromises this form layout?"
        ),
        "choices": [
            ("a", "Solving early Bakery items leaks the underlying numbers to later Bakery items.", True, "Correct. Repeating one cover scenario four times on a single learner's quiz creates carryover across items; rotate 4 distinct scenarios across 4 forms."),
            ("b", "Testing 4 Bakery items within one quiz blocks computing column error averages.", False, "Not quite. Within-learner 4-item quizzes compute row and column averages cleanly when 4 distinct scenarios rotate across counterbalanced forms."),
            ("c", "Using a 4-question quiz prevents scoring binary right-or-wrong accuracy rates.", False, "Not quite. Four-item embedded DFAs score percentage error cleanly across a cohort once cover scenarios are counterbalanced across forms."),
            ("d", "Rotating counterbalanced forms requires three factor levels instead of a 2x2 matrix.", False, "Not quite. Four cells (00, 10, 01, 11) map directly onto 4 matched scenarios rotated across 4 counterbalanced Latin-square forms."),
        ],
        "explanation": "Authoring 4 matched cover scenarios and rotating them across 4 Latin-square forms lets each learner solve 1 item per cell without repeating any scenario (KC 9.1).",
    },
    {
        "activityId": "DFA-Q04A",
        "formId": "Form_A",
        "kcId": "KC1",
        "title": "Auditing a Fraction Subtraction 2x2 Cell Matrix",
        "stem": (
            "A 2x2 DFA crosses Denominator Match (Like vs. Unlike) with Whole-Number Regrouping "
            "(Zero Regrouping [first fraction larger] vs. Regrouping Needed [first fraction smaller]):\n"
            "- Cell 00 (Like, Zero Regrouping): 5 6/7 - 2 3/7\n"
            "- Cell 10 (Unlike, Zero Regrouping): 5 3/4 - 2 1/2\n"
            "- Cell 01 (Like, Regrouping Needed): 5 2/7 - 2 5/7\n"
            "- Cell 11 (Unlike, Regrouping Needed): 5 4/5 - 2 2/3\n"
            "Why does Cell 11 fail to instantiate its target factor combination?"
        ),
        "choices": [
            ("a", "Because 4/5 (12/15) exceeds 2/3 (10/15), Cell 11 needs zero regrouping.", True, "Correct. Since 12/15 > 10/15, subtraction finishes without regrouping from 5, accidentally duplicating Cell 10 (Unlike, Zero Regrouping)."),
            ("b", "Because denominators 5 and 3 in Cell 11 lack a shared common factor.", False, "Not quite. Denominators 5 and 3 validly instantiate Unlike Denominators (15ths); the flaw is that 4/5 > 2/3 requires zero regrouping."),
            ("c", "Because whole numbers 5 and 2 repeat from zero-regrouping Cell 00.", False, "Not quite. Holding leading integers 5 and 2 constant across cells is good experimental control; Cell 11 instead needs 1/5 - 2/3 so regrouping occurs."),
            ("d", "Because mixed fractions in Cell 11 require decimal conversion before subtracting.", False, "Not quite. Mixed-fraction subtraction uses common denominators rather than decimals; Cell 11 simply needs a smaller first fraction such as 5 1/5 - 2 2/3."),
        ],
        "explanation": "For Cell 11 to instantiate Regrouping Needed alongside Unlike Denominators, its first fraction part must be smaller than the second (e.g., 5 1/5 - 2 2/3, since 3/15 < 10/15) (KC 9.1).",
    },
    {
        "activityId": "DFA-Q05A",
        "formId": "Form_A",
        "kcId": "KC1",
        "title": "Detecting an Order-of-Operations Confound in Arithmetic",
        "stem": (
            "A 2x2 DFA crosses Number Type (Whole Integers vs. Decimals) with Step Structure "
            "(Add-Then-Divide vs. Subtract-Then-Divide):\n"
            "- Cell 00 (Whole, Add-Then-Divide): Evaluate (24 + 6) / 3\n"
            "- Cell 10 (Decimal, Add-Then-Divide): Evaluate (24.6 + 6.3) / 3\n"
            "- Cell 01 (Whole, Subtract-Then-Divide): Evaluate (24 - 6) / 3\n"
            "- Cell 11 (Decimal, Subtract-Then-Divide): Evaluate 24.6 - 6.3 / 3\n"
            "What unintended change confounds Cell 11?"
        ),
        "choices": [
            ("a", "Omitting parentheses around 24.6 - 6.3 changes which operation runs first.", True, "Correct. Dropping parentheses makes division run before subtraction (24.6 - [6.3/3]), adding an order-of-operations trap absent from Cells 00, 10, and 01."),
            ("b", "Dividing 6.3 by whole divisor 3 mixes decimal and integer values in one task.", False, "Not quite. Cell 10 ((24.6 + 6.3) / 3) uses the exact same divisor 3; Cell 11 is confounded because omitted parentheses alter operation order."),
            ("c", "Using 24.6 and 6.3 produces a repeating decimal that resists exact division.", False, "Not quite. Both (24.6 - 6.3)/3 = 6.1 and 24.6 - 2.1 = 22.5 terminate cleanly; dropping parentheses in Cell 11 is what alters task structure."),
            ("d", "Subtracting 6.3 from 24.6 yields a negative value unlike the other three tasks.", False, "Not quite. 24.6 - 6.3 = 18.3 stays positive; the confound is omitting parentheses so 6.3 / 3 executes prior to subtraction."),
        ],
        "explanation": "Cell 11 must write '(24.6 - 6.3) / 3' with parentheses intact so only Number Type and Add-vs-Subtract vary across the 2x2 matrix (KC 9.1).",
    },
    {
        "activityId": "DFA-Q06A",
        "formId": "Form_A",
        "kcId": "KC2",
        "title": "Distinguishing Additive Main Effects from an Interaction",
        "stem": (
            "A 2x2 DFA crossing Step Count (1-Step vs. 2-Step) and Number Type (Whole vs. Decimal) yields equal-sample error rates:\n"
            "- 1-Step, Whole: 12% error | 2-Step, Whole: 30% error\n"
            "- 1-Step, Decimal: 26% error | 2-Step, Decimal: 44% error\n"
            "Which summary accurately describes the factor effects and interaction?"
        ),
        "choices": [
            ("a", "Two additive main effects (+18% 2-Step, +14% Decimal) with 0% interaction.", True, "Correct. 2-Step adds +18% in each row (30-12=18; 44-26=18) and Decimal adds +14% in each column, giving (44-26)-(30-12) = 0% interaction."),
            ("b", "One synergistic +32% interaction because 44% minus 12% equals 32 points.", False, "Not quite. Subtracting diagonal extremes (44% - 12% = 32%) adds the two independent main effects (+18% + +14%); actual interaction is 18% - 18% = 0%."),
            ("c", "Unequal main effects (+32% 2-Step, 0% Decimal) with +14% interaction.", False, "Not quite. Decimal raises error by +14% across columns ([26+44]/2 - [12+30]/2 = 35% - 21%), while 2-Step's main effect is +18% and interaction is 0%."),
            ("d", "One crossover interaction where Decimal lowers 1-Step error yet raises 2-Step error.", False, "Not quite. Decimal increases error by the exact same +14 percentage points on 1-Step (12% to 26%) and 2-Step (30% to 44%), meaning 0% interaction."),
        ],
        "explanation": "Interaction equals the difference of row differences: (44 - 26) - (30 - 12) = 18 - 18 = 0%. High error in Cell 11 reflects two independent additive bottlenecks (KC 9.2).",
    },
    {
        "activityId": "DFA-Q07A",
        "formId": "Form_A",
        "kcId": "KC2",
        "title": "Selecting Targeted Instruction from a Symbolizing DFA",
        "stem": (
            "An algebra DFA crosses Operator Count (1-Op vs. 2-Op) with Word Glossary (Absent vs. Present):\n"
            "- 1-Op, Glossary Absent: 15% error | 2-Op, Glossary Absent: 49% error\n"
            "- 1-Op, Glossary Present: 13% error | 2-Op, Glossary Present: 47% error\n"
            "Which instructional redesign aligns best with these error rates?"
        ),
        "choices": [
            ("a", "Practice substituting a 1-op quantity like (80 - x) for u inside u / 5.", True, "Correct. Operator Count drives a +34% main effect (48% vs. 14%) while Word Glossary shifts error by -2% (0% interaction), pinpointing 2-op composition."),
            ("b", "Expand the word glossary with illustrated definitions on 2-op tasks.", False, "Not quite. Adding a Word Glossary changed error by just -2% (49% to 47%), refuting vocabulary reading load as the primary 2-op bottleneck."),
            ("c", "Drop 2-op symbolizing tasks since 49% error signals fixed developmental limits.", False, "Not quite. A +34% jump between 1-op and 2-op tasks pinpoints a specific teachable sub-skill (composing nested operations) rather than fixed limits."),
            ("d", "Split practice time evenly between 1-op glossary drills and 1-op warmups.", False, "Not quite. Learners already succeed at 85%-87% on 1-op tasks; practice should target composing nested 2-op quantities where errors jump +34%."),
        ],
        "explanation": "Following Heffernan & Koedinger (1997), a +34% 2-op composition effect paired with a -2% glossary effect calls for focused symbolic-substitution practice (KC 9.2).",
    },
    {
        "activityId": "DFA-Q08A",
        "formId": "Form_A",
        "kcId": "KC2",
        "title": "Diagnosing a Super-Additive Interaction in Table Queries",
        "stem": (
            "A data-table DFA crosses Join Mode (Matched-Rows vs. Left-Outer) with Row Filter (Unfiltered vs. Year-Filtered):\n"
            "- Matched-Rows, Unfiltered: 10% error | Left-Outer, Unfiltered: 14% error\n"
            "- Matched-Rows, Year-Filtered: 12% error | Left-Outer, Year-Filtered: 58% error\n"
            "What interaction magnitude appears, and what practice should follow?"
        ),
        "choices": [
            ("a", "+42% interaction; practice Year-Filtered Left-Outer joins where factors combine.", True, "Correct. Left-Outer adds +4% unfiltered (14-10) vs. +46% filtered (58-12), a +42% interaction requiring joint practice where the two factors co-occur."),
            ("b", "+4% interaction; assign basic Unfiltered Left-Outer exercises in isolation.", False, "Not quite. +4% is only the Unfiltered simple effect (14% - 10%), and 86% accuracy there means unfiltered drills miss the 58% joint bottleneck."),
            ("c", "0% interaction; drill Year-Filtered Matched-Rows and Unfiltered Left-Outer separately.", False, "Not quite. Separate single-factor cells already have low error (12% and 14%); the +42% interaction ((58-12)-(14-10)) requires combined practice."),
            ("d", "+48% interaction; practice single-table Year-Filtered queries without table joins.", False, "Not quite. 58% - 10% = 48% subtracts diagonal cells; Year-Filtering adds just +2% on Matched-Rows joins (12% vs. 10%), so interaction is +42%."),
        ],
        "explanation": "When (E11 - E01) - (E10 - E00) = (58 - 12) - (14 - 10) = +42%, neither factor is hard alone; instruction must target the integrative skill where both co-occur (KC 9.2).",
    },
    {
        "activityId": "DFA-Q09A",
        "formId": "Form_A",
        "kcId": "KC2",
        "title": "Computing Marginal Main Effects Under an Interaction",
        "stem": (
            "A motion-problem DFA crosses Display (Formula vs. Line Graph) with Slope Sign (Positive vs. Negative):\n"
            "- Formula, Positive: 16% error | Line Graph, Positive: 20% error\n"
            "- Formula, Negative: 20% error | Line Graph, Negative: 52% error\n"
            "What is the overall marginal main effect of Line Graph vs. Formula?"
        ),
        "choices": [
            ("a", "+18 percentage points, from [20% + 52%]/2 minus [16% + 20%]/2.", True, "Correct. Averaging Line Graph across rows (36%) minus Formula across rows (18%) gives the +18% marginal main effect."),
            ("b", "+4 percentage points, from Positive Line Graph (20%) minus Positive Formula (16%).", False, "Not quite. 20% - 16% = +4% is only the Positive-row simple effect, omitting the +32% Line Graph penalty on the Negative row (52% - 20%)."),
            ("c", "+36 percentage points, from Negative Line Graph (52%) minus Positive Formula (16%).", False, "Not quite. 52% - 16% = +36% compares diagonal cells where Display and Slope Sign change simultaneously; the marginal main effect is +18%."),
            ("d", "+28 percentage points, from subtracting the Positive gap (4%) from 32%.", False, "Not quite. (52% - 20%) - (20% - 16%) = 32% - 4% = +28% is the 2x2 interaction term, whereas the marginal main effect averages 4% and 32% to +18%."),
        ],
        "explanation": "Marginal main effect of Factor A = mean(A=1) - mean(A=0) = (20+52)/2 - (16+20)/2 = 36% - 18% = +18%, distinct from simple effects (+4%, +32%) and interaction (+28%) (KC 9.2).",
    },
    {
        "activityId": "DFA-Q10A",
        "formId": "Form_A",
        "kcId": "KC2",
        "title": "Interpreting Asymmetry Against Expert Blind-Spot Intuition",
        "stem": (
            "Instructors predict word stories will produce more errors than bare equations. Their 2x2 DFA finds:\n"
            "- Result-Unknown: Bare Equation 8% error | Word Story 10% error\n"
            "- Start-Unknown: Bare Equation 52% error | Word Story 24% error\n"
            "Which conclusion and instructional redesign best fit this table?"
        ),
        "choices": [
            ("a", "Stories aid Start-Unknown reasoning (-30% interaction); bridge informal steps to equations.", True, "Correct. Word Story cuts Start-Unknown error from 52% to 24% (interaction = [24-52]-[10-8] = -30%), supporting inductive progression from stories to symbols."),
            ("b", "Data collection failed since Bare Equation errors exceed Word Story errors on Row 2.", False, "Not quite. Empirical DFAs routinely overturn expert blind-spot assumptions; formal symbolic manipulation on 52%-error Start-Unknown equations is genuinely harder."),
            ("c", "Stories remain the barrier; drill translating story phrases before Start-Unknown equations.", False, "Not quite. Learners solve Start-Unknown Word Stories at 76% accuracy (24% error) vs. 48% on Bare Equations (52% error), showing formal algebra syntax is the bottleneck."),
            ("d", "Result-Unknown stories need priority remediation because 10% exceeds 8% on Row 1.", False, "Not quite. Row 1 accuracy is already 90%-92%; priority remediation belongs on Start-Unknown Bare Equations where error jumps to 52%."),
        ],
        "explanation": "Koedinger & Nathan (2004) found grounded stories elicit informal reasoning on start-unknowns (24% vs. 52% error), motivating inductive-support instruction bridging stories to equations (KC 9.2).",
    },

    # ==================== FORM B (Post-Quiz Form B: 5 KC1 + 5 KC2) ====================
    {
        "activityId": "DFA-Q01B",
        "formId": "Form_B",
        "kcId": "KC1",
        "title": "Completing Cell 10 in a Rate Word-Problem DFA",
        "stem": (
            "A 2x2 DFA crosses Representation (Equation vs. Story) with Unknown Role "
            "(Result-Unknown [total isolated] vs. Rate-Unknown [per-month fee r inside equation]):\n"
            "- Cell 00 (Equation, Result-Unknown): Solve 12 * 3 + 15 = y\n"
            "- Cell 01 (Equation, Rate-Unknown): Solve 3r + 15 = 51\n"
            "- Cell 11 (Story, Rate-Unknown): Gym membership has a $15 signup plus 3 months, totaling $51. Find monthly fee.\n"
            "Which prompt validly serves as Cell 10 (Story, Result-Unknown)?"
        ),
        "choices": [
            ("a", "Gym membership has a $15 signup plus $12/month for 3 months. Find total paid.", True, "Correct. Pairing the Gym story from Cell 11 with whole numbers 12, 3, and 15 matches Cell 00's result-unknown computation (12 * 3 + 15)."),
            ("b", "Gym membership has a $15 signup plus $12/month, totaling $51. Find months joined.", False, "Not quite. Asking for months joined makes time an embedded input unknown ((51 - 15)/12) rather than matching Cell 00's result-unknown total."),
            ("c", "Gym membership has a $15.75 signup plus $12.50/month for 3 months. Find total paid.", False, "Not quite. Introducing decimal dollar amounts ($15.75 and $12.50) adds arithmetic complexity absent from whole-number Cells 00, 01, and 11."),
            ("d", "Compute 12 times 3 plus 15 mentally without writing intermediate scratch steps.", False, "Not quite. Stripping the Gym cover story fails the Story factor, and banning scratch work adds a working-memory constraint absent elsewhere."),
        ],
        "explanation": "Cell 10 (Story, Result-Unknown) must combine Cell 11's Gym cover story with Cell 00's exact whole-number result-unknown structure (12 * 3 + 15 = 51) (KC 9.1).",
    },
    {
        "activityId": "DFA-Q02B",
        "formId": "Form_B",
        "kcId": "KC1",
        "title": "Auditing Distractor-Column Contrasts in Median Tables",
        "stem": (
            "A 2x2 DFA tests whether Extra Label Columns (0 vs. 1) and Row Ordering (Sorted vs. Unsorted) "
            "increase errors when finding the median (middle value) of a 7-row table. In Cell 11 (1 Label Column, Unsorted), "
            "the author expands the table from 7 rows to 16 rows. Why does this invalidate Cell 11?"
        ),
        "choices": [
            ("a", "Expanding from 7 to 16 rows adds averaging two middle values to Cell 11.", True, "Correct. Odd-row tables (7 rows) have a single middle value, whereas 16-row tables require averaging two middle values, adding an extra step in Cell 11."),
            ("b", "Including a text label column blocks defining a numeric median in Cell 11.", False, "Not quite. Adding 1 Extra Label Column is the intended Factor A manipulation (already in Cell 10); expanding from 7 to 16 rows is the confound."),
            ("c", "Presenting unsorted rows forces learners to calculate the mean in Cell 11.", False, "Not quite. Sorting unsorted values is the intended Factor B step (already in Cell 01); switching from odd 7 rows to even 16 rows confounds Cell 11."),
            ("d", "Keeping 7 rows across tables restricts the middle value to single-digit numbers.", False, "Not quite. Row count governs how the middle position is found (single middle vs. two-middle average), independent of whether entries have multiple digits."),
        ],
        "explanation": "All 4 cells must keep 7 rows (odd count) so Cell 11 tests Extra Label Column + Unsorted Rows without adding two-middle averaging (KC 9.1).",
    },
    {
        "activityId": "DFA-Q03B",
        "formId": "Form_B",
        "kcId": "KC1",
        "title": "Structuring a 4-Scenario x 4-Form Counterbalanced Design",
        "stem": (
            "A researcher authors 4 matched scenarios (S1, S2, S3, S4), each written in 4 DFA cells (00, 10, 01, 11) "
            "for 16 items total. How should items be placed onto 4 quiz forms (4 items per form) to avoid carryover "
            "and scenario-to-cell confounding?"
        ),
        "choices": [
            ("a", "Pair cells 00, 10, 01, 11 with distinct scenarios per form, rotating across forms.", True, "Correct. A Latin square gives each learner 1 item per cell on 4 distinct scenarios while balancing every scenario across all 4 cells cohort-wide."),
            ("b", "Group the four cells of S1 on Form 1, repeating single scenarios per form across forms.", False, "Not quite. Giving one learner four variants of the identical scenario (e.g., S1 four times on Form 1) creates strong numerical carryover."),
            ("c", "Lock scenarios S1-S4 to fixed cells 00-11 on each form without rotating across forms.", False, "Not quite. Locking one scenario to one cell confounds differences in scenario familiarity with the 2x2 difficulty factors."),
            ("d", "Place four Cell 00 items per form on Form 1, four Cell 10 items on Form 2, and so forth.", False, "Not quite. Concentrating a single cell per form sacrifices within-learner factor contrasts across the four cells."),
        ],
        "explanation": "Latin-square counterbalancing pairs each cell with a distinct scenario per form and rotates pairings across the 4 forms (KC 9.1).",
    },
    {
        "activityId": "DFA-Q04B",
        "formId": "Form_B",
        "kcId": "KC1",
        "title": "Spotting Bundled Steps in a Force-Motion DFA",
        "stem": (
            "A physics DFA on Force = Mass * Acceleration crosses Unit System (Meters vs. Centimeters, 1 m = 100 cm) "
            "with Formula Target (Find Force vs. Find Acceleration = Force / Mass):\n"
            "- Cell 00: Mass = 4 kg, Acceleration = 3 m/s^2; find Force.\n"
            "- Cell 10: Mass = 4 kg, Acceleration = 300 cm/s^2; find Force.\n"
            "- Cell 01: Force = 12 N, Mass = 4 kg; find Acceleration in m/s^2.\n"
            "- Cell 11: Push = 20 N minus Friction = 8 N on a 4,000 g block; find Acceleration in cm/s^2.\n"
            "Which unintended additions confound Cell 11?"
        ),
        "choices": [
            ("a", "Adding opposing-force subtraction (20 - 8) and gram-to-kilogram mass conversion.", True, "Correct. Cells 00, 10, and 01 supply single Force and Mass in kg, whereas Cell 11 adds 20 - 8 force subtraction and 4,000 g conversion."),
            ("b", "Dividing Force by Mass to isolate Acceleration rather than multiplying Mass by Acceleration.", False, "Not quite. Solving Acceleration = Force / Mass is the intended Factor B manipulation already established in Cell 01."),
            ("c", "Using Force = 12 N in Cell 01 so the numeric triple (4, 3, 12) matches Cell 00.", False, "Not quite. Matching underlying numbers (4, 3, 12) across counterbalanced forms properly holds arithmetic difficulty constant."),
            ("d", "Requesting Acceleration in cm/s^2 instead of keeping m/s^2 from Cell 01.", False, "Not quite. Switching between meters and centimeters is the intended Factor A unit shift; adding 20 - 8 friction and 4,000 g mass is the confound."),
        ],
        "explanation": "Cell 11 should give single Force = 12 N and Mass = 4 kg and ask for Acceleration in cm/s^2, matching Cell 10's cm conversion and Cell 01's rearrangement (KC 9.1).",
    },
    {
        "activityId": "DFA-Q05B",
        "formId": "Form_B",
        "kcId": "KC1",
        "title": "Controlling World-Knowledge Shortcuts in Reading DFAs",
        "stem": (
            "A sentence-comprehension DFA asks 'Who performed the first action?' while crossing Clause Order "
            "(Subject-First vs. Object-First) and Verb Tense (Past vs. Future):\n"
            "- Cell 00: 'The chef that called the waiter baked the pie.'\n"
            "- Cell 10: 'The chef that the waiter called baked the pie.'\n"
            "- Cell 01: 'The chef that will call the waiter will bake the pie.'\n"
            "- Cell 11: 'The broth that the waiter stirred will cool.'\n"
            "Why does Cell 11 break the syntactic contrast?"
        ),
        "choices": [
            ("a", "Replacing a human role with inanimate 'broth' lets readers guess without parsing syntax.", True, "Correct. Because broth cannot stir a waiter, world knowledge gives away the actor in Cell 11, whereas chef/waiter in Cells 00-01 requires word-order parsing."),
            ("b", "Placing future marker 'will' inside an object-first clause creates ungrammatical English.", False, "Not quite. 'The chef that the waiter will call will bake the pie' is grammatical and preserves reversible human roles across all cells."),
            ("c", "Pairing 'broth' with 'baked' introduces initial-consonant cueing across Cell 11.", False, "Not quite. Initial consonants do not cue actor identity; swapping animate 'chef' for inanimate 'broth' introduces the real world-knowledge shortcut."),
            ("d", "Making Subject-First sentences longer in word count than Object-First sentences.", False, "Not quite. Cells 00 and 10 have identical length (9 words); Cell 11 shortened the sentence and replaced human 'chef' with inanimate 'broth'."),
        ],
        "explanation": "Syntactic DFAs must hold semantic reversibility constant ('The chef that the waiter will call will bake the pie') so world knowledge does not mask grammar errors (KC 9.1).",
    },
    {
        "activityId": "DFA-Q06B",
        "formId": "Form_B",
        "kcId": "KC2",
        "title": "Calculating Main Effect and Interaction Magnitude",
        "stem": (
            "A geometry DFA crosses Orientation (Upright vs. Rotated 45 deg) with Triangle Type (Equilateral vs. Isosceles):\n"
            "- Upright, Equilateral: 8% error | Rotated, Equilateral: 10% error\n"
            "- Upright, Isosceles: 14% error | Rotated, Isosceles: 46% error\n"
            "What are the Orientation marginal main effect and the 2x2 interaction?"
        ),
        "choices": [
            ("a", "Orientation main effect = +17%; Interaction = +30% ([46 - 14] minus [10 - 8]).", True, "Correct. Rotated mean (28%) minus Upright mean (11%) = +17%, and rotation hurts Isosceles (+32%) far more than Equilateral (+2%), giving +30% interaction."),
            ("b", "Orientation main effect = +2%; Interaction = +38% ([46 - 8] diagonal gap).", False, "Not quite. +2% is only the Equilateral simple effect, and 46% - 8% = +38% compares diagonal extremes rather than (46 - 14) - (10 - 8) = +30%."),
            ("c", "Orientation main effect = +32%; Interaction = 0% since error rises in each row.", False, "Not quite. Rising in both rows still yields an interaction when row jumps differ sharply (+2% on Equilateral vs. +32% on Isosceles -> +30% interaction)."),
            ("d", "Orientation main effect = +11%; Interaction = +6% ([14 - 8] upright column gap).", False, "Not quite. 11% is the Upright mean before subtracting from 28%, and 14% - 8% = +6% is the Upright simple effect of Triangle Type."),
        ],
        "explanation": "Marginal Orientation effect = (10+46)/2 - (8+14)/2 = 28% - 11% = +17%. Interaction = (46 - 14) - (10 - 8) = 32% - 2% = +30% (KC 9.2).",
    },
    {
        "activityId": "DFA-Q07B",
        "formId": "Form_B",
        "kcId": "KC2",
        "title": "Avoiding Wasted Instruction on Near-Zero Factors",
        "stem": (
            "A proportional-recipe DFA crosses Ingredient Ratio (1:1 vs. 2:3) with Number Format (Standard vs. Scientific Notation):\n"
            "- 1:1, Standard: 11% error | 2:3, Standard: 43% error\n"
            "- 1:1, Scientific Notation: 13% error | 2:3, Scientific Notation: 45% error\n"
            "An instructor plans two days of Scientific Notation exponent drills. How well does this fit the table?"
        ),
        "choices": [
            ("a", "Misaligned: Scientific Notation adds +2% error whereas 2:3 ratios add +32% (0% interaction).", True, "Correct. Non-unit 2:3 ratios drive +32% error (44% vs. 12%) while Scientific Notation adds just +2%; instruction should target 2:3 proportional scaling."),
            ("b", "Aligned: Cell 11 hits 45% error, showing Scientific Notation blocks 2:3 ratio setup.", False, "Not quite. Standard 2:3 tasks already hit 43% error without Scientific Notation, showing Scientific Notation contributes just +2%."),
            ("c", "Partially aligned: +32% and +2% interact strongly, requiring exponent drills first.", False, "Not quite. Interaction equals (45 - 13) - (43 - 11) = 32% - 32% = 0%; the two factors do not interact and Scientific Notation barely affects errors."),
            ("d", "Aligned: remediating the +2% Scientific Notation gap removes the +32% ratio errors.", False, "Not quite. With 0% interaction, eliminating a +2% notation factor leaves the independent +32% 2:3 ratio bottleneck intact."),
        ],
        "explanation": "DFA prevents spending instructional time on near-zero factors (+2% notation) when non-unit 2:3 proportional mapping (+32% main effect) causes the errors (KC 9.2).",
    },
    {
        "activityId": "DFA-Q08B",
        "formId": "Form_B",
        "kcId": "KC2",
        "title": "Sequencing Practice for Two Independent Main Effects",
        "stem": (
            "A code-tracing DFA crosses Index Mode (Forward 0..n vs. Reverse Count-From-End) with State Tracker (Simple Counter vs. Key-Value Map):\n"
            "- Forward, Simple Counter: 10% error | Reverse, Simple Counter: 32% error\n"
            "- Forward, Key-Value Map: 34% error | Reverse, Key-Value Map: 56% error\n"
            "Which practice sequence best matches this 2x2 error pattern?"
        ),
        "choices": [
            ("a", "Build mastery on Reverse indexing and Key-Value Maps separately before combining them.", True, "Correct. Large purely additive main effects (+22% Reverse, +24% Map) with 0% interaction ((56-34)-(32-10)=0%) support modular sub-skill practice before Cell 11."),
            ("b", "Skip separate sub-skill tasks and assign combined Cell 11 problems for a +46% interaction.", False, "Not quite. 56% - 10% = 46% sums two independent main effects (+22% + +24%); interaction is 0%, so starting in Cell 11 overloads working memory."),
            ("c", "Practice Key-Value Maps alone since 34% exceeds 32%, treating Reverse errors as noise.", False, "Not quite. Reverse indexing adds +22% error across both rows (32-10 and 56-34), representing a major independent bottleneck alongside Key-Value Maps (+24%)."),
            ("d", "Repeat Forward Simple Counter tasks until 10% baseline error drops to 1% first.", False, "Not quite. Learners already achieve 90% accuracy on Forward Simple Counter; tutor time should target the two unmastered +22% and +24% skills."),
        ],
        "explanation": "When two factors show large additive main effects (+22%, +24%) and 0% interaction, KLI and cognitive-load principles favor mastering each component skill before combining them (KC 9.2).",
    },
    {
        "activityId": "DFA-Q09B",
        "formId": "Form_B",
        "kcId": "KC2",
        "title": "Diagnosing the Diagonal-Subtraction Fallacy",
        "stem": (
            "A diagram DFA crosses Label Placement (Integrated on Figure vs. Separate Legend) and Step Count (2 Steps vs. 4 Steps):\n"
            "- Integrated, 2 Steps: 15% error | Separate Legend, 2 Steps: 19% error\n"
            "- Integrated, 4 Steps: 21% error | Separate Legend, 4 Steps: 53% error\n"
            "An analyst states: 'Separate Legend has a +38% main effect (53% minus 15%).' What is the error in this claim?"
        ),
        "choices": [
            ("a", "53% - 15% changes two factors at once; Legend main effect is +18% with +28% interaction.", True, "Correct. Separate Legend averages 36% vs. Integrated 18% (+18% main effect), with (53-21) - (19-15) = +28% interaction as split attention overloads 4-step tasks."),
            ("b", "Main effects require dividing Separate Legend 4-Step by Integrated 2-Step (53 / 15).", False, "Not quite. Linear DFA main effects subtract column or row marginal means ((19+53)/2 - (15+21)/2 = +18%), rather than taking a diagonal ratio."),
            ("c", "Separate Legend's main effect is +4% because 4-Step rows are excluded from main effects.", False, "Not quite. +4% (19% - 15%) is the 2-Step simple effect; the marginal main effect averages across the 2-Step (+4%) and 4-Step (+32%) rows to get +18%."),
            ("d", "Subtracting 15% from 53% gives Step Count's main effect (+38%) rather than Legend's.", False, "Not quite. 53% - 15% = +38% conflates Legend, Step Count, and their interaction; Step Count's marginal main effect is (21+53)/2 - (15+19)/2 = +20%."),
        ],
        "explanation": "Comparing Cell 11 (53%) to Cell 00 (15%) changes Label Placement and Step Count simultaneously. Marginal Legend effect = 36% - 18% = +18%, with a +28% interaction (KC 9.2).",
    },
    {
        "activityId": "DFA-Q10B",
        "formId": "Form_B",
        "kcId": "KC2",
        "title": "Translating Representation Interactions into Scaffolding",
        "stem": (
            "A medical-test probability DFA crosses Format (Percentages vs. Natural Counts per 1,000) with Condition Prevalence (Common 50% vs. Rare 2%):\n"
            "- Percentages, Common: 38% error | Natural Counts, Common: 18% error\n"
            "- Percentages, Rare: 78% error | Natural Counts, Rare: 22% error\n"
            "Which instructional strategy best leverages this 2x2 table?"
        ),
        "choices": [
            ("a", "Train learners to translate Percentage prompts into a 1,000-person Natural Count table.", True, "Correct. Natural Counts cut errors by -38% overall (20% vs. 58%) and by -56% on Rare cases (78% to 22%, +36% interaction), making count translation a strong bridge."),
            ("b", "Omit Rare-prevalence Percentage scenarios since error climbs 40 points above Common.", False, "Not quite. Rare conditions are central to diagnostic reasoning, and translating into Natural Counts slashes Rare errors from 78% down to 22%."),
            ("c", "Drill longhand decimal division on 2% inputs without mentioning 1,000-person counts.", False, "Not quite. Decimal arithmetic alone does not explain the 56-point drop under Natural Counts, where learners track nested subsets ('out of 1,000') accurately."),
            ("d", "Teach abstract letter formulas instead of building a 1,000-person Natural Count table.", False, "Not quite. Abstract symbolic formulas ignore the anchor representation (Natural Counts, 18%-22% error) that learners already reason with reliably."),
        ],
        "explanation": "When DFA uncovers an intuitive representation with low error (22% on Rare Natural Counts vs. 78% on Rare Percentages), teaching representation translation unlocks transfer (KC 9.2).",
    },
]
