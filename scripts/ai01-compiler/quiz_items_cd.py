"""
Forms C and D (20 audited 4-option scenario MCQs: DFA-Q01C..DFA-Q10C and DFA-Q01D..DFA-Q10D)
for Study AI 01 (CMU 05-823 Module 9: Quantitative CTA - Difficulty Factors Assessment).

Strictly aligned to the 2 Focal KCs (5 items on KC1 + 5 items on KC2 per 10-item form):
- KC1 (9.1): Construct unconfounded 2x2 factorial DFA task contrasts
- KC2 (9.2): Diagnose main effects, interactions, and targeted instruction from 2x2 DFA error tables
"""

QUIZ_ITEMS_CD = [
    # ==================== FORM C (Post-Quiz Form C: 5 KC1 + 5 KC2) ====================
    {
        "activityId": "DFA-Q01C",
        "formId": "Form_C",
        "kcId": "KC1",
        "title": "Synthesizing Cell 01 in a Two-Operation Symbolizing DFA",
        "stem": (
            "A 2x2 DFA crosses Operator Count (1-Op vs. 2-Op) with Number Type (Integers vs. Decimals):\n"
            "- Cell 00 (1-Op, Integers): 'Noah has $90 and spends k dollars. Write an expression for money left.'\n"
            "- Cell 10 (2-Op, Integers): 'Noah has $90, spends k dollars, and divides the rest among 5 envelopes.'\n"
            "- Cell 11 (2-Op, Decimals): 'Noah has $90.50, spends k dollars, and divides the rest among 5 envelopes.'\n"
            "Which item validly completes Cell 01 (1-Op, Decimals)?"
        ),
        "choices": [
            ("a", "Noah has $90.50 and spends k dollars. Write an expression for money left.", True, "Correct. This changes $90 to $90.50 (matching Cell 11's decimal introduction) while preserving Cell 00's exact 1-op variable k structure (KC 9.1)."),
            ("b", "Noah has $90.50 and spends $15.25. Calculate the exact dollar amount left over.", False, "Replacing variable k with $15.25 eliminates algebraic symbolizing and turns Cell 01 into arithmetic."),
            ("c", "Noah has $90.50, earns $4.50, and spends k dollars. Write an expression for money left.", False, "Adding a second operation (+ $4.50) turns Cell 01 into a 2-op item, duplicating Cell 11's complexity."),
            ("d", "Solve the linear equation 90.50 - 5k = 40.50 for the unknown variable k.", False, "This switches the task from writing an open expression to solving a start-unknown equation."),
        ],
        "explanation": "Cell 01 (1-Op, Decimals) must apply the exact decimal shift ($90.50) from Cell 11 to Cell 00's 1-operation symbolic prompt (90.50 - k) (KC 9.1).",
    },
    {
        "activityId": "DFA-Q02C",
        "formId": "Form_C",
        "kcId": "KC1",
        "title": "Detecting a Sign-Reversal Confound in Kinematics Graphs",
        "stem": (
            "A physics DFA crosses Representation (Formula vs. Velocity-Time Graph) with Slope (Speeding Up vs. Slowing Down):\n"
            "- Cell 00: v(t) = 4 + 2t on [0, 3]; find net displacement.\n"
            "- Cell 10: Graph of v(t) from 4 m/s to 10 m/s on [0, 3]; find net displacement.\n"
            "- Cell 01: v(t) = 10 - 2t on [0, 3]; find net displacement.\n"
            "- Cell 11: Graph of v(t) from 4 m/s to -2 m/s on [0, 3]; find net displacement.\n"
            "What confounds Cell 11 relative to Cell 01?"
        ),
        "choices": [
            ("a", "Cell 11 crosses v = 0 into negative velocity, adding area-subtraction reversal.", True, "Correct. Cell 01 stays positive throughout (10 down to 4 m/s), whereas Cell 11 (4 to -2 m/s) crosses zero and reverses motion direction (KC 9.1)."),
            ("b", "Velocity-time graphs cannot depict negative slopes without curved parabolas.", False, "Constant negative acceleration (-2 m/s^2) is a straight line from 10 m/s down to 4 m/s on [0, 3]."),
            ("c", "Time interval [0, 3] has an odd duration, preventing trapezoid area calculation.", False, "Trapezoid area (10 + 4)/2 * 3 = 21 m works cleanly for any interval; crossing v = 0 is the confound."),
            ("d", "Using m/s in both graph cells confounds metric units with algebraic notation.", False, "Consistent SI units across cells properly hold unit-conversion load constant."),
        ],
        "explanation": "Cell 11 must plot v(t) from 10 m/s down to 4 m/s on [0, 3] so velocity stays positive just like Cell 01, isolating Graph x Negative Slope cleanly (KC 9.1).",
    },
    {
        "activityId": "DFA-Q03C",
        "formId": "Form_C",
        "kcId": "KC1",
        "title": "Preventing Story-to-Factor Confounding Across Forms",
        "stem": (
            "To avoid repeating a cover story on a 4-item DFA quiz, an instructor uses 4 different stories on a single form: "
            "Cell 00 uses 'Baking Cookies', Cell 10 uses 'Rocket Orbital Decay', Cell 01 uses 'Walking Dogs', and Cell 11 uses 'Tax Brackets'. "
            "Every student receives this exact single form. What is the flaw?"
        ),
        "choices": [
            ("a", "Each cell is locked to one story, confounding story familiarity with DFA factors.", True, "Correct. Without rotating stories across cells via multiple Latin-square forms, high error on Cell 10 could reflect unfamiliar 'Rocket Orbital Decay' prose rather than Factor A (KC 9.1)."),
            ("b", "Using four different cover stories still causes numerical carryover across items.", False, "Distinct cover stories prevent numerical carryover, but locking one story per cell confounds topic familiarity with factor levels."),
            ("c", "A 2x2 DFA requires every cover story to come from astronomy or physics.", False, "Everyday stories are fine when matched in reading level and rotated across all 4 cells across forms."),
            ("d", "Single-form administration inflates random variance without biasing cell means.", False, "Pairing 'Rocket Orbital Decay' exclusively with Cell 10 systematically biases Cell 10's mean error rate."),
        ],
        "explanation": "In a Latin-square DFA (KC 9.1), 4 matched stories are rotated across 4 forms so every story appears equally often in Cells 00, 10, 01, and 11 across the cohort.",
    },
    {
        "activityId": "DFA-Q04C",
        "formId": "Form_C",
        "kcId": "KC1",
        "title": "Auditing a SQL Aggregation Confound",
        "stem": (
            "A SQL DFA crosses Table Count (Single Table vs. Two-Table INNER JOIN) with Sorting (Unsorted vs. ORDER BY Price DESC):\n"
            "- Cell 00: SELECT title, price FROM books;\n"
            "- Cell 10: SELECT b.title, a.name, b.price FROM books b JOIN authors a ON b.aid = a.aid;\n"
            "- Cell 01: SELECT title, price FROM books ORDER BY price DESC;\n"
            "- Cell 11: SELECT a.name, AVG(b.price) FROM books b JOIN authors a ON b.aid = a.aid GROUP BY a.name ORDER BY AVG(b.price) DESC;\n"
            "Why does Cell 11 violate orthogonal DFA design?"
        ),
        "choices": [
            ("a", "Cell 11 introduces GROUP BY and AVG() aggregation absent from Cells 00, 10, and 01.", True, "Correct. Adding GROUP BY and AVG() inserts an aggregation KC into Cell 11 instead of simply appending ORDER BY b.price DESC to Cell 10 (KC 9.1)."),
            ("b", "SQL forbids combining INNER JOIN and ORDER BY without a GROUP BY clause.", False, "SELECT b.title, a.name, b.price ... JOIN ... ORDER BY b.price DESC is completely valid row-level SQL."),
            ("c", "Table aliases b and a in Cell 10 make column references shorter than Cell 00.", False, "Standard JOIN qualification is inherent to Factor A; adding GROUP BY and AVG() only in Cell 11 is the defect."),
            ("d", "Sorting DESC in Cell 01 reverses row order relative to unsorted Cell 00.", False, "Adding ORDER BY price DESC is the intended Factor B manipulation in Cell 01."),
        ],
        "explanation": "Cell 11 must combine Cell 10's exact row-level JOIN with Cell 01's ORDER BY b.price DESC without introducing GROUP BY or AVG() (KC 9.1).",
    },
    {
        "activityId": "DFA-Q05C",
        "formId": "Form_C",
        "kcId": "KC1",
        "title": "Isolating Visual Scaffold vs. Problem Format in Probability",
        "stem": (
            "A 2x2 DFA crosses Problem Format (Percentages vs. Natural Frequencies) with Question Target "
            "(Joint Probability vs. Conditional Probability). In Cell 10 and Cell 11 (both Natural Frequency cells), "
            "the designer also includes a color-coded Venn diagram, whereas Cells 00 and 01 are text-only. "
            "What threat does this create?"
        ),
        "choices": [
            ("a", "Format is completely confounded with the Venn diagram across both rows.", True, "Correct. Because Venn diagrams appear if and only if Natural Frequencies appear, the design cannot separate numerical format from visual diagramming (KC 9.1)."),
            ("b", "Only the interaction term is biased, while the Format main effect stays unbiased.", False, "Bundling the Venn diagram into both Frequency cells (10 and 11) directly biases the Format main effect itself."),
            ("c", "Venn diagrams only depict unions, making Conditional Probability impossible.", False, "Overlapping regions represent conditional subsets cleanly; bundling the diagram only with Frequencies is the confound."),
            ("d", "Natural frequencies must always be paired with diagrams to be mathematically valid.", False, "Text-only natural frequencies ('10 out of 1,000...') are standard and isolate numerical format without visual aids."),
        ],
        "explanation": "When an extra scaffold co-varies perfectly with one factor across Cells 10 and 11, that factor's main effect is confounded; hold diagrams constant (all text-only or all diagrammed) (KC 9.1).",
    },
    {
        "activityId": "DFA-Q06C",
        "formId": "Form_C",
        "kcId": "KC2",
        "title": "Identifying Purely Additive Effects vs. False Interactions",
        "stem": (
            "An accounting DFA crosses Timing (Deferral vs. Accrual) with Period (Full Year vs. Partial-Year Proration):\n"
            "- Deferral, Full Year: 9% error | Accrual, Full Year: 15% error\n"
            "- Deferral, Prorated: 37% error | Accrual, Prorated: 43% error\n"
            "Which statement accurately summarizes all three effects (Accrual, Proration, Interaction)?"
        ),
        "choices": [
            ("a", "Accrual = +6%, Proration = +28%, Interaction = 0%; prioritize proration timelines.", True, "Correct. Accrual adds +6% in both rows (15-9=6; 43-37=6), Proration adds +28% in both columns, and interaction = 6 - 6 = 0%, pointing to proration as the dominant bottleneck (KC 9.2)."),
            ("b", "Accrual = +34% (43% - 9%), Proration = +28%, Interaction = +6% synergistic boost.", False, "43% - 9% = 34% sums both main effects (6% + 28%) rather than isolating Accrual."),
            ("c", "Accrual = +6%, Proration = +28%, Interaction = +22% ([28% - 6%] difference).", False, "Subtracting Main Effect A from Main Effect B (28% - 6%) does not measure interaction; interaction is (43-37)-(15-9) = 0%."),
            ("d", "Both factors are equally hard since Cell 11 reaches nearly 50% error; split time 50/50.", False, "Proration (+28%) causes nearly five times as many errors as Accrual (+6%), warranting targeted proration practice."),
        ],
        "explanation": "Do not confuse `MainB - MainA` or `E11 - E00` with an interaction: here `(43 - 37) - (15 - 9) = 0%`, and Proration (+28%) dwarfs Accrual (+6%) (KC 9.2).",
    },
    {
        "activityId": "DFA-Q07C",
        "formId": "Form_C",
        "kcId": "KC2",
        "title": "Designing Instruction for a Negative-Sign Composition Trap",
        "stem": (
            "An algebra simplification DFA crosses Leading Operator (Plus '+ (3x - 4)' vs. Minus '- (3x - 4)') "
            "with Inner Sign (Plus '3x + 4' vs. Minus '3x - 4'):\n"
            "- +(3x + 4): 6% error | -(3x + 4): 14% error\n"
            "- +(3x - 4): 8% error | -(3x - 4): 54% error\n"
            "What do the numbers imply for cognitive modeling and tutor design?"
        ),
        "choices": [
            ("a", "+38% interaction; target distributing a leading minus across a subtracted inner term.", True, "Correct. Leading minus adds +8% on +(3x+4) vs. +46% on -(3x-4), a +38% interaction pinpointing the minus-times-minus sign-flip rule (-(-4) = +4) (KC 9.2)."),
            ("b", "0% interaction; students fail basic integer addition and need number-line drills.", False, "+(3x - 4) has only 8% error and -(3x + 4) has 14%, so errors spike specifically when two negatives interact (+38%)."),
            ("c", "+8% Leading-Minus main effect; students rarely err on parentheses distribution.", False, "+8% is only the top-row simple effect; the true Leading-Minus marginal main effect is +27% ([14+54]/2 - [6+8]/2)."),
            ("d", "+25% Inner-Minus main effect; drill 3x - 4 expressions with no leading minus sign.", False, "Without a leading minus, +(3x - 4) has 92% accuracy (8% error); practicing it alone misses the -(-4) sign-flip bug."),
        ],
        "explanation": "Interaction = (54 - 8) - (14 - 6) = 46 - 8 = +38%. Students write '-3x - 4' for '-(3x - 4)', revealing a specific buggy production rule requiring targeted sign-distribution feedback (KC 9.2).",
    },
    {
        "activityId": "DFA-Q08C",
        "formId": "Form_C",
        "kcId": "KC2",
        "title": "Evaluating Simple Effects vs. Marginal Main Effects",
        "stem": (
            "A statistics DFA crosses Graph Type (Bar Chart vs. Boxplot) with Task Level (Read Maximum vs. Compare Spread/IQR):\n"
            "- Bar Chart, Read Max: 8% error | Boxplot, Read Max: 12% error\n"
            "- Bar Chart, Compare Spread: 20% error | Boxplot, Compare Spread: 56% error\n"
            "What is the marginal main effect of Boxplot vs. Bar Chart, and why is reading only Row 1 misleading?"
        ),
        "choices": [
            ("a", "+20% main effect; Row 1 (+4%) hides the +36% boxplot gap on spread tasks.", True, "Correct. Boxplot mean (34%) - Bar mean (14%) = +20% main effect, driven by a +32% interaction (36% - 4%) because students misread narrower boxes as higher density or confuse box width with N (KC 9.2)."),
            ("b", "+4% main effect; Row 2 must be excluded whenever an interaction exceeds 20%.", False, "Marginal main effects average across all levels (+20%), and Row 2 reveals the critical boxplot-IQR misconception."),
            ("c", "+48% main effect, computed from Boxplot Spread (56%) minus Bar Max (8%).", False, "56% - 8% = 48% changes both Graph Type and Task Level diagonally."),
            ("d", "+36% main effect, because main effects always take the maximum row difference.", False, "+36% is the Row 2 simple effect; the marginal main effect averages +4% and +36% to get +20%."),
        ],
        "explanation": "Marginal Boxplot main effect = (12+56)/2 - (8+20)/2 = 34% - 14% = +20%, while the +32% interaction pinpoints interpreting IQR box length on spread comparisons (KC 9.2).",
    },
    {
        "activityId": "DFA-Q09C",
        "formId": "Form_C",
        "kcId": "KC2",
        "title": "Refuting a Reading-Load Hypothesis via DFA",
        "stem": (
            "Instructors suspect ESL physics students fail multi-step problems due to English sentence length. "
            "A 2x2 DFA crosses Sentence Length (Terse 15 words vs. Verbose 55 words) with Subgoal Count (1 Formula vs. 2 Chained Formulas):\n"
            "- Terse, 1 Formula: 14% error | Verbose, 1 Formula: 15% error\n"
            "- Terse, 2 Chained: 48% error | Verbose, 2 Chained: 49% error\n"
            "What conclusion and instructional action follow from these data?"
        ),
        "choices": [
            ("a", "Sentence length adds +1% while chaining adds +34%; scaffold intermediate subgoals.", True, "Correct. Verbosity has a +1% null effect (32% vs. 31%) and 0% interaction, whereas formula chaining adds +34% (48.5% vs. 14.5%), calling for explicit intermediate-variable subgoal prompts (KC 9.2)."),
            ("b", "Simplify English text further to <8 words so 2-formula error drops below 20%.", False, "Cutting 55 words to 15 words changed 2-formula error by only 1 point (49% to 48%), proving prose length is not the barrier."),
            ("c", "Sentence length and chaining interact strongly since Cell 11 reaches 49% error.", False, "Interaction = (49 - 48) - (15 - 14) = 1% - 1% = 0%; verbosity adds virtually nothing at either level."),
            ("d", "Drill 1-formula plug-and-chug calculations until Terse 1-Formula hits 0% error.", False, "Learners already pass 1-formula items at 85%-86%; the missing KC is linking an unrequested intermediate quantity across two equations."),
        ],
        "explanation": "When DFA falsifies a surface linguistic hypothesis (+1% main effect, 0% interaction) in favor of a +34% subgoal-chaining effect, instruction should scaffold backward/forward equation chaining (KC 9.2).",
    },
    {
        "activityId": "DFA-Q10C",
        "formId": "Form_C",
        "kcId": "KC2",
        "title": "Diagnosing Crossover Disadvantage of Premature Formalism",
        "stem": (
            "An introductory proportional-reasoning DFA crosses Method Prompt ('Solve any way' vs. 'Write formal proportion a/b = c/d first') "
            "with Ratio Type (Integer Scale x3 vs. Non-Integer Scale x2.5):\n"
            "- Solve Any Way, Integer x3: 10% error | Formal Proportion, Integer x3: 28% error\n"
            "- Solve Any Way, Non-Integer x2.5: 36% error | Formal Proportion, Non-Integer x2.5: 22% error\n"
            "What does this crossover interaction imply for instruction?"
        ),
        "choices": [
            ("a", "Informal scaling excels on x3, while formal proportions beat informal on x2.5 (-32% interaction).", True, "Correct. Formal rules hurt on easy x3 ratios (+18% error) due to setup bugs, but cut errors by -14% on non-integer x2.5 ratios (interaction = [22-36] - [28-10] = -32%); ground formal cross-multiplication in x3 intuition, then motivate it on non-integer ratios (KC 9.2)."),
            ("b", "Formal proportions have a +2% marginal main effect, so never teach a/b = c/d.", False, "The small +2% marginal main effect ([28+22]/2 - [10+36]/2 = 25% - 23%) masks a huge -32% crossover interaction where formal proportions win on non-integers."),
            ("c", "Non-integer ratios are always harder by +26% regardless of solution strategy.", False, "Non-integer ratios add +26% under informal strategies (36% vs. 10%) but actually have -6% lower error under formal proportions (22% vs. 28%)."),
            ("d", "Force formal proportions exclusively on x3 problems and ban them on x2.5 problems.", False, "That reverses the empirical data: formal setup helps precisely where informal unit-scaling breaks down (x2.5)."),
        ],
        "explanation": "A near-zero marginal main effect (+2%) can hide a strong crossover interaction (-32%): informal strategies win on integer multiples (10% vs. 28%), while formal proportions rescue non-integer ratios (22% vs. 36%) (KC 9.2).",
    },

    # ==================== FORM D (Post-Quiz Form D: 5 KC1 + 5 KC2) ====================
    {
        "activityId": "DFA-Q01D",
        "formId": "Form_D",
        "kcId": "KC1",
        "title": "Synthesizing Cell 11 in a Percent-Change DFA",
        "stem": (
            "A 2x2 DFA crosses Direction (Markup Increase vs. Discount Decrease) with Unknown Position "
            "(Final-Price Unknown vs. Original-Price Unknown):\n"
            "- Cell 00 (Markup, Final Unknown): 'A $60 coat is marked up 25%. Find the final price.'\n"
            "- Cell 10 (Discount, Final Unknown): 'A $60 coat is discounted 25%. Find the final price.'\n"
            "- Cell 01 (Markup, Original Unknown): 'After a 25% markup, a coat costs $75. Find the original price.'\n"
            "Which item validly completes Cell 11 (Discount, Original Unknown)?"
        ),
        "choices": [
            ("a", "After a 25% discount, a coat costs $45. Find the original price.", True, "Correct. Using 25% discount and $45 (= $60 * 0.75) holds original price ($60), percentage (25%), and whole-number arithmetic identical while reversing unknown position (KC 9.1)."),
            ("b", "After a 25% discount and 8% sales tax, a coat costs $48.60. Find original price.", False, "Adding an 8% sales-tax composition step and decimals confounds Cell 11."),
            ("c", "A $60 coat is discounted to $45. What percentage discount was applied?", False, "Asking for the percentage rate makes it rate-unknown rather than original-price unknown."),
            ("d", "After a 33.3% discount, a coat costs $40. Find the original price.", False, "Switching from 25% to repeating decimal 33.3% alters numerical complexity relative to the other three cells."),
        ],
        "explanation": "Cell 11 must invert Cell 10's exact $60 * (1 - 0.25) = $45 relationship to ask for the unknown original price from $45 and 25% discount (KC 9.1).",
    },
    {
        "activityId": "DFA-Q02D",
        "formId": "Form_D",
        "kcId": "KC1",
        "title": "Auditing a Confounded Chemistry Equilibrium DFA",
        "stem": (
            "A chemistry DFA crosses Stress Type (Add Reactant vs. Compress Volume) with Reaction Stoichiometry "
            "(Equal Gas Moles 1:1 vs. Unequal Gas Moles 1:3) to test Le Chatelier shift predictions. "
            "In Cell 11 (Compress Volume, Unequal Moles), the author also makes one reactant a solid S(s) instead of all gases. "
            "Why does this spoil Cell 11?"
        ),
        "choices": [
            ("a", "Adding a solid introduces heterogeneous phase-exclusion rules only in Cell 11.", True, "Correct. Excluding pure solids from gas-mole counts is a distinct high-error KC absent from the three all-gas cells (KC 9.1)."),
            ("b", "Volume compression never shifts equilibrium even when gas moles are unequal.", False, "Compression shifts toward fewer gas moles on unequal-mole reactions; adding a pure solid confounds phase rules with stoichiometry."),
            ("c", "Le Chatelier shifts are qualitative, whereas DFA applies only to numeric answers.", False, "DFA applies to any objectively scored task (selected-response or open-ended) when factor cells are unconfounded."),
            ("d", "Adding reactant in Cell 00 violates mass conservation in closed vessels.", False, "Injecting reactant at constant volume is standard; introducing a solid phase exclusively in Cell 11 is the flaw."),
        ],
        "explanation": "All 4 cells must stay homogeneous all-gas reactions (e.g., N2(g) + 3H2(g) <-> 2NH3(g)) so Cell 11 isolates Volume Compression x Unequal Gas Moles without solid-phase exclusion (KC 9.1).",
    },
    {
        "activityId": "DFA-Q03D",
        "formId": "Form_D",
        "kcId": "KC1",
        "title": "Balancing Item Order and Stories Across DFA Forms",
        "stem": (
            "A researcher builds a 4-form Latin-square DFA with 4 stories (A, B, C, D) and 4 cells (00, 10, 01, 11). "
            "However, on all 4 forms, Cell 00 is always Question 1, Cell 10 is Question 2, Cell 01 is Question 3, "
            "and hardest Cell 11 is always Question 4 at the end of a timed 5-minute quiz. What confound remains?"
        ),
        "choices": [
            ("a", "Serial position and end-of-quiz time pressure are confounded with Cell 11.", True, "Correct. Placing Cell 11 last on every form confounds factor difficulty with fatigue or running out of time; counterbalance serial order across forms too (KC 9.1)."),
            ("b", "Rotating stories across forms cancels out any time-pressure effect on Question 4.", False, "Rotating stories balances cover-story difficulty, not serial position if Cell 11 sits at Position 4 on all four forms."),
            ("c", "Putting easiest Cell 00 last is required so warmup effects boost Cell 11.", False, "Locking any cell to a fixed position biases it; rotating cell positions across forms neutralizes both warmup and fatigue."),
            ("d", "Timed quizzes cannot be used in online learning platforms.", False, "Timed or untimed quizzes work cleanly once both story pairing and item order are counterbalanced across forms."),
        ],
        "explanation": "Complete Latin-square form design counterbalances both cover-story pairing and serial item position across forms so fatigue/omission at the end of a quiz never inflates Cell 11 errors (KC 9.1).",
    },
    {
        "activityId": "DFA-Q04D",
        "formId": "Form_D",
        "kcId": "KC1",
        "title": "Detecting a Hidden Subgoal Shift in Recursion Tracing",
        "stem": (
            "A CS DFA crosses Base-Case Value (f(0) = 0 vs. f(0) = 2) with Recursive Call Count "
            "(Linear Single Call f(n-1) + 3 vs. Branching Two Calls f(n-1) + f(n-2)) evaluated at n = 3:\n"
            "- Cell 00: f(0)=0; f(n)=f(n-1)+3; find f(3).\n"
            "- Cell 10: f(0)=2; f(n)=f(n-1)+3; find f(3).\n"
            "- Cell 01: f(0)=0, f(1)=1; f(n)=f(n-1)+f(n-2); find f(3).\n"
            "- Cell 11: f(0)=2, f(1)=1; f(n)=2*f(n-1) - f(n-2); find f(5).\n"
            "Which confounds invalidate Cell 11?"
        ),
        "choices": [
            ("a", "Cell 11 changes recursion depth to n=5 and adds multiplication and subtraction.", True, "Correct. Raising n from 3 to 5 expands the call tree from 5 calls to 15 calls, and 2*f(n-1) - f(n-2) alters arithmetic operators relative to Cell 01 (KC 9.1)."),
            ("b", "Branching recursion f(n-1)+f(n-2) requires two base cases (f(0), f(1)) in Cells 01 and 11.", False, "Cells 01 and 11 share the two-base-case requirement for second-order recurrence; jumping to n=5 and 2*f(n-1)-f(n-2) is the Cell 11 confound."),
            ("c", "Setting f(0) = 2 in Cell 10 makes f(3) odd instead of divisible by 3.", False, "Testing non-zero base-case initialization (f(0)=2 vs. 0) is the intended Factor A manipulation."),
            ("d", "Recursive functions must use loop variables i and j to be traced on paper.", False, "Recursion uses call frames rather than i/j loops; Cell 11 simply needed f(0)=2, f(1)=1, f(n)=f(n-1)+f(n-2) at n=3."),
        ],
        "explanation": "Cell 11 must hold call depth n = 3 and recurrence rule f(n-1) + f(n-2) identical to Cell 01, changing only f(0) from 0 to 2 (KC 9.1).",
    },
    {
        "activityId": "DFA-Q05D",
        "formId": "Form_D",
        "kcId": "KC1",
        "title": "Preserving Arithmetic Equivalence in Logarithm DFAs",
        "stem": (
            "A precalculus DFA crosses Notation (Exponential 2^x = 8 vs. Logarithmic log_2(8) = x) with Unknown Position "
            "(Exponent-Unknown vs. Argument-Unknown):\n"
            "- Cell 00 (Exp, Exponent Unknown): Solve 2^x = 8\n"
            "- Cell 10 (Log, Exponent Unknown): Solve log_2(8) = x\n"
            "- Cell 01 (Exp, Argument Unknown): Solve 2^3 = x\n"
            "Which task validly completes Cell 11 (Log, Argument Unknown)?"
        ),
        "choices": [
            ("a", "Solve log_2(x) = 3 for x.", True, "Correct. log_2(x) = 3 uses logarithmic notation while making the argument x (= 2^3 = 8) the unknown, matching Cell 01's exact triple (2, 3, 8) (KC 9.1)."),
            ("b", "Solve log_x(8) = 3 for the base x.", False, "Putting x in the subscript tests base-unknown rather than argument-unknown."),
            ("c", "Solve log_2(x) = -3 for fractional x.", False, "Introducing a negative exponent (-3 -> 1/8) adds reciprocal-fraction difficulty absent from Cells 00, 10, and 01."),
            ("d", "Solve ln(x) + ln(2) = 3 using natural base e.", False, "Switching base 2 to e and adding log-sum rules confounds multiple new KCs into Cell 11."),
        ],
        "explanation": "In `2^3 = 8`, 2 is the base, 3 is the exponent, and 8 is the argument. Cell 01 asks `2^3 = x` (argument unknown), so Cell 11 must ask `log_2(x) = 3` (KC 9.1).",
    },
    {
        "activityId": "DFA-Q06D",
        "formId": "Form_D",
        "kcId": "KC2",
        "title": "Computing Main Effects and Interaction in Logarithm Solving",
        "stem": (
            "Using the clean 2x2 Logarithm DFA from above, student error rates (n=160 per cell) are:\n"
            "- Exp, Exponent Unknown (2^x = 8): 12% | Log, Exponent Unknown (log_2(8) = x): 30%\n"
            "- Exp, Argument Unknown (2^3 = x): 4% | Log, Argument Unknown (log_2(x) = 3): 54%\n"
            "What are the Log-Notation main effect and the Notation x Unknown interaction?"
        ),
        "choices": [
            ("a", "Log main effect = +34%; Interaction = +32% ([54 - 4] - [30 - 12] = 50 - 18).", True, "Correct. Mean Log (42%) - Mean Exp (8%) = +34%, and Log hurts far more when inverting log_2(x)=3 (+50%) than evaluating log_2(8)=x (+18%), yielding a +32% interaction (KC 9.2)."),
            ("b", "Log main effect = +18%; Interaction = -8% because Argument Unknown drops on Exp.", False, "+18% is only the Row 1 simple effect; Row 2 shows a +50% Log penalty, creating a large positive +32% interaction."),
            ("c", "Log main effect = +50%; Interaction = 0% because Log is harder in both rows.", False, "Being harder in both rows does not mean 0% interaction when the penalty nearly triples from +18% to +50% (+32% interaction)."),
            ("d", "Log main effect = +42%; Interaction = +24% ([54 - 30] column difference).", False, "42% is the Log marginal mean before subtracting Exp's 8% mean, and 54% - 30% is a simple effect of Unknown inside Log."),
        ],
        "explanation": "Log main effect = (30+54)/2 - (12+4)/2 = 42% - 8% = +34%. Interaction = (54 - 4) - (30 - 12) = 50% - 18% = +32%, pinpointing inverse rewriting of `log_b(x) = y` into `b^y = x` (KC 9.2).",
    },
    {
        "activityId": "DFA-Q07D",
        "formId": "Form_D",
        "kcId": "KC2",
        "title": "Targeting Instruction When Only One Factor Drives Errors",
        "stem": (
            "A fraction-division DFA crosses Problem Context (Bare Numbers vs. Cooking Story) with Divisor Type "
            "(Unit Fraction 1/4 vs. Non-Unit Fraction 3/4):\n"
            "- Bare, Divide by 1/4: 18% error | Story, Divide by 1/4: 16% error\n"
            "- Bare, Divide by 3/4: 50% error | Story, Divide by 3/4: 48% error\n"
            "Which instructional redesign aligns with this 2x2 table?"
        ),
        "choices": [
            ("a", "Focus on two-step non-unit fraction scaling (+32% effect), not story reading (-2%).", True, "Correct. Non-unit divisor 3/4 adds +32% error (49% vs. 17%) with 0% interaction, while stories are slightly easier (-2%); scaffold 'find how many 1/4s, then group by 3' -> multiply by 4/3 (KC 9.2)."),
            ("b", "Remove cooking stories because real-world measurement units confuse fraction division.", False, "Stories slightly lowered error (-2%: 16% vs. 18% and 48% vs. 50%), refuting story context as a difficulty source."),
            ("c", "Drill dividing by 1/4 on bare numbers until error drops from 18% to 5%.", False, "Mastering unit-fraction measurement alone leaves the +32% non-unit numerator grouping/invert-and-multiply gap unaddressed."),
            ("d", "Teach cooking stories and 3/4 divisors only together due to a +30% interaction.", False, "Interaction = (48 - 50) - (16 - 18) = (-2) - (-2) = 0%; the +32% divisor bottleneck applies equally to bare and story items."),
        ],
        "explanation": "Non-unit divisors (+32% main effect, 0% interaction) require coordinating partition size (fourths) with group size (3 fourths), whereas story context slightly helps (-2%) (KC 9.2).",
    },
    {
        "activityId": "DFA-Q08D",
        "formId": "Form_D",
        "kcId": "KC2",
        "title": "Recognizing Symmetrical Sub-Skill Bottlenecks",
        "stem": (
            "A statistics confidence-interval DFA crosses Parameter (Mean vs. Proportion) with Critical Value "
            "(Given z* = 1.96 vs. Must Look Up Confidence Level 90%):\n"
            "- Mean, Given z*: 14% error | Proportion, Given z*: 34% error\n"
            "- Mean, Look Up 90%: 36% error | Proportion, Look Up 90%: 56% error\n"
            "What do the main effects and interaction indicate for curriculum design?"
        ),
        "choices": [
            ("a", "Two independent main effects (+20% Proportion, +22% Lookup, 0% interaction); practice both KCs.", True, "Correct. Proportion SE sqrt(p(1-p)/n) adds +20% in both rows and tail-lookup adds +22% in both columns (interaction = [56-36]-[34-14] = 0%), warranting targeted drills on each sub-skill (KC 9.2)."),
            ("b", "A +42% interaction proving z* table lookup works differently for proportions than means.", False, "z* lookup adds +22% for Means (36-14) and the exact same +22% for Proportions (56-34), so interaction is 0%."),
            ("c", "Only Proportion formulas matter since 34% is more than double Mean's 14% baseline.", False, "Critical-value lookup adds +22% error (+2 points more than Proportion's +20%), so ignoring it leaves half the errors."),
            ("d", "Always supply z* = 1.96 on exams because lookup errors cannot be remediated.", False, "Confusing 90% central area with 0.90 cumulative one-tail area (vs. 0.95 -> 1.645) is a classic teachable KC."),
        ],
        "explanation": "Purely additive main effects (+20% and +22%, 0% interaction) show two separate component bottlenecks: computing `sqrt(p(1-p)/n)` and mapping central `1 - alpha` to two-tailed `1 - alpha/2` (KC 9.2).",
    },
    {
        "activityId": "DFA-Q09D",
        "formId": "Form_D",
        "kcId": "KC2",
        "title": "Detecting Subgoal Interference (Super-Additive Interaction)",
        "stem": (
            "A working-memory DFA in mental math crosses Multi-Digit Carry (No Carry 23 + 14 vs. Carry 27 + 18) "
            "with Presentation (Written Vertically vs. Spoken Audio Only):\n"
            "- Written, No Carry: 5% error | Audio, No Carry: 9% error\n"
            "- Written, Carry: 9% error | Audio, Carry: 45% error\n"
            "Why is concluding 'Audio adds only +4% error' or 'Carrying adds only +4% error' flawed?"
        ),
        "choices": [
            ("a", "Each simple effect is +4%, but a +32% interaction spikes error when carry meets audio.", True, "Correct. Holding intermediate tens-carry in working memory without paper triggers a +32% super-additive interaction ([45-9] - [9-5] = 36 - 4 = +32%); marginal main effects are +20% each (KC 9.2)."),
            ("b", "Both factors actually have +40% main effects since 45% minus 5% equals 40%.", False, "45% - 5% = 40% sums both marginal main effects (+20% + +20%) rather than giving either factor's main effect."),
            ("c", "Audio Carry errors reflect hearing loss rather than working-memory subgoal load.", False, "Audio No-Carry has 91% accuracy (9% error), ruling out basic hearing failure and isolating working-memory retention during carry."),
            ("d", "Written Carry (9%) is higher than Written No Carry (5%), proving paper hurts carrying.", False, "Paper keeps Carry error at 9% compared with 45% on Audio; offloading intermediate digits onto external notation prevents overload."),
        ],
        "explanation": "Inspecting only baseline simple effects (+4% and +4%) misses the +32% interaction in Cell 11 (45% error), where holding operands + carry digit simultaneously exceeds phonological working memory (KC 9.2).",
    },
    {
        "activityId": "DFA-Q10D",
        "formId": "Form_D",
        "kcId": "KC2",
        "title": "Connecting Empirical DFA Results to Production-Rule Q-Matrices",
        "stem": (
            "In a 2x2 DFA on solving linear equations, Factor A (Variable on Right: `14 = 2x + 4` vs. `2x + 4 = 14`) "
            "has a +1% main effect, Factor B (Negative Coefficient: `14 - 2x = 4` vs. `2x + 4 = 14`) has a +31% main effect, "
            "and the interaction is +1%. How should the tutor's KC model (Q-matrix) be updated?"
        ),
        "choices": [
            ("a", "Split Negative-Coefficient equations into a distinct KC; merge Variable-on-Right.", True, "Correct. A +31% difficulty jump shows Negative Coefficient requires a distinct unmastered production rule (detaching '-' with '-2x'), whereas +1% shows Variable-on-Right transfers seamlessly (KC 9.2)."),
            ("b", "Create four separate KCs (one per cell) so every surface variant is tracked alone.", False, "Splitting zero-effect surface variants (+1% Variable-on-Right) fragments DataShop learning curves and wastes practice time."),
            ("c", "Merge all four cells into one KC because linear equations share one algebra standard.", False, "Lumping a +31% bottleneck with easy equations causes premature mastery credit on positive items while negative items fail."),
            ("d", "Split Variable-on-Right into its own KC and drop Negative-Coefficient items.", False, "That splits a +1% non-factor while ignoring the +31% cognitive bottleneck students actually struggle to learn."),
        ],
        "explanation": "In CMU's KLI/DataShop workflow (Baker, Corbett & Koedinger, 2007), large DFA main effects (+31%) justify distinct KCs in the Q-matrix, while null factors (+1%) are merged as one KC (KC 9.2).",
    },
]
