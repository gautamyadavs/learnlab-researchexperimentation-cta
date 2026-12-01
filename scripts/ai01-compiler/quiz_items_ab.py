"""
Forms A and B (20 audited 4-option scenario MCQs: DFA-Q01A..DFA-Q10A and DFA-Q01B..DFA-Q10B)
for Study AI 01 (CMU 05-823 Module 9: Quantitative CTA - Difficulty Factors Assessment).

Strictly aligned to the 2 Focal KCs (5 items on KC1 + 5 items on KC2 per 10-item form):
- KC1 (9.1): Construct unconfounded 2x2 factorial DFA task contrasts
- KC2 (9.2): Diagnose main effects, interactions, and targeted instruction from 2x2 DFA error tables
"""

QUIZ_ITEMS_AB = [
    # ==================== FORM A (Silent Pre-Test: 5 KC1 + 5 KC2) ====================
    {
        "activityId": "DFA-Q01A",
        "formId": "Form_A",
        "kcId": "KC1",
        "title": "Synthesizing Cell 11 in an Algebra Story x Unknown DFA",
        "stem": (
            "A 2x2 DFA crosses Format (Equation vs. Story) with Unknown Position (Result-Unknown vs. Start-Unknown):\n"
            "- Cell 00 (Equation, Result-Unknown): Solve 5 * 4 + 18 = x\n"
            "- Cell 10 (Story, Result-Unknown): Mia saves $5/week for 4 weeks plus a $18 gift. Find total saved.\n"
            "- Cell 01 (Equation, Start-Unknown): Solve 5x + 18 = 38\n"
            "Which task validly completes Cell 11 (Story, Start-Unknown)?"
        ),
        "choices": [
            ("a", "Mia saves $5/week plus a $18 gift and now has $38 total. How many weeks did she save?", True, "Correct. This adds the Mia story cover while keeping whole numbers (5, 18, 38) and start-unknown x identical to Cell 01 (KC 9.1)."),
            ("b", "Mia saves $5.50/week plus a $18.25 gift and now has $40.25 total. Find weeks saved.", False, "Switching from whole numbers to decimals introduces a third difficulty factor into Cell 11."),
            ("c", "Mia saves $5/week for 4 weeks and spends $18 of her gift. How much money remains?", False, "This keeps result-unknown instead of start-unknown and changes addition to subtraction."),
            ("d", "Starting with a number x, multiply by 5 and add 18 to reach 38. Solve for x.", False, "This is a bare word-equation phrasing rather than the grounded Mia story context from Cell 10."),
        ],
        "explanation": "In a 2x2 DFA (KC 9.1), Cell 11 must combine Cell 10's exact cover story with Cell 01's start-unknown whole-number structure (5x + 18 = 38).",
    },
    {
        "activityId": "DFA-Q02A",
        "formId": "Form_A",
        "kcId": "KC1",
        "title": "Isolating Two-Operation Symbolizing in Expression Writing",
        "stem": (
            "To test Operator Composition (1-Op vs. 2-Op) crossed with Variable Position (Subtracted vs. Divided), "
            "a team writes:\n"
            "- Cell 00 (1-Op, Subtracted): 'Leo has 60 tickets and uses n tickets. Write an expression for tickets left.'\n"
            "- Cell 10 (2-Op, Subtracted): 'Leo has 60 tickets, uses 12 tickets, and splits the rest among 3 friends. Find each share.'\n"
            "What flaw breaks the Cell 00 to Cell 10 contrast?"
        ),
        "choices": [
            ("a", "Cell 10 replaces variable n with constant 12, turning algebra into pure arithmetic.", True, "Correct. Dropping variable n removes symbolic representation altogether instead of isolating 2-op symbolic composition (60 - n)/3 (KC 9.1)."),
            ("b", "Dividing among 3 friends produces a repeating decimal that cannot be simplified.", False, "(60 - 12)/3 = 16 is an exact integer; the real confound is replacing variable n with constant 12."),
            ("c", "Cell 00 uses subtraction whereas two-operation DFA items may only combine addition.", False, "Subtraction + division ((60 - n)/3) is a valid 2-op structure provided variable n stays symbolic."),
            ("d", "Tickets are discrete objects rather than continuous quantities like hours or liters.", False, "Both cells use discrete tickets, so unit continuity is held constant across the contrast."),
        ],
        "explanation": "Moving from 1-Op to 2-Op in a symbolization DFA must preserve variable n ('uses n tickets, splits rest among 3 friends' -> (60 - n)/3) (KC 9.1).",
    },
    {
        "activityId": "DFA-Q03A",
        "formId": "Form_A",
        "kcId": "KC1",
        "title": "Latin-Square Form Assignment in a 2x2 DFA",
        "stem": (
            "A designer builds 4 DFA cells (00, 10, 01, 11) from a single 'Bakery Profit' story stem. "
            "To maximize statistical power, she puts all 4 'Bakery Profit' items on the same 4-question quiz given to every student. "
            "Why does this form design compromise the DFA?"
        ),
        "choices": [
            ("a", "Solving earlier Bakery variants leaks the quantitative answer to later Bakery cells.", True, "Correct. Repeating the identical cover story and solution across all 4 items on one form creates severe within-student carryover (KC 9.1)."),
            ("b", "A 2x2 factorial DFA always requires between-subjects testing with 1 item per student.", False, "Within-student DFA works well when 4 distinct matched stories are rotated across 4 Latin-square forms."),
            ("c", "Four-question quizzes violate binomial variance rules unless expanded to 40 items.", False, "Short embedded DFAs are valid when stories are counterbalanced across forms across a cohort."),
            ("d", "Latin-square forms can only be used when factors have 3 or more levels each.", False, "A 4-cell (2x2) space maps directly onto a 4-story x 4-form Latin square."),
        ],
        "explanation": "To prevent stem carryover while keeping within-student precision, author 4 matched cover stories and rotate them across 4 Latin-square forms so each student sees each cell once on a distinct story (KC 9.1).",
    },
    {
        "activityId": "DFA-Q04A",
        "formId": "Form_A",
        "kcId": "KC1",
        "title": "Auditing a Fraction Subtraction 2x2 Cell Matrix",
        "stem": (
            "A 2x2 DFA crosses Denominators (Like vs. Unlike) with Regrouping/Borrowing (Not Needed vs. Needed):\n"
            "- Cell 00 (Like, No Borrow): 5 6/7 - 2 3/7\n"
            "- Cell 10 (Unlike, No Borrow): 5 3/4 - 2 1/2\n"
            "- Cell 01 (Like, Borrow): 5 2/7 - 2 5/7\n"
            "- Cell 11 (Unlike, Borrow): 5 4/5 - 2 2/3\n"
            "Why does Cell 11 fail to instantiate its intended factor combination?"
        ),
        "choices": [
            ("a", "Since 4/5 (12/15) exceeds 2/3 (10/15), Cell 11 requires no borrowing at all.", True, "Correct. 12/15 > 10/15 means subtraction proceeds without regrouping, accidentally duplicating Cell 10 (Unlike, No Borrow) (KC 9.1)."),
            ("b", "Denominators 5 and 3 are coprime primes rather than multiples like 4 and 2.", False, "Coprime denominators validly instantiate Unlike Denominators; the defect is that 4/5 > 2/3 avoids borrowing."),
            ("c", "Whole-number parts 5 and 2 match the other cells instead of varying randomly.", False, "Matching whole numbers (5 and 2) across cells is good experimental control, not a confound."),
            ("d", "Mixed numbers must be converted to decimals before testing fraction regrouping.", False, "Mixed-number notation is the target representation; Cell 11 simply needs a fraction pair like 5 1/5 - 2 2/3 where 3/15 < 10/15."),
        ],
        "explanation": "Every DFA cell must genuinely trigger its hypothesized cognitive process: for Borrowing to occur in Cell 11, the first fractional part must be smaller than the second (e.g., 5 1/5 - 2 2/3) (KC 9.1).",
    },
    {
        "activityId": "DFA-Q05A",
        "formId": "Form_A",
        "kcId": "KC1",
        "title": "Detecting Confounded Parentheses in Code Tracing",
        "stem": (
            "A CS DFA crosses Boolean Operator (AND vs. OR) with Negation Scope (No NOT vs. Leading NOT):\n"
            "- Cell 00: x > 3 and y < 8\n"
            "- Cell 10: x > 3 or y < 8\n"
            "- Cell 01: not (x > 3 and y < 8)\n"
            "- Cell 11: not x > 3 or y <= 8\n"
            "Which unintended change confounds Cell 11 relative to Cell 01 and Cell 10?"
        ),
        "choices": [
            ("a", "Cell 11 drops parentheses around the compound clause and alters < 8 to <= 8.", True, "Correct. Removing parentheses changes operator precedence (negating only x > 3 instead of the whole OR) and <= 8 alters boundary logic (KC 9.1)."),
            ("b", "Boolean OR expressions cannot be negated in Python without De Morgan's helper library.", False, "Python evaluates 'not (x > 3 or y < 8)' natively; dropping parentheses and changing < to <= is the confound."),
            ("c", "Variables x and y were reused across cells instead of renaming them a and b.", False, "Keeping variable names x and y constant across cells properly controls surface notation."),
            ("d", "Inequalities > and < test numeric comparison rather than string equality.", False, "All four cells use numeric inequalities; only Cell 11 broke precedence parentheses and strict <."),
        ],
        "explanation": "Cell 11 should be 'not (x > 3 or y < 8)' so Negation Scope (whole-clause De Morgan negation) and strict inequality remain identical to Cell 01 (KC 9.1).",
    },
    {
        "activityId": "DFA-Q06A",
        "formId": "Form_A",
        "kcId": "KC2",
        "title": "Distinguishing Additive Main Effects from an Interaction",
        "stem": (
            "A 2x2 DFA crossing Factor A (1-Step vs. 2-Step) and Factor B (Whole vs. Decimal) yields equal-sample error rates:\n"
            "- 1-Step, Whole: 12% error | 2-Step, Whole: 30% error\n"
            "- 1-Step, Decimal: 26% error | 2-Step, Decimal: 44% error\n"
            "What do the marginal main effects and interaction reveal?"
        ),
        "choices": [
            ("a", "Additive main effects of +18% (2-Step) and +14% (Decimal) with 0% interaction.", True, "Correct. 2-Step adds +18% in both rows (30-12=18; 44-26=18) and Decimal adds +14% in both columns, so interaction = 18 - 18 = 0% (KC 9.2)."),
            ("b", "A synergistic +32% interaction because Cell 11 (44%) is 32 points above Cell 00 (12%).", False, "44% - 12% = 32% is the sum of two independent main effects (18% + 14%), not a synergistic interaction."),
            ("c", "Only 2-Step matters (+32% main effect), whereas Decimal arithmetic has zero impact.", False, "Decimal raises errors by +14% across both columns ([26+44]/2 - [12+30]/2 = 35% - 21% = +14%)."),
            ("d", "A crossover interaction showing Decimals help on 1-Step tasks but hurt on 2-Step tasks.", False, "Decimals increase error by the exact same +14 percentage points at both step levels."),
        ],
        "explanation": "Interaction equals the difference of simple effects: (44 - 26) - (30 - 12) = 18 - 18 = 0%. High error in Cell 11 reflects two independent additive bottlenecks (KC 9.2).",
    },
    {
        "activityId": "DFA-Q07A",
        "formId": "Form_A",
        "kcId": "KC2",
        "title": "Selecting Targeted Instruction from a Symbolizing DFA",
        "stem": (
            "An algebra DFA crosses Expression Complexity (1-Op vs. 2-Op) with Vocabulary Glossary (Absent vs. Present):\n"
            "- 1-Op, No Glossary: 15% error | 2-Op, No Glossary: 49% error\n"
            "- 1-Op, Glossary: 13% error | 2-Op, Glossary: 47% error\n"
            "Which instructional redesign is best justified by this error table?"
        ),
        "choices": [
            ("a", "Practice substituting a 1-op expression like (80 - x) for u inside u / 5.", True, "Correct. Complexity has a +34% main effect while Glossary has -2% (0% interaction), pinpointing nested symbolic composition as the bottleneck (KC 9.2)."),
            ("b", "Expand the vocabulary glossary with illustrated definitions before 2-op problems.", False, "Glossary support moved error by just -2%, refuting reading vocabulary as the primary difficulty source."),
            ("c", "Remove 2-op expressions from the unit since 49% error indicates developmental unreadiness.", False, "A +34% difficulty jump identifies a teachable hidden KC (symbolic composition), not fixed unreadiness."),
            ("d", "Spend equal tutor time on 1-op vocabulary flashcards and 1-op arithmetic warmups.", False, "Learners already succeed at 85%-87% on 1-op items; practice should target 2-op symbolic composition."),
        ],
        "explanation": "Following Heffernan & Koedinger (1997), a +34% composition effect paired with a near-zero comprehension-aid effect calls for focused symbolic-substitution practice (KC 9.2).",
    },
    {
        "activityId": "DFA-Q08A",
        "formId": "Form_A",
        "kcId": "KC2",
        "title": "Diagnosing a Super-Additive Interaction in SQL Filtering",
        "stem": (
            "A SQL DFA crosses Join Type (INNER vs. LEFT JOIN) with Filter Presence (Unfiltered vs. Right-Table Filter):\n"
            "- INNER, Unfiltered: 10% error | LEFT, Unfiltered: 14% error\n"
            "- INNER, Filtered: 12% error | LEFT, Filtered: 58% error\n"
            "What is the interaction effect, and what instruction does it imply?"
        ),
        "choices": [
            ("a", "+42% interaction; train ON-clause vs. WHERE-clause filtering on LEFT JOINs.", True, "Correct. LEFT adds +4% unfiltered (14-10) vs. +46% filtered (58-12), a +42% interaction showing difficulty spikes specifically when filtering NULL-extended joins (KC 9.2)."),
            ("b", "+4% main effect of LEFT JOIN; assign basic unfiltered LEFT JOIN syntax drills.", False, "Unfiltered LEFT JOIN already has 86% accuracy (14% error); basic syntax drills miss why Filtered LEFT JOIN hits 58%."),
            ("c", "0% interaction; teach INNER JOIN WHERE filters and unfiltered LEFT JOINs separately.", False, "Separate sub-skills already have low error (12% and 14%); the +42% interaction requires practicing both factors together."),
            ("d", "+48% main effect of Filtering; drill single-table WHERE clauses without any JOINs.", False, "Filtering adds only +2% on INNER JOIN (12% vs. 10%); the bottleneck is the joint LEFT JOIN x Filter interaction."),
        ],
        "explanation": "When `(E11 - E01) - (E10 - E00) = (58 - 12) - (14 - 10) = +42%`, neither factor is hard alone; instruction must target the integrative KC where both co-occur (KC 9.2).",
    },
    {
        "activityId": "DFA-Q09A",
        "formId": "Form_A",
        "kcId": "KC2",
        "title": "Computing Marginal Main Effects When an Interaction Exists",
        "stem": (
            "A physics graph DFA crosses Representation (Equation vs. Graph) with Slope Sign (Positive vs. Negative):\n"
            "- Equation, Positive: 16% error | Graph, Positive: 20% error\n"
            "- Equation, Negative: 20% error | Graph, Negative: 52% error\n"
            "What is the overall marginal main effect of Graph vs. Equation across this 2x2 table?"
        ),
        "choices": [
            ("a", "+18 percentage points ([20% + 52%]/2 minus [16% + 20%]/2 = 36% - 18%).", True, "Correct. The marginal main effect averages Graph error across both slope levels (36%) minus Equation average (18%) = +18% (KC 9.2)."),
            ("b", "+4 percentage points, read directly from the baseline Positive row (20% - 16%).", False, "+4% is only the simple effect of Graph when Slope is Positive, ignoring the +32% jump when Slope is Negative."),
            ("c", "+36 percentage points, computed by subtracting Cell 00 from Cell 11 (52% - 16%).", False, "52% - 16% compares diagonal extremes where both Representation and Slope Sign change simultaneously."),
            ("d", "+28 percentage points, computed by subtracting simple effects (32% minus 4%).", False, "32% - 4% = +28% is the 2x2 interaction term (difference of simple effects), not the marginal main effect."),
        ],
        "explanation": "Marginal main effect of Factor A = mean(A=1) - mean(A=0) = (20+52)/2 - (16+20)/2 = 36% - 18% = +18%, distinct from simple effects (+4%, +32%) and interaction (+28%) (KC 9.2).",
    },
    {
        "activityId": "DFA-Q10A",
        "formId": "Form_A",
        "kcId": "KC2",
        "title": "Interpreting Crossover / Asymmetry Against Expert Intuition",
        "stem": (
            "Instructors predict word stories are harder than bare equations. Their 2x2 DFA finds:\n"
            "- Result-Unknown: Equation 8% error | Story 10% error\n"
            "- Start-Unknown: Equation 52% error | Story 24% error\n"
            "How should the team interpret these data and redesign algebra instruction?"
        ),
        "choices": [
            ("a", "Refute intuition: stories aid start-unknown reasoning; bridge informal steps to symbols.", True, "Correct. A -30% interaction ([24-52] - [10-8]) shows stories cut start-unknown errors in half; use inductive support from story solutions to formal equations (KC 9.2)."),
            ("b", "Discard the dataset because equations have fewer steps and cannot exceed story errors.", False, "Empirical CTA frequently overturns expert blind-spot assumptions; formal algebra syntax acts like a foreign language."),
            ("c", "Drill keyword translation ('more than' -> '+') before students solve story problems.", False, "Students already solve start-unknown stories far better (24% error) than equations (52%); formal symbol manipulation is the bottleneck."),
            ("d", "Focus practice on result-unknown stories since Story (10%) exceeded Equation (8%) there.", False, "Both result-unknown cells are near ceiling (90%-92% correct), whereas start-unknown equations fail 52% of the time."),
        ],
        "explanation": "Koedinger & Nathan (2004) showed grounded stories invoke informal quantitative reasoning on start-unknowns (24% vs. 52% error), motivating inductive-support instruction (KC 9.2).",
    },

    # ==================== FORM B (Post-Quiz Form B: 5 KC1 + 5 KC2) ====================
    {
        "activityId": "DFA-Q01B",
        "formId": "Form_B",
        "kcId": "KC1",
        "title": "Completing Cell 10 in a Rate Word-Problem DFA",
        "stem": (
            "A 2x2 DFA crosses Representation (Equation vs. Story) with Unknown Role (Result-Unknown vs. Rate-Unknown):\n"
            "- Cell 00 (Equation, Result-Unknown): Solve 12 * 3 + 15 = y\n"
            "- Cell 01 (Equation, Rate-Unknown): Solve 3r + 15 = 51\n"
            "- Cell 11 (Story, Rate-Unknown): Gym membership costs $15 signup plus 3 months; total paid is $51. Find monthly fee.\n"
            "Which prompt validly serves as Cell 10 (Story, Result-Unknown)?"
        ),
        "choices": [
            ("a", "Gym membership costs $15 signup plus $12/month for 3 months. Find total paid.", True, "Correct. This pairs Cell 11's exact Gym story context with Cell 00's result-unknown whole-number calculation 12 * 3 + 15 (KC 9.1)."),
            ("b", "Gym membership costs $12/month for m months plus $15, totaling $51. Find months m.", False, "Solving for months m makes the item input-unknown (51 - 15)/12 rather than result-unknown."),
            ("c", "Gym membership costs $15.75 signup plus $12.50/month for 3 months. Find total paid.", False, "Introducing decimals ($15.75, $12.50) confounds Story x Result-Unknown with decimal arithmetic."),
            ("d", "Multiply 12 by 3 and add 15 in your head without writing intermediate steps.", False, "This omits the Gym story context and adds a working-memory restriction absent from other cells."),
        ],
        "explanation": "Cell 10 (Story, Result-Unknown) must combine the Gym story wrapper from Cell 11 with the exact result-unknown whole-number values (12 * 3 + 15) from Cell 00 (KC 9.1).",
    },
    {
        "activityId": "DFA-Q02B",
        "formId": "Form_B",
        "kcId": "KC1",
        "title": "Auditing Distractor-Column Contrasts in Data Tables",
        "stem": (
            "A 2x2 DFA tests whether Irrelevant Categorical Columns (0 vs. 1) and Unsorted Rows (Sorted vs. Unsorted) "
            "hurt median calculation from a 7-row table. In Cell 11 (1 Categorical Column, Unsorted Rows), "
            "the designer increases table length to 16 rows so an even-count two-middle average is required. "
            "Why does this invalidate Cell 11?"
        ),
        "choices": [
            ("a", "Changing 7 rows to 16 rows adds an even-N midpoint-averaging step only in Cell 11.", True, "Correct. Odd-N (single middle value) vs. Even-N (averaging two middle values) is a major median difficulty factor confounded into Cell 11 (KC 9.1)."),
            ("b", "Medians cannot be defined mathematically when a table includes categorical columns.", False, "Medians apply to the target numeric column regardless of adjacent categorical label columns."),
            ("c", "Unsorted rows always force students to compute the mean instead of the median.", False, "Sorting is a legitimate median step being tested by Factor B; switching 7 to 16 rows is the confound."),
            ("d", "Seven-row tables are too small to display inside browser-based assessment items.", False, "Seven rows display cleanly and deliberately hold odd-N constant across Cells 00, 10, and 01."),
        ],
        "explanation": "All 4 cells must keep 7 rows (odd N) so Cell 11 tests only Categorical Distractor + Unsorted Rows without adding even-N midpoint averaging (KC 9.1).",
    },
    {
        "activityId": "DFA-Q03B",
        "formId": "Form_B",
        "kcId": "KC1",
        "title": "Structuring a 4-Story x 4-Form Latin Square",
        "stem": (
            "A researcher creates 4 matched stories (S1, S2, S3, S4), each instantiated in all 4 cells (00, 10, 01, 11) "
            "of a 2x2 DFA (16 items total). How should items be assigned across 4 quiz forms so each student takes 4 items "
            "with zero story repetition and unconfounded factor estimates?"
        ),
        "choices": [
            ("a", "Put one distinct cell (00, 10, 01, 11) paired with a distinct story on each form.", True, "Correct. A Latin square (e.g., Form 1: S1-00, S2-10, S3-01, S4-11; rotated across Forms 2-4) balances stories and cells within and across students (KC 9.1)."),
            ("b", "Put all four S1 cells on Form 1, all four S2 cells on Form 2, and so on.", False, "Giving each student 4 variants of the exact same story causes massive carryover across items 1 to 4."),
            ("c", "Assign S1 only to Cell 00, S2 only to Cell 10, S3 only to Cell 01, and S4 to Cell 11.", False, "Locking each story to a single cell confounds intrinsic story difficulty with the 2x2 factor levels."),
            ("d", "Put four Cell 00 items on Form 1, four Cell 10 items on Form 2, and so on.", False, "That turns the DFA purely between-forms without rotating stories or estimating within-student contrasts."),
        ],
        "explanation": "Latin-square sampling pairs each of the 4 cells with a different story per form and rotates pairings across forms so neither story difficulty nor repetition confounds cells (KC 9.1).",
    },
    {
        "activityId": "DFA-Q04B",
        "formId": "Form_B",
        "kcId": "KC1",
        "title": "Spotting an Operator-Precedence Confound in Physics",
        "stem": (
            "A physics DFA crosses Unit Conversion (SI Meters vs. Centimeters) with Formula Rearrangement "
            "(Solve for Force F = ma vs. Solve for Acceleration a = F/m):\n"
            "- Cell 00: m = 4 kg, a = 3 m/s^2; find F.\n"
            "- Cell 10: m = 4 kg, a = 300 cm/s^2; find F in N.\n"
            "- Cell 01: F = 12 N, m = 4 kg; find a.\n"
            "- Cell 11: Net force F_applied = 20 N against friction 8 N on a 4000 g block; find a in m/s^2.\n"
            "What confounds Cell 11?"
        ),
        "choices": [
            ("a", "Cell 11 adds two-force net subtraction (20 - 8) and switches mass to grams.", True, "Correct. Cells 00-01 give single net force and kg (with cm/s^2 as the unit factor in Cell 10), whereas Cell 11 adds friction subtraction and gram conversion (KC 9.1)."),
            ("b", "Newton's second law cannot be rearranged algebraically when force is measured in N.", False, "a = F/m is standard; the defect is introducing net-force vector subtraction and changing which unit is non-SI."),
            ("c", "Using F = 12 N in Cell 01 leaks the numeric product 4 * 3 from Cell 00 on other forms.", False, "Across Latin-square forms with distinct stems, matched numbers preserve arithmetic equivalence."),
            ("d", "Acceleration units m/s^2 contain an exponent, making all four cells nonlinear.", False, "m/s^2 is just a unit label; no squaring of numbers is required in F = ma."),
        ],
        "explanation": "To match Cell 10 (cm/s^2 vs. m/s^2) and Cell 01 (rearranged F/m), Cell 11 must hold single net force F = 12 N constant and vary only the target unit conversion (KC 9.1).",
    },
    {
        "activityId": "DFA-Q05B",
        "formId": "Form_B",
        "kcId": "KC1",
        "title": "Controlling Semantic Plausibility in Grammar DFAs",
        "stem": (
            "A reading DFA crosses Clause Type (Subject-Relative vs. Object-Relative) with Tense (Past vs. Future):\n"
            "- Cell 00: 'The chef that called the waiter baked the pie.'\n"
            "- Cell 10: 'The chef that the waiter called baked the pie.'\n"
            "- Cell 01: 'The chef that will call the waiter will bake the pie.'\n"
            "- Cell 11: 'The soup that the waiter stirred will cool.'\n"
            "Why is Cell 11 an invalid syntactic contrast?"
        ),
        "choices": [
            ("a", "Inanimate 'soup' lets students guess who stirred what without parsing word order.", True, "Correct. Cells 00-01 use reversible animate nouns (chef/waiter) requiring syntactic parsing, whereas 'soup' cannot stir a waiter, adding a semantic shortcut (KC 9.1)."),
            ("b", "English future tense 'will' cannot grammatically appear inside object-relative clauses.", False, "'The chef that the waiter will call will bake the pie' is grammatical and holds animacy and tense constant."),
            ("c", "Verbs 'baked' and 'stirred' both have one syllable in root form, causing rhyme bias.", False, "Syllable count is not the issue; replacing reversible animate nouns with inanimate 'soup' removes syntactic ambiguity."),
            ("d", "Subject-relative clauses are always longer in word count than object-relative clauses.", False, "Cells 00 and 10 have identical word counts (9 words each); Cell 11 shortened the sentence and changed animacy."),
        ],
        "explanation": "Syntactic DFAs must hold semantic reversibility constant across all 4 cells ('The chef that the waiter will call will bake the pie') so world knowledge does not mask grammar errors (KC 9.1).",
    },
    {
        "activityId": "DFA-Q06B",
        "formId": "Form_B",
        "kcId": "KC2",
        "title": "Calculating Exact Interaction Magnitude from Error Rates",
        "stem": (
            "A geometry DFA crosses Orientation (Standard Upright vs. Rotated 45 deg) with Triangle Type (Equilateral vs. Isosceles):\n"
            "- Upright, Equilateral: 8% error | Rotated, Equilateral: 10% error\n"
            "- Upright, Isosceles: 14% error | Rotated, Isosceles: 46% error\n"
            "What are the Orientation main effect and the 2x2 interaction (Difference of Differences)?"
        ),
        "choices": [
            ("a", "Orientation main effect = +17%; Interaction = +30% ([46 - 14] - [10 - 8]).", True, "Correct. Mean Rotated (28%) - Mean Upright (11%) = +17%, and rotation hurts Isosceles (+32%) far more than Equilateral (+2%), yielding a +30% interaction (KC 9.2)."),
            ("b", "Orientation main effect = +2%; Interaction = +38% ([46 - 8] diagonal difference).", False, "+2% is only the Equilateral simple effect, and 46% - 8% = 38% sums both factors plus interaction."),
            ("c", "Orientation main effect = +32%; Interaction = 0% because both rows increase.", False, "Both rows increase, but by very unequal amounts (+2% vs. +32%), which defines a +30% interaction."),
            ("d", "Orientation main effect = +11%; Interaction = +6% ([14 - 8] upright difference).", False, "14% - 8% = +6% is the simple effect of Isosceles when Upright, not the interaction."),
        ],
        "explanation": "Marginal Orientation effect = (10+46)/2 - (8+14)/2 = 28% - 11% = +17%. Interaction = (46 - 14) - (10 - 8) = 32% - 2% = +30% (KC 9.2).",
    },
    {
        "activityId": "DFA-Q07B",
        "formId": "Form_B",
        "kcId": "KC2",
        "title": "Diagnosing Zero-Effect Factors to Avoid Wasted Instruction",
        "stem": (
            "A chemistry stoichiometry DFA crosses Coefficient Ratio (1:1 vs. 2:3) with Numerical Format (Integers vs. Scientific Notation):\n"
            "- 1:1, Integers: 11% error | 2:3, Integers: 43% error\n"
            "- 1:1, Sci Notation: 13% error | 2:3, Sci Notation: 45% error\n"
            "A teacher proposes spending two days reviewing scientific-notation exponent rules. Evaluate this plan."
        ),
        "choices": [
            ("a", "Misaligned: Sci Notation adds +2% error while 2:3 mole ratios add +32% (0% interaction).", True, "Correct. Non-unit stoichiometric ratios (2:3) drive +32% error (44% vs. 12%) whereas scientific notation adds just +2%; target mole-ratio proportion setup (KC 9.2)."),
            ("b", "Well aligned: Cell 11 has 45% error, proving scientific notation blocks 2:3 problems.", False, "2:3 Integers already has 43% error without scientific notation, so scientific notation contributes only +2%."),
            ("c", "Partially aligned: +32% and +2% interact multiplicatively, requiring joint drills first.", False, "Interaction is (45 - 13) - (43 - 11) = 32% - 32% = 0%; scientific notation has almost no effect."),
            ("d", "Well aligned: fixing small +2% prerequisites automatically eliminates +32% ratio errors.", False, "Independent additive factors with a +2% vs. +32% split mean exponent drills leave the 43% ratio error untouched."),
        ],
        "explanation": "DFA prevents wasting instructional time on low-impact skills (+2% scientific notation) when non-1:1 mole-ratio mapping (+32% main effect) is the true bottleneck (KC 9.2).",
    },
    {
        "activityId": "DFA-Q08B",
        "formId": "Form_B",
        "kcId": "KC2",
        "title": "Sequencing Instruction for Two Independent Main Effects",
        "stem": (
            "A Python tracing DFA crosses Indexing (0-Based vs. Negative Slicing s[-2:]) with Loop Accumulator (Count vs. Nested Dict):\n"
            "- 0-Based, Count: 10% error | Negative Slice, Count: 32% error\n"
            "- 0-Based, Nested Dict: 34% error | Negative Slice, Nested Dict: 56% error\n"
            "How should a tutor sequence practice based on this table?"
        ),
        "choices": [
            ("a", "Practice negative slicing and nested dicts in focused isolation before combining them.", True, "Correct. Both factors show large purely additive main effects (+22% and +24%, 0% interaction: [56-34]-[32-10]=0%), supporting modular sub-skill mastery before Cell 11 (KC 9.2)."),
            ("b", "Skip isolated practice and assign only Cell 11 tasks since the interaction is +46%.", False, "56% - 10% = 46% is the sum of two independent main effects (22% + 24%); interaction is 0%, so Cell 11 overloads working memory."),
            ("c", "Teach only Nested Dicts because 34% exceeds 32%, proving slicing errors are random noise.", False, "A +22% main effect for Negative Slicing is substantial and just as real as the +24% Nested Dict effect."),
            ("d", "Practice only 0-Based Count loops until error drops from 10% to 0% before advancing.", False, "Cell 00 is already at 90% accuracy; learners need practice on the two unmastered KCs (+22% and +24%)."),
        ],
        "explanation": "When two difficulty factors have large additive main effects (+22%, +24%) and 0% interaction, cognitive load theory and KLI favor mastering each KC independently before combining them (KC 9.2).",
    },
    {
        "activityId": "DFA-Q09B",
        "formId": "Form_B",
        "kcId": "KC2",
        "title": "Spotting the Diagonal-Comparison Fallacy",
        "stem": (
            "In a 2x2 DFA crossing Diagram Labels (Integrated vs. Split-Attention Legend) and Step Count (2 vs. 4 Steps):\n"
            "- Integrated, 2 Steps: 15% error | Split Legend, 2 Steps: 19% error\n"
            "- Integrated, 4 Steps: 21% error | Split Legend, 4 Steps: 53% error\n"
            "An analyst reports: 'Split-Attention Legend has a +38% main effect (53% minus 15%).' What is wrong with this calculation?"
        ),
        "choices": [
            ("a", "53% - 15% conflates both factors; true Legend main effect is +18% with +28% interaction.", True, "Correct. Mean Split (36%) - Mean Integrated (18%) = +18% main effect, and (53-21) - (19-15) = 32 - 4 = +28% interaction as working memory overloads at 4 steps (KC 9.2)."),
            ("b", "Main effects must be computed by dividing Cell 11 by Cell 00 (53 / 15 = 3.53x).", False, "Linear ANOVA/DFA main effects compare marginal row and column means, not Cell 11 / Cell 00 ratios."),
            ("c", "The true Legend main effect is +4% because only the 2-Step baseline row is unconfounded.", False, "+4% is the simple effect at 2 Steps; the marginal main effect averages across both 2-Step (+4%) and 4-Step (+32%) rows (+18%)."),
            ("d", "Nothing is wrong; in a 2x2 table the main effect of A always equals Cell 11 minus Cell 00.", False, "Cell 11 - Cell 00 equals Main Effect A + Main Effect B (when additive), never Main Effect A alone."),
        ],
        "explanation": "Comparing Cell 11 (53%) to Cell 00 (15%) changes both Legend and Step Count at once. Marginal Legend effect = (19+53)/2 - (15+21)/2 = +18%, with a +28% cognitive-load interaction (KC 9.2).",
    },
    {
        "activityId": "DFA-Q10B",
        "formId": "Form_B",
        "kcId": "KC2",
        "title": "Translating Representation Interactions into Scaffolding",
        "stem": (
            "A probability DFA crosses Format (Conditional Percentages vs. Natural Frequencies per 1,000) with Event Rarity (Common 50% vs. Rare 2%):\n"
            "- Percentage, Common: 38% error | Frequency, Common: 18% error\n"
            "- Percentage, Rare: 78% error | Frequency, Rare: 22% error\n"
            "Which instructional strategy best leverages these 2x2 results?"
        ),
        "choices": [
            ("a", "Teach learners to convert percentage inputs into a 1,000-case frequency table first.", True, "Correct. Natural Frequencies yield a -38% main effect (20% vs. 58%) and a 36-point interaction rescuing Rare base-rate reasoning (78% -> 22%), ideal for representation bridging (KC 9.2)."),
            ("b", "Avoid rare-event problems in testing since Rare raises Percentage error by 40 points.", False, "Rare base rates are vital in real diagnostics, and Frequency representation cuts Rare errors from 78% down to 22%."),
            ("c", "Drill decimal division precision because 2% has more leading zeros than 50%.", False, "If decimal arithmetic were the sole issue, converting to 20 out of 1,000 would not slash error by 56 percentage points."),
            ("d", "Teach Bayes theorem using abstract P(A|B) symbols without numerical examples.", False, "Abstract conditional-probability symbols exacerbate base-rate neglect compared with concrete frequency sets."),
        ],
        "explanation": "When DFA reveals an intuitive anchor representation with low error (22% on Frequency Rare vs. 78% on Percentage Rare), progressive representation translation unlocks transfer (KC 9.2).",
    },
]
