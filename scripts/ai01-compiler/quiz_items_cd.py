"""
Forms C and D (20 audited 4-option scenario MCQs: DFA-Q01C..DFA-Q10C and DFA-Q01D..DFA-Q10D)
for Study AI 01 (CMU 05-823 Module 9: Quantitative CTA - Difficulty Factors Assessment).

Audited against MCQ-Quality-Coach (19-IWF + validate.py + learner feedback rules) and
Learning Engineer (LE) Agent Rubric v0.5.0 (A1-A5, S1-S5, IWF-01..19, FB-S1..S2, FB-M1..M3, PK-1):
- Strictly 5 KC1 (9.1) + 5 KC2 (9.2) items per 10-item form.
- Zero Flagged items on validate.py (#3, #4, #6, #9, #10, #11, #12, #14, #15, #16, #17, #19).
- Zero specialist STEM/syntax barriers (PK-1 / S4) while preserving counter-intuitive DFA rigor.
"""

QUIZ_ITEMS_CD = [
    # ==================== FORM C (Post-Quiz Form C: 5 KC1 + 5 KC2) ====================
    {
        "activityId": "DFA-Q01C",
        "formId": "Form_C",
        "kcId": "KC1",
        "title": "Synthesizing Cell 01 in a Two-Operation Symbolizing DFA",
        "stem": (
            "A 2x2 DFA crosses Operator Count (1-Op vs. 2-Op) with Number Type (Whole Dollars vs. Decimal Dollars):\n"
            "- Cell 00 (1-Op, Whole): 'Noah has $90 and spends k dollars. Write an expression for money left.'\n"
            "- Cell 10 (2-Op, Whole): 'Noah has $90, spends k dollars, and divides the rest among 5 envelopes.'\n"
            "- Cell 11 (2-Op, Decimal): 'Noah has $90.50, spends k dollars, and divides the rest among 5 envelopes.'\n"
            "Which prompt validly completes Cell 01 (1-Op, Decimal)?"
        ),
        "choices": [
            ("a", "Noah has $90.50 and spends k dollars. Write an expression for money left.", True, "Correct. Changing $90 to $90.50 matches Cell 11's decimal shift while keeping Cell 00's 1-op symbolic expression (90.50 - k) intact."),
            ("b", "Noah has $90.50 and spends $15.25. Calculate the exact dollar amount left.", False, "Not quite. Replacing unknown letter k with $15.25 removes algebraic symbolizing and turns Cell 01 into pure decimal subtraction."),
            ("c", "Noah has $90.50, earns $4.50, and spends k dollars. Write an expression for money left.", False, "Not quite. Adding an extra $4.50 earnings step turns Cell 01 into a 2-op expression instead of holding 1-op structure constant."),
            ("d", "Solve the decimal equation 90.50 - 5k = 40.50 to find the unknown value k.", False, "Not quite. Solving a start-unknown equation for k changes the task away from writing an open 1-op algebraic expression."),
        ],
        "explanation": "Cell 01 (1-Op, Decimal) must apply Cell 11's exact decimal shift ($90.50) to Cell 00's 1-op symbolic prompt (90.50 - k) (KC 9.1).",
    },
    {
        "activityId": "DFA-Q02C",
        "formId": "Form_C",
        "kcId": "KC1",
        "title": "Detecting a Sign-Reversal Confound in Motion Graphs",
        "stem": (
            "A motion DFA crosses Display (Formula vs. Velocity-Time Graph) with Speed Trend (Speeding Up vs. Slowing Down):\n"
            "- Cell 00: v(t) = 4 + 2t over 3 seconds (4 up to 10 m/s); find forward displacement.\n"
            "- Cell 10: Graph of v(t) from 4 m/s up to 10 m/s over 3 seconds; find forward displacement.\n"
            "- Cell 01: v(t) = 10 - 2t over 3 seconds (10 down to 4 m/s); find forward displacement.\n"
            "- Cell 11: Graph of v(t) from 4 m/s down to -2 m/s over 3 seconds; find forward displacement.\n"
            "Which unintended shift confounds Cell 11 relative to Cell 01?"
        ),
        "choices": [
            ("a", "Dropping below zero to -2 m/s adds reverse-direction subtraction in Cell 11.", True, "Correct. Cell 01 stays positive (10 down to 4 m/s), whereas dropping from 4 to -2 m/s crosses zero into backward motion and area subtraction."),
            ("b", "Plotting a slowing-down trend on a velocity graph requires a curved parabola.", False, "Not quite. Constant deceleration (-2 m/s each second) plots as a straight line from 10 m/s down to 4 m/s; dropping below zero to -2 m/s is the confound."),
            ("c", "Measuring over an odd 3-second span blocks calculating trapezoid graph area.", False, "Not quite. Trapezoid area ((10 + 4)/2 * 3 = 21 m) works cleanly over 3 seconds; crossing below zero into -2 m/s is what confounds Cell 11."),
            ("d", "Keeping m/s units in Cell 10 and Cell 11 mixes metric labels with algebra.", False, "Not quite. Holding m/s units constant across cells properly controls unit-conversion load; Cell 11 should plot 10 m/s down to 4 m/s."),
        ],
        "explanation": "Cell 11 must plot v(t) from 10 m/s down to 4 m/s over 3 seconds so velocity stays positive just like Cell 01, isolating Graph x Slowing Down cleanly (KC 9.1).",
    },
    {
        "activityId": "DFA-Q03C",
        "formId": "Form_C",
        "kcId": "KC1",
        "title": "Preventing Story-to-Cell Confounding on Single-Form Quizzes",
        "stem": (
            "To avoid repeating a scenario on a 4-item quiz, an instructor assigns 4 distinct scenarios on one fixed form: "
            "Cell 00 uses 'Baking Cookies', Cell 10 uses 'Satellite Orbit Decay', Cell 01 uses 'Walking Dogs', and Cell 11 uses 'Tax Brackets'. "
            "Each learner takes this identical form. What confound compromises the results?"
        ),
        "choices": [
            ("a", "Locking one scenario per cell confounds topic familiarity with the DFA factors.", True, "Correct. Pairing 'Satellite Orbit Decay' solely with Cell 10 makes it impossible to tell whether Cell 10 errors stem from Factor A or unfamiliar topic prose."),
            ("b", "Assigning a distinct scenario to each item creates numeric carryover across items.", False, "Not quite. Distinct cover scenarios prevent numeric carryover, yet locking one scenario to each cell confounds topic difficulty with factor levels."),
            ("c", "Mixing everyday scenarios with science topics prevents scoring binary accuracy.", False, "Not quite. Binary accuracy scores cleanly, though scenarios should match in reading familiarity and rotate across cells on 4 counterbalanced forms."),
            ("d", "Giving one fixed form increases random noise while keeping cell averages unbiased.", False, "Not quite. Pairing an unfamiliar 'Satellite Orbit Decay' scenario exclusively with Cell 10 systematically inflates Cell 10's error rate."),
        ],
        "explanation": "In a counterbalanced 4-form Latin-square DFA (KC 9.1), 4 matched scenarios rotate across forms so each scenario appears equally across Cells 00, 10, 01, and 11.",
    },
    {
        "activityId": "DFA-Q04C",
        "formId": "Form_C",
        "kcId": "KC1",
        "title": "Auditing an Aggregation Confound in Table Queries",
        "stem": (
            "A database DFA crosses Table Count (1 Table vs. 2 Joined Tables) with Row Sorting (Unsorted vs. Sorted High-to-Low by Price):\n"
            "- Cell 00: List book titles and prices.\n"
            "- Cell 10: List book titles, author names, and prices from joined Books and Authors tables.\n"
            "- Cell 01: List book titles and prices sorted high-to-low by price.\n"
            "- Cell 11: Group joined Books and Authors by author and sort authors by mean book price.\n"
            "Why does Cell 11 violate orthogonal 2x2 task design?"
        ),
        "choices": [
            ("a", "Introducing author grouping and mean-price calculation adds extra steps to Cell 11.", True, "Correct. Cells 00, 10, and 01 list individual book rows, whereas Cell 11 adds per-author grouping and mean calculation beyond joining and sorting."),
            ("b", "Sorting joined book rows by price is invalid without computing mean price first.", False, "Not quite. Listing individual joined book rows sorted high-to-low by price is valid and cleanly combines Cell 10 and Cell 01."),
            ("c", "Including author names in Cell 10 adds an extra output column compared with Cell 00.", False, "Not quite. Retrieving a linked column from the second table is part of the 2-Table Join factor; grouping and averaging in Cell 11 is the confound."),
            ("d", "Sorting high-to-low in Cell 01 reverses row order relative to unsorted Cell 00.", False, "Not quite. Sorting high-to-low is the intended Factor B manipulation in Cell 01; adding grouping and mean calculation in Cell 11 is the defect."),
        ],
        "explanation": "Cell 11 should list individual book titles, author names, and prices from the joined tables sorted high-to-low by price, with zero grouping or averaging (KC 9.1).",
    },
    {
        "activityId": "DFA-Q05C",
        "formId": "Form_C",
        "kcId": "KC1",
        "title": "Isolating Visual Aids from Number Format in Probability",
        "stem": (
            "A 2x2 DFA crosses Number Format (Percentages vs. Natural Counts) with Probability Target "
            "(Joint Overlap vs. Conditional Subset). In Cell 10 and Cell 11 (the two Natural Count cells), "
            "the author attaches a shaded Venn circle chart, while Cells 00 and 01 stay text-only. "
            "What validity flaw does this create?"
        ),
        "choices": [
            ("a", "Attaching the Venn circle chart confounds Number Format across the two rows.", True, "Correct. Because the Venn circle chart appears in Natural Count cells (10, 11) and is absent in Percentage cells (00, 01), format and visual aid co-vary completely."),
            ("b", "Attaching the chart shifts interaction across the two rows, leaving Number Format clean.", False, "Not quite. Attaching the Venn circle chart exclusively to Cells 10 and 11 directly biases the column average for Natural Counts (the Format main effect)."),
            ("c", "Using Venn circle charts depicts Joint Overlap while blocking Conditional Subsets.", False, "Not quite. Venn regions depict Joint Overlap and Conditional Subsets alike; bundling the chart solely into Natural Count cells is the confound."),
            ("d", "Reading Natural Count items requires Venn circle charts to define sample totals.", False, "Not quite. Text-only Natural Counts ('10 out of 1,000...') state sample totals directly in words, isolating format cleanly without visual charts."),
        ],
        "explanation": "When a visual aid appears exclusively in one factor's column (Cells 10 and 11), that factor's main effect is confounded; hold visual charts constant across all 4 cells (KC 9.1).",
    },
    {
        "activityId": "DFA-Q06C",
        "formId": "Form_C",
        "kcId": "KC2",
        "title": "Separating Dominant Main Effects from False Interactions",
        "stem": (
            "A budget DFA crosses Payment Timing (Prepaid vs. Billed-Later) with Span (Full Year vs. Partial-Year Proration):\n"
            "- Prepaid, Full Year: 9% error | Billed-Later, Full Year: 15% error\n"
            "- Prepaid, Proration: 37% error | Billed-Later, Proration: 43% error\n"
            "Which summary accurately reports the two main effects, interaction, and priority fix?"
        ),
        "choices": [
            ("a", "Billed-Later = +6%, Proration = +28%, Interaction = 0%; focus on proration timelines.", True, "Correct. Billed-Later adds +6% in each row (15-9; 43-37), Proration adds +28% in each column, and interaction = 6 - 6 = 0%, pointing to proration."),
            ("b", "Billed-Later = +34% (43% - 9%), Proration = +28%, Interaction = +6% boost.", False, "Not quite. 43% - 9% = +34% subtracts diagonal cells, summing Billed-Later (+6%) and Proration (+28%) rather than isolating Billed-Later."),
            ("c", "Billed-Later = +6%, Proration = +28%, Interaction = +22% (28% minus 6%).", False, "Not quite. Subtracting Main Effect A from Main Effect B (28% - 6%) does not measure interaction; interaction is (43 - 37) - (15 - 9) = 0%."),
            ("d", "Billed-Later = +29%, Proration = +40%, Interaction = +6%; split practice 50/50.", False, "Not quite. 29% and 40% are raw marginal means before subtracting baseline means (12% and 25%); Proration (+28%) outweighs Billed-Later (+6%) nearly 5-to-1."),
        ],
        "explanation": "Here (43 - 37) - (15 - 9) = 0% interaction, and Proration (+28% main effect) dwarfs Payment Timing (+6%), justifying focused month-span timeline practice (KC 9.2).",
    },
    {
        "activityId": "DFA-Q07C",
        "formId": "Form_C",
        "kcId": "KC2",
        "title": "Designing Instruction for a Double-Negative Sign Interaction",
        "stem": (
            "An algebra simplification DFA crosses Outside Sign ('+ (...)' vs. '- (...)') with Inside Sign ('3x + 4' vs. '3x - 4'):\n"
            "- +(3x + 4): 6% error | -(3x + 4): 14% error\n"
            "- +(3x - 4): 8% error | -(3x - 4): 54% error\n"
            "What do these error rates imply for cognitive diagnosis and tutor design?"
        ),
        "choices": [
            ("a", "+38% interaction; target distributing a leading minus across a subtracted inner term.", True, "Correct. Leading minus adds +8% on +(3x+4) vs. +46% on -(3x-4), a +38% interaction pinpointing the minus-times-minus sign flip (-(-4) = +4)."),
            ("b", "0% interaction; assign basic single-number addition drills on a number line.", False, "Not quite. Learners already succeed at 92% on +(3x - 4) and 86% on -(3x + 4); errors spike (+38% interaction) when distributing minus over '- 4'."),
            ("c", "+8% Outside-Minus main effect; skip parentheses-distribution feedback in the tutor.", False, "Not quite. +8% (14% - 6%) is only the top-row simple effect; Outside-Minus has a +27% marginal main effect ([14+54]/2 - [6+8]/2) and +38% interaction."),
            ("d", "+25% Inside-Minus main effect; practice +(3x - 4) items with a leading plus sign.", False, "Not quite. +(3x - 4) has just 8% error; practicing without a leading minus misses the joint -(3x - 4) sign-flip error driving the 54% spike."),
        ],
        "explanation": "Interaction = (54 - 8) - (14 - 6) = 46 - 8 = +38%. Learners write '-3x - 4' for '-(3x - 4)', calling for targeted sign-distribution feedback when both negatives co-occur (KC 9.2).",
    },
    {
        "activityId": "DFA-Q08C",
        "formId": "Form_C",
        "kcId": "KC2",
        "title": "Contrasting Simple Effects Against Marginal Main Effects",
        "stem": (
            "A data-literacy DFA crosses Chart Type (Bar Chart vs. Boxplot) with Question Type (Read Peak Value vs. Compare Middle-50% Spread):\n"
            "- Bar Chart, Read Peak: 8% error | Boxplot, Read Peak: 12% error\n"
            "- Bar Chart, Compare Spread: 20% error | Boxplot, Compare Spread: 56% error\n"
            "What is the Boxplot marginal main effect, and why is citing Row 1 (+4%) alone misleading?"
        ),
        "choices": [
            ("a", "+20% main effect; Row 1 (+4%) masks the +36% Boxplot jump on Compare Spread.", True, "Correct. Boxplot averages 34% vs. Bar Chart 14% (+20% main effect), with a +32% interaction (36% - 4%) showing learners misread Boxplot spread."),
            ("b", "+4% main effect; Row 2 is omitted from main effects when interactions exceed 20%.", False, "Not quite. Marginal main effects average across both rows ((4% + 36%)/2 = +20%), and Row 2 exposes the core Boxplot spread misconception."),
            ("c", "+48% main effect, from Boxplot Compare Spread (56%) minus Bar Chart Peak (8%).", False, "Not quite. 56% - 8% = +48% subtracts diagonal cells where Chart Type and Question Type change together; the Boxplot main effect is +20%."),
            ("d", "+36% main effect, obtained by selecting the larger of the two row differences.", False, "Not quite. +36% (56% - 20%) is the Compare Spread simple effect; the marginal main effect averages +4% and +36% to +20%."),
        ],
        "explanation": "Marginal Boxplot main effect = (12+56)/2 - (8+20)/2 = 34% - 14% = +20%, while the +32% interaction pinpoints interpreting box length on spread tasks (KC 9.2).",
    },
    {
        "activityId": "DFA-Q09C",
        "formId": "Form_C",
        "kcId": "KC2",
        "title": "Falsifying a Sentence-Length Hypothesis via DFA",
        "stem": (
            "Instructors suspect students miss multi-step word problems because of long sentences. "
            "A 2x2 DFA crosses Wordiness (Short 15 Words vs. Long 55 Words) with Step Linking (1 Formula vs. 2 Chained Formulas):\n"
            "- Short, 1 Formula: 14% error | Long, 1 Formula: 15% error\n"
            "- Short, 2 Chained: 48% error | Long, 2 Chained: 49% error\n"
            "What diagnosis and instructional design follow from this table?"
        ),
        "choices": [
            ("a", "Wordiness adds +1% while chaining adds +34% (0% interaction); scaffold intermediate subgoals.", True, "Correct. Long prose shifts error by +1% (32% vs. 31%) whereas 2-formula chaining adds +34% (48.5% vs. 14.5%), calling for intermediate subgoal prompts."),
            ("b", "Shorten sentences to 8 words so 2-formula chaining error falls below 20%.", False, "Not quite. Trimming 55 words down to 15 words reduced 2-formula error by just 1 point (49% to 48%), refuting sentence length as the bottleneck."),
            ("c", "Wordiness and chaining interact strongly because Cell 11 reaches 49% error.", False, "Not quite. Interaction equals (49 - 48) - (15 - 14) = 1% - 1% = 0%; wordiness adds only +1% regardless of formula count."),
            ("d", "Assign extra Short 1-Formula drills until 14% error drops to 2% before chaining.", False, "Not quite. Learners already solve 1-Formula problems at 85%-86% accuracy; the missing skill is linking an unrequested intermediate output across two formulas."),
        ],
        "explanation": "When DFA falsifies a reading-length hypothesis (+1% main effect, 0% interaction) in favor of a +34% subgoal-chaining effect, instruction should scaffold equation chaining (KC 9.2).",
    },
    {
        "activityId": "DFA-Q10C",
        "formId": "Form_C",
        "kcId": "KC2",
        "title": "Diagnosing a Crossover Interaction Between Strategies",
        "stem": (
            "A proportional-scaling DFA crosses Strategy Prompt ('Solve Your Own Way' vs. 'Write Formal Proportion a/b = c/d') "
            "with Scale Multiplier (Whole x3 vs. Decimal x2.5):\n"
            "- Own Way, Whole x3: 10% error | Formal Proportion, Whole x3: 28% error\n"
            "- Own Way, Decimal x2.5: 36% error | Formal Proportion, Decimal x2.5: 22% error\n"
            "What does this pattern imply for instruction?"
        ),
        "choices": [
            ("a", "Crossover (-32%): anchor formal setup in x3 intuition, then apply it on x2.5 tasks.", True, "Correct. Formal setup raises x3 error (+18%) via symbol slips yet cuts x2.5 error (-14%, interaction = -32%), motivating progressive formalization."),
            ("b", "Null effect (+2%): abandon formal proportions since column averages (25% vs. 23%) match.", False, "Not quite. The tiny +2% marginal difference ([28+22]/2 - [10+36]/2) hides a -32% crossover interaction where formal proportions rescue x2.5 tasks."),
            ("c", "Uniform penalty (+26%): Decimal x2.5 raises error equally under both strategy prompts.", False, "Not quite. Decimal x2.5 adds +26% under Own Way (36% vs. 10%) yet drops by -6% under Formal Proportion (22% vs. 28%), forming a crossover."),
            ("d", "Reversed match (+32%): require Formal Proportion on x3 and Own Way on x2.5 tasks.", False, "Not quite. That assigns each strategy to its higher-error condition (28% and 36%) instead of bridging from x3 intuition to formal x2.5 setup."),
        ],
        "explanation": "A near-zero marginal main effect (+2%) can hide a huge crossover interaction (-32%): informal scaling wins on x3 (10% vs. 28%), while formal proportions rescue x2.5 (22% vs. 36%) (KC 9.2).",
    },

    # ==================== FORM D (Post-Quiz Form D: 5 KC1 + 5 KC2) ====================
    {
        "activityId": "DFA-Q01D",
        "formId": "Form_D",
        "kcId": "KC1",
        "title": "Synthesizing Cell 11 in a Percent-Change DFA",
        "stem": (
            "A 2x2 DFA crosses Change Direction (Markup Increase vs. Discount Decrease) with Unknown Role "
            "(Final-Price Unknown vs. Starting-Price Unknown):\n"
            "- Cell 00 (Markup, Final Unknown): 'A $60 coat gets a 25% markup. Find the final price.'\n"
            "- Cell 10 (Discount, Final Unknown): 'A $60 coat gets a 25% discount. Find the final price.'\n"
            "- Cell 01 (Markup, Starting Unknown): 'After a 25% markup, a coat costs $75. Find the starting price.'\n"
            "Which prompt validly completes Cell 11 (Discount, Starting Unknown)?"
        ),
        "choices": [
            ("a", "After a 25% discount, a coat costs $45. Find the starting price.", True, "Correct. Using 25% discount and $45 (= $60 * 0.75) holds starting price ($60), rate (25%), and integer values constant while inverting the unknown."),
            ("b", "After a 25% discount and 8% tax, a coat costs $48.60. Find the starting price.", False, "Not quite. Bundling an extra 8% sales-tax step and decimals ($48.60) adds multi-step decimal factors absent from Cells 00, 10, and 01."),
            ("c", "A $60 coat is discounted down to $45. Find what percentage discount was taken.", False, "Not quite. Supplying $60 and $45 to ask for the percentage rate switches the task to rate-unknown rather than starting-price unknown."),
            ("d", "After a 33.3% discount, a coat costs $40. Find the starting price.", False, "Not quite. Changing 25% to repeating decimal 33.3% alters numerical complexity relative to the clean 25% quarter-fraction in Cells 00-01."),
        ],
        "explanation": "Cell 11 must invert Cell 10's exact $60 * (1 - 0.25) = $45 relationship to ask for the unknown starting price from $45 and 25% discount (KC 9.1).",
    },
    {
        "activityId": "DFA-Q02D",
        "formId": "Form_D",
        "kcId": "KC1",
        "title": "Auditing a Chart-Type Confound in Data Reading",
        "stem": (
            "A data-reading DFA crosses Display (Table vs. Bar Chart) with Operation (Read One Month vs. Subtract Two Months):\n"
            "- Cell 00 (Table, Read One): Read March sales ($40k) from a 4-month dollar table.\n"
            "- Cell 10 (Bar Chart, Read One): Read March sales ($40k) from a 4-month dollar bar chart.\n"
            "- Cell 01 (Table, Subtract Two): Subtract Jan ($25k) from March ($40k) in the dollar table.\n"
            "- Cell 11 (Bar Chart, Subtract Two): Subtract Jan from March using a pie chart of percentage shares of $160k annual sales.\n"
            "Why does Cell 11 break the 2x2 contrast?"
        ),
        "choices": [
            ("a", "Switching to a percentage pie chart adds percent-of-total multiplication in Cell 11.", True, "Correct. Cells 00, 10, and 01 show direct dollar amounts, whereas Cell 11 swaps the bar chart for a percentage pie chart requiring share * $160k multiplication."),
            ("b", "Subtracting Jan from March requires reading two values instead of one value.", False, "Not quite. Subtracting two months is the intended Factor B operation already matched in Cell 01; switching to a percentage pie chart is the confound."),
            ("c", "Using $40k and $25k across cells keeps the subtraction difference at $15k.", False, "Not quite. Keeping underlying numbers ($40k and $25k) matched across counterbalanced forms is proper experimental control."),
            ("d", "Displaying four months in Cell 10 requires converting bars into a percentage pie chart.", False, "Not quite. Both the 4-month table (Cell 00) and 4-month bar chart (Cell 10) show direct dollar amounts; Cell 11 alone swapped in a percentage pie chart."),
        ],
        "explanation": "Cell 11 must display the same 4-month dollar bar chart from Cell 10 and ask for March minus Jan, without introducing pie-chart percentage multiplication (KC 9.1).",
    },
    {
        "activityId": "DFA-Q03D",
        "formId": "Form_D",
        "kcId": "KC1",
        "title": "Counterbalancing Serial Item Position Across Timed Forms",
        "stem": (
            "A researcher rotates 4 scenarios (A, B, C, D) across 4 forms in a Latin square. "
            "However, on each form, Cell 00 sits at Item 1, Cell 10 at Item 2, Cell 01 at Item 3, "
            "and Cell 11 sits last at Item 4 on a strict 4-minute timed test. What confound persists?"
        ),
        "choices": [
            ("a", "Placing Cell 11 last on each form confounds factor difficulty with time pressure.", True, "Correct. Keeping Cell 11 at Item 4 across forms means fatigue or clock run-out inflates Cell 11 errors; rotate item positions across forms as well."),
            ("b", "Rotating scenarios A-D across forms already cancels out Item 4 clock run-out.", False, "Not quite. Scenario rotation balances cover-story difficulty across cells, yet Cell 11 still absorbs Item 4 time pressure on each form."),
            ("c", "Moving Cell 00 last to Item 4 on each form removes serial-position bias cleanly.", False, "Not quite. Locking any cell into Item 4 biases that cell; counterbalancing item order so each cell appears once at Items 1-4 neutralizes position effects."),
            ("d", "Using a 4-minute timer invalidates binary scoring even when order is rotated.", False, "Not quite. Timed assessments remain valid once both cover-scenario pairing and item serial order are counterbalanced across forms."),
        ],
        "explanation": "Rigorous form design counterbalances both scenario pairing and serial item order across forms so end-of-test fatigue or time pressure does not inflate Cell 11 errors (KC 9.1).",
    },
    {
        "activityId": "DFA-Q04D",
        "formId": "Form_D",
        "kcId": "KC1",
        "title": "Detecting Bundled Complexity in Step-Rule Tracing",
        "stem": (
            "A sequence-tracing DFA crosses Starting Value (Start = 0 vs. Start = 2) with Update Rule "
            "(Add Previous Term + 3 vs. Sum Previous Two Terms) evaluated at Step 3:\n"
            "- Cell 00: Term(0)=0; Term(n) = Term(n-1) + 3; find Term(3).\n"
            "- Cell 10: Term(0)=2; Term(n) = Term(n-1) + 3; find Term(3).\n"
            "- Cell 01: Term(0)=0, Term(1)=1; Term(n) = Term(n-1) + Term(n-2); find Term(3).\n"
            "- Cell 11: Term(0)=2, Term(1)=1; Term(n) = 2 * Term(n-1) - Term(n-2); find Term(5).\n"
            "Which unintended changes confound Cell 11?"
        ),
        "choices": [
            ("a", "Extending evaluation to Step 5 and changing addition into 2*Term(n-1) - Term(n-2).", True, "Correct. Jumping from Step 3 to Step 5 triples tracing steps, and multiplying by 2 then subtracting alters arithmetic relative to Cell 01."),
            ("b", "Supplying two starting terms (Term(0) and Term(1)) in Cell 01 and Cell 11.", False, "Not quite. Summing the previous two terms inherently requires two starting values, and Cell 01 and Cell 11 share that structure equally."),
            ("c", "Changing Term(0) from 0 to 2 so Cell 10 produces an odd output at Step 3.", False, "Not quite. Varying Starting Value between 0 and 2 is the intended Factor A manipulation; jumping to Step 5 and changing operators confounds Cell 11."),
            ("d", "Writing Term(n) notation instead of drawing a four-row spreadsheet column.", False, "Not quite. All four cells use identical Term(n) notation; Cell 11 simply needs Term(n) = Term(n-1) + Term(n-2) evaluated at Term(3)."),
        ],
        "explanation": "Cell 11 must hold evaluation depth Term(3) and update rule Term(n-1) + Term(n-2) identical to Cell 01, changing only Term(0) from 0 to 2 (KC 9.1).",
    },
    {
        "activityId": "DFA-Q05D",
        "formId": "Form_D",
        "kcId": "KC1",
        "title": "Preserving Arithmetic Equivalence in Rate-Time-Distance DFAs",
        "stem": (
            "A 2x2 DFA crosses Format (Bare Formula vs. Travel Story) with Unknown Quantity "
            "(Distance Unknown [Speed * Time = d] vs. Time Unknown [Speed * t = Distance]):\n"
            "- Cell 00 (Formula, Distance Unknown): Given 15 * 4 = d, find d.\n"
            "- Cell 10 (Story, Distance Unknown): Cycling at 15 km/h for 4 hours covers how many km?\n"
            "- Cell 01 (Formula, Time Unknown): Given 15 * t = 60, find t.\n"
            "Which prompt validly completes Cell 11 (Story, Time Unknown)?"
        ),
        "choices": [
            ("a", "Cycling at 15 km/h covers 60 km. Find the number of hours the ride took.", True, "Correct. Pairing the cycling story with 15 km/h and 60 km preserves exact numbers (15, 4, 60) while making hours t the unknown just like 15 * t = 60."),
            ("b", "Cycling for 4 hours covers 60 km. Find the cyclist's speed in km/h.", False, "Not quite. Supplying 4 hours and 60 km makes speed the unknown rather than matching Cell 01's time-unknown structure (15 * t = 60)."),
            ("c", "Cycling at 15 km/h for 240 minutes covers 60 km. Convert minutes to hours.", False, "Not quite. Giving 240 minutes eliminates the rate-inversion step and introduces unit conversion absent from Cells 00, 10, and 01."),
            ("d", "Cycling at 15.5 km/h covers 62 km against a headwind. Find hours ridden.", False, "Not quite. Changing 15 and 60 to decimal 15.5 and 62 alters numerical difficulty relative to the matched integer triple (15, 4, 60)."),
        ],
        "explanation": "Cell 11 (Story, Time Unknown) must pair Cell 10's cycling context with Cell 01's exact integer triple (15 * t = 60) asking for unknown hours t (KC 9.1).",
    },
    {
        "activityId": "DFA-Q06D",
        "formId": "Form_D",
        "kcId": "KC2",
        "title": "Computing Main Effect and Interaction in Inverse Operations",
        "stem": (
            "A 2x2 DFA crosses Notation (Direct Formula `8 * 4 = x` vs. Inverse Symbol `x / 8 = 4` or `32 / x = 4`) "
            "with Unknown Position (Result Isolated vs. Divisor Embedded), yielding equal-sample error rates:\n"
            "- Direct, Result Isolated: 12% error | Inverse Symbol, Result Isolated: 30% error\n"
            "- Direct, Divisor Embedded: 4% error | Inverse Symbol, Divisor Embedded: 54% error\n"
            "What are the Inverse-Symbol marginal main effect and the 2x2 interaction?"
        ),
        "choices": [
            ("a", "Inverse main effect = +34%; Interaction = +32% ([54 - 4] minus [30 - 12]).", True, "Correct. Inverse mean (42%) minus Direct mean (8%) = +34%, and the Inverse penalty jumps from +18% to +50%, giving a +32% interaction."),
            ("b", "Inverse main effect = +18%; Interaction = -8% since Row 2 drops on Direct.", False, "Not quite. +18% (30% - 12%) is only the Row 1 simple effect; Row 2 shows a +50% Inverse jump (54% - 4%), yielding a +32% interaction."),
            ("c", "Inverse main effect = +50%; Interaction = 0% since Inverse is harder on each row.", False, "Not quite. Being harder on both rows still produces a +32% interaction when the penalty nearly triples from +18% (Row 1) to +50% (Row 2)."),
            ("d", "Inverse main effect = +42%; Interaction = +24% ([54 - 30] column difference).", False, "Not quite. 42% is the Inverse column average before subtracting Direct's 8% average (+34%), and 54% - 30% is a within-column simple effect."),
        ],
        "explanation": "Inverse main effect = (30+54)/2 - (12+4)/2 = 42% - 8% = +34%. Interaction = (54 - 4) - (30 - 12) = 50% - 18% = +32%, pinpointing unknown-divisor inversion (KC 9.2).",
    },
    {
        "activityId": "DFA-Q07D",
        "formId": "Form_D",
        "kcId": "KC2",
        "title": "Targeting Instruction When One Factor Drives Errors",
        "stem": (
            "A fraction-division DFA crosses Framing (Bare Numbers vs. Recipe Context) with Divisor Type "
            "(Unit Fraction 1/4 vs. Multi-Part Fraction 3/4):\n"
            "- Bare Numbers, Divide by 1/4: 18% error | Recipe Context, Divide by 1/4: 16% error\n"
            "- Bare Numbers, Divide by 3/4: 50% error | Recipe Context, Divide by 3/4: 48% error\n"
            "Which instructional redesign aligns best with this error table?"
        ),
        "choices": [
            ("a", "Scaffold multi-part 3/4 divisor scaling (+32% main effect) rather than recipe reading (-2%).", True, "Correct. Dividing by 3/4 adds +32% error (49% vs. 17%) with 0% interaction while Recipe Context lowers error by -2%; target two-step 3/4 scaling."),
            ("b", "Strip Recipe Context from lessons because real-world units confuse fraction division.", False, "Not quite. Recipe Context lowered errors slightly (-2%: 16% vs. 18% and 48% vs. 50%), refuting story context as a source of difficulty."),
            ("c", "Drill Bare Numbers with 1/4 divisors until 18% error drops below 5% first.", False, "Not quite. Practicing 1/4 divisors alone leaves the +32% jump on multi-part 3/4 divisors (grouping fourths in sets of 3) unaddressed."),
            ("d", "Practice Recipe Context with multi-part 3/4 divisor items due to a +30% interaction.", False, "Not quite. Interaction equals (48 - 50) - (16 - 18) = (-2) - (-2) = 0%; the +32% 3/4 divisor bottleneck applies equally to Bare Numbers and Recipes."),
        ],
        "explanation": "Multi-part divisors (+32% main effect, 0% interaction) require coordinating fourths with groups of 3, whereas Recipe Context slightly helps (-2%) (KC 9.2).",
    },
    {
        "activityId": "DFA-Q08D",
        "formId": "Form_D",
        "kcId": "KC2",
        "title": "Recognizing Two Symmetrical Additive Bottlenecks",
        "stem": (
            "A margin-of-error DFA crosses Estimate Type (Sample Average vs. Sample Percent) with Multiplier Step "
            "(Multiplier Supplied vs. Table Lookup Required):\n"
            "- Sample Average, Multiplier Supplied: 14% error | Sample Percent, Multiplier Supplied: 34% error\n"
            "- Sample Average, Lookup Required: 36% error | Sample Percent, Lookup Required: 56% error\n"
            "What do the factor effects and interaction imply for practice design?"
        ),
        "choices": [
            ("a", "Additive effects (+20% Percent, +22% Lookup, 0% interaction); practice each skill modularly.", True, "Correct. Sample Percent adds +20% in each row and Lookup adds +22% in each column ((56-36)-(34-14) = 0%), supporting focused practice on each skill."),
            ("b", "Synergistic +42% interaction; combine practice since lookup effects change on percents.", False, "Not quite. Lookup adds +22% on Sample Average (36-14) and +22% on Sample Percent (56-34), so interaction is 0%; 56% - 14% = 42% sums two main effects."),
            ("c", "Single +20% Percent bottleneck; table lookup errors reflect random arithmetic slips.", False, "Not quite. Table Lookup adds +22% error across columns (slightly larger than Sample Percent's +20%), making Lookup an equally important target skill."),
            ("d", "Fixed lookup barrier; supply the multiplier on exams rather than teaching table lookup.", False, "Not quite. A +22% DFA jump identifies a concrete teachable sub-skill (reading two-sided confidence columns) ideal for targeted tutor feedback."),
        ],
        "explanation": "Purely additive main effects (+20% and +22%, 0% interaction) reveal two independent sub-skill bottlenecks that can each be practiced to mastery before combining (KC 9.2).",
    },
    {
        "activityId": "DFA-Q09D",
        "formId": "Form_D",
        "kcId": "KC2",
        "title": "Detecting Working-Memory Overload via Super-Additive Interaction",
        "stem": (
            "A mental-addition DFA crosses Tens Carrying (Zero Carry `23 + 14` vs. Carry Needed `27 + 18`) "
            "with Presentation (Written on Screen vs. Spoken Audio):\n"
            "- Written, Zero Carry: 5% error | Spoken Audio, Zero Carry: 9% error\n"
            "- Written, Carry Needed: 9% error | Spoken Audio, Carry Needed: 45% error\n"
            "Why is concluding 'Spoken Audio adds +4%' or 'Carry Needed adds +4%' incomplete?"
        ),
        "choices": [
            ("a", "Baseline simple effects are +4%, yet a +32% interaction spikes error when carry meets audio.", True, "Correct. Holding operands plus a carried ten without visual digits triggers a +32% interaction ([45-9]-[9-5] = 36-4), raising both marginal main effects to +20%."),
            ("b", "Each factor actually has a +40% marginal main effect because 45% minus 5% equals 40%.", False, "Not quite. 45% - 5% = 40% sums the two +20% marginal main effects ([9+45]/2 - [5+9]/2 = 20%); neither factor has a +40% main effect alone."),
            ("c", "Spoken Audio Carry errors stem from poor speaker volume rather than memory load.", False, "Not quite. Learners reach 91% accuracy (9% error) on Spoken Audio Zero Carry, ruling out audio audibility and pinpointing working-memory retention during carry."),
            ("d", "Written Carry (9% error) exceeds Written Zero Carry (5%), showing visual digits hurt.", False, "Not quite. Written display holds Carry error at 9% versus 45% on Spoken Audio, demonstrating how visual notation offloads working memory."),
        ],
        "explanation": "Reading only baseline simple effects (+4% and +4%) misses the +32% super-additive interaction in Cell 11 (45% error), where retaining digits + carry overloads working memory (KC 9.2).",
    },
    {
        "activityId": "DFA-Q10D",
        "formId": "Form_D",
        "kcId": "KC2",
        "title": "Updating Tutor Skill Models (Q-Matrices) from DFA Results",
        "stem": (
            "In a 2x2 DFA on linear equations, Factor A (Unknown on Right `14 = 2x + 4` vs. Left `2x + 4 = 14`) "
            "shows a +1% main effect, Factor B (Subtracted Term `14 - 2x = 4` vs. Added `2x + 4 = 14`) shows a +31% main effect, "
            "and interaction is +1%. How should the tutor's skill model (Q-matrix) treat these tasks?"
        ),
        "choices": [
            ("a", "Track Subtracted-Term equations as a separate skill while merging Unknown-on-Right.", True, "Correct. A +31% error jump justifies a distinct skill for detached minus signs (-2x), whereas +1% shows Unknown-on-Right transfers with no separate tracking."),
            ("b", "Split the four cells into four separate skills so each surface layout has its own bar.", False, "Not quite. Splitting +1% surface variants fragments learning curves and forces redundant practice on skills learners transfer automatically."),
            ("c", "Combine the four cells into one single skill since linear equations share one topic.", False, "Not quite. Merging a +31% bottleneck into easy positive equations awards premature mastery on 2x + 4 = 14 while 14 - 2x = 4 stays unmastered."),
            ("d", "Split Unknown-on-Right into a separate skill while merging Subtracted-Term items.", False, "Not quite. That tracks a +1% surface variant while hiding the +31% negative-coefficient bottleneck where learners actually need targeted practice."),
        ],
        "explanation": "In CMU's KLI/DataShop workflow (Baker, Corbett & Koedinger, 2007), large DFA main effects (+31%) split into distinct KCs, whereas near-zero surface factors (+1%) merge (KC 9.2).",
    },
]
