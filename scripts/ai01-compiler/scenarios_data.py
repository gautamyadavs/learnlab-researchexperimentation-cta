"""
12 isomorphic two-flaw Quantitative CTA / Difficulty Factors Assessment (DFA) scenarios (P01..P12)
for Study AI 01 (CMU 05-823 Module 9: Quantitative CTA - Difficulty Factors Assessment).

Audited against Learning Engineer (LE) Agent Rubric v0.5.0 (O1-O7, I1, P1-P5, OE-01..11, FB-O1..O4, PK-1)
and Global KLI Fixed-Time KC Scope & Zero-Breadth-Confound Law:
- Targets EXACTLY 2 pure, homogeneous Knowledge Components (KC1 = 9.1, KC2 = 9.2) for the 20:00 arena.
- 100% of assessed KCs ({KC1, KC2}) are practiced starting in Scenario 1 (P01).
- Scenarios P02..P12 introduce ZERO new KCs; every scenario embeds 1 KC1 flaw + 1 KC2 flaw.
- Self-contained domain explanations eliminate unstated specialist prerequisites (PK-1 / S4), and
  rubricCriteria honor equivalent plain-language DFA explanations alongside technical terms (OE-09).
"""

OBJECTIVES = {
    "OBJ_ROOT": {
        "id": "OBJ_ROOT",
        "code": "M09",
        "title": "M09: Perform and interpret a Quantitative CTA Difficulty Factors Assessment (DFA)",
        "parentId": None,
    },
    "KC1": {
        "id": "KC1",
        "code": "9.1",
        "title": "9.1: Audit and construct unconfounded 2x2 factorial DFA task sets and counterbalanced forms",
        "parentId": "OBJ_ROOT",
    },
    "KC2": {
        "id": "KC2",
        "code": "9.2",
        "title": "9.2: Diagnose main effects, interactions, and bottleneck-targeted instruction from 2x2 DFA error tables",
        "parentId": "OBJ_ROOT",
    },
}

SCENARIOS = [
    {
        "activityId": "P01",
        "title": "Scenario 1: Story vs. Equation Algebra DFA",
        "domainBadge": "Algebra Problem Solving",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A curriculum team runs a 2x2 DFA crossing Representation (0 = Equation vs. 1 = Story) with Unknown Position "
            "(0 = Result-Unknown [answer isolated on right] vs. 1 = Start-Unknown [input x embedded in equation]):\n"
            "- Cell 00 (Equation, Result-Unknown): Solve 6 * 3 + 66 = x\n"
            "- Cell 10 (Story, Result-Unknown): Waiter Ted earns $6/hr plus $66 tips for 3 hours. Find total pay.\n"
            "- Cell 01 (Equation, Start-Unknown): Solve 6x + 66 = 84\n"
            "- Cell 11 (Story, Start-Unknown): Waiter Ted earns $6.50/hr plus $66.40 tips and makes $85.90 total. Find hours.\n\n"
            "After fixing Cell 11's numbers on a counterbalanced pilot (n=200), equal-sample error rates are:\n"
            "Equation Result-Unknown (E00): 10% | Story Result-Unknown (E10): 12%\n"
            "Equation Start-Unknown (E01): 54% | Story Start-Unknown (E11): 26%\n"
            "The team concludes: 'Story context makes algebra harder, so we should drill keyword-to-symbol story translation first.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Decimal arithmetic confounded into Cell 11",
                "requiredConcept": "Cell 11 introduces decimal numbers ($6.50, $66.40, $85.90) while Cells 00, 10, and 01 use whole numbers (6, 66, 84), confounding Story x Start-Unknown with decimal computation. Repair Cell 11 to use $6/hr, $66 tips, and $84 total.",
                "detectionKeywords": ["decimal", "6.50", "66.40", "85.90", "whole", "integer", "number", "cell 11", "confound"],
                "socraticQuestion": "Compare the numbers in Cell 11 ($6.50, $66.40, $85.90) against Cells 00, 10, and 01 (6, 66, 84): what extra difficulty factor slipped into Cell 11?",
                "conciseDiagnosis": "Cell 11 switches from whole numbers (6, 66, 84) to decimals ($6.50, $66.40, $85.90), confounding Story x Start-Unknown with decimal arithmetic.",
            },
            {
                "kcId": "KC2",
                "flawName": "Missed -30% Representation x Unknown interaction and inverted instructional target",
                "requiredConcept": "Start-Unknown has a +29% main effect (40% vs 11%), Story has a -13% main effect (19% vs 32%), and the -30% interaction ([26-54] - [12-10]) shows formal Start-Unknown Equations have HIGHER error (54%) than Stories (26%); instruction should bridge informal story reasoning into formal symbolic equation solving (inductive support) rather than drilling story-keyword translation.",
                "detectionKeywords": ["54", "26", "easier", "lower", "equation", "symbol", "interact", "start-unknown", "informal", "inductive", "formal", "29", "30"],
                "socraticQuestion": "Check the Start-Unknown row closely (Equation 54% error vs. Story 26% error): which representation actually caused more errors, and what bottleneck should instruction target?",
                "conciseDiagnosis": "Start-Unknown drives a +29% main effect and interacts with Representation (-30%): Equation (54% error) is much harder than Story (26%), so instruction should scaffold formal equation solving from grounded story reasoning.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 1)",
            "flaw1Fix": "Repair Cell 11 Contrast (KC 9.1): Keep exact whole numbers matched to Cell 01 ('Waiter Ted earns $6/hr plus $66 in tips and makes $84 total. How many hours did Ted work?') so only Representation and Unknown Position vary.",
            "flaw2Fix": "Diagnose Table & Target Bottleneck (KC 9.2): Unknown Position main effect = +29% ([54+26]/2 - [10+12]/2 = 40% - 11%), Story main effect = -13% (19% - 32%), and Interaction = (26 - 54) - (12 - 10) = -30%. Formal equations (54%), not stories (26%), are the bottleneck; use inductive support (solve concrete story first, then connect steps to 6x + 66 = 84).",
            "cleanDesignProtocol": "Match whole-number structure (6, 66, 84) across all four 2x2 cells on counterbalanced Latin-square forms, and sequence instruction from grounded story reasoning into formal start-unknown equation manipulation.",
        },
    },
    {
        "activityId": "P02",
        "title": "Scenario 2: Two-Operation Symbolizing & Hints DFA",
        "domainBadge": "Algebra Symbolization",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "Researchers test why learners struggle to write algebraic expressions from word problems using a 2x2 DFA crossing "
            "Operator Count (0 = 1-Op vs. 1 = 2-Op Composition) with Reading Hint (0 = No Hint vs. 1 = Comprehension Hint):\n"
            "- Cell 00 (1-Op, No Hint): 'Ann has $72 and spends m dollars. Write an expression for money left.'\n"
            "- Cell 10 (2-Op, No Hint): 'Ann has $72, spends m dollars, and splits the rest equally among 4 jars. Write jar amount.'\n"
            "- Cell 01 (1-Op, Hint): Same as Cell 00 + hint restating how spending reduces $72.\n"
            "- Cell 11 (2-Op, Hint): 'Ann has $72, spends $12, and splits the rest equally among 4 jars. Calculate jar amount.' + hint.\n\n"
            "After repairing Cell 11 to preserve variable m, equal-sample error rates are:\n"
            "1-Op No Hint (E00): 14% | 2-Op No Hint (E10): 48%\n"
            "1-Op Hint (E01): 12% | 2-Op Hint (E11): 46%\n"
            "The team concludes: 'Both factors drive errors, so we should add longer reading-comprehension glossaries to 2-op problems.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Replaced algebraic variable m with constant $12 in Cell 11",
                "requiredConcept": "Cell 11 replaces variable m with concrete constant $12 ('Calculate jar amount'), eliminating algebraic symbolization and turning the cell into pure arithmetic. Repair Cell 11 to keep 'spends m dollars' and ask for an expression.",
                "detectionKeywords": ["12", "variable", "m", "constant", "arithmetic", "calculat", "expression", "symbol", "cell 11", "confound"],
                "socraticQuestion": "Look at Cell 11 ('spends $12... Calculate jar amount') versus Cell 10 ('spends m dollars... Write jar amount'): what happened to the algebraic variable m?",
                "conciseDiagnosis": "Cell 11 replaces variable m with concrete $12 and asks for arithmetic instead of an algebraic expression, removing the target symbolizing skill.",
            },
            {
                "kcId": "KC2",
                "flawName": "Ignored +34% composition main effect vs. -2% reading-hint null effect",
                "requiredConcept": "2-Op Composition adds +34% error (47% vs 13%) while Comprehension Hints change error by only -2% (29% vs 31%) with 0% interaction ([46-48] - [12-14] = 0%); instruction must target composing/substituting nested 2-op expressions like (72 - m)/4 rather than reading glossaries.",
                "detectionKeywords": ["34", "composition", "2-op", "two", "hint", "2%", "negligible", "no effect", "substitut", "parenthes", "combine", "nested"],
                "socraticQuestion": "Compare the marginal error jump for 2-Op vs. 1-Op (47% vs. 13%) against Hint vs. No Hint (29% vs. 31%): is reading comprehension really the bottleneck?",
                "conciseDiagnosis": "2-Op composition drives a +34% main effect while reading hints change error by just -2% (0% interaction); instruction should drill symbolic substitution such as replacing w with (72 - m) in w/4.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 2)",
            "flaw1Fix": "Preserve Algebraic Variable in Cell 11 (KC 9.1): Keep 'spends m dollars... Write an expression for the amount in each jar' identical to Cell 10, adding only the comprehension hint.",
            "flaw2Fix": "Target Symbolic Composition, Not Reading (KC 9.2): 2-Op main effect = +34% ([48+46]/2 - [14+12]/2 = 47% - 13%), Hint main effect = -2% (29% - 31%), Interaction = (46 - 12) - (48 - 14) = 0%. Replace reading glossaries with focused symbolic-substitution practice ('Substitute 72 - m for w in w/4').",
            "cleanDesignProtocol": "Hold variable m constant across all four cells and dedicate tutor practice to composing nested two-operation expressions like (72 - m)/4.",
        },
    },
    {
        "activityId": "P03",
        "title": "Scenario 3: Scatterplot Distractor Variables DFA",
        "domainBadge": "Data Visualization",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A statistics team designs a 2x2 DFA crossing Nominal Text Distractor Column (0 = Absent vs. 1 = Present, e.g., Store Name) "
            "with Extra Numeric Distractor Column (0 = Absent vs. 1 = Present) when students choose two numeric variables to plot on a scatterplot:\n"
            "- All 4 cells use the exact same 'Campus Coffee Shop' data table and appear back-to-back as Questions 1-4 on every student's quiz.\n\n"
            "When re-run on counterbalanced 4-story forms, equal-sample scatterplot error rates are:\n"
            "No Nominal, No Extra Numeric (E00): 12% | Nominal Present, No Extra Numeric (E10): 40%\n"
            "No Nominal, Extra Numeric Present (E01): 14% | Nominal Present, Extra Numeric Present (E11): 42%\n"
            "The team concludes: 'Because Cell 11 reaches 42% error vs. 12% in Cell 00, Nominal and Extra Numeric distractors strongly interact, so we must teach multi-column correlation formulas.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Same cover dataset repeated 4 times on one form without Latin-square counterbalancing",
                "requiredConcept": "Giving every student all 4 cells of the identical 'Campus Coffee Shop' dataset back-to-back on one quiz causes solution carryover; instead, pair 4 matched cover datasets with the 4 cells across 4 counterbalanced Latin-square forms.",
                "detectionKeywords": ["same", "coffee", "all 4", "back-to-back", "latin", "counterbalanc", "form", "carryover", "repeat", "memory", "dataset"],
                "socraticQuestion": "If one student solves all four 'Campus Coffee Shop' scatterplot variants in a row on the same quiz page, how will earlier items contaminate later cells?",
                "conciseDiagnosis": "Putting all 4 variants of the 'Campus Coffee Shop' dataset on one student's quiz causes carryover; rotate 4 matched datasets across 4 counterbalanced Latin-square forms.",
            },
            {
                "kcId": "KC2",
                "flawName": "Confused single +28% Nominal main effect with a two-factor interaction (0%)",
                "requiredConcept": "Nominal Text Distractor has a +28% main effect (41% vs 13%), Extra Numeric Distractor adds only +2% (28% vs 26%), and the interaction is 0% ([42-14] - [40-12] = 28 - 28 = 0%); instruction should target rejecting categorical/text columns when selecting quantitative scatterplot axes, not correlation formulas.",
                "detectionKeywords": ["28", "0%", "zero", "no interaction", "additive", "nominal", "categorical", "text", "2%", "axis", "axes"],
                "socraticQuestion": "Compute the Nominal-distractor jump when Extra Numeric is absent (40% - 12%) versus present (42% - 14%): is there any interaction, and which column type drives errors?",
                "conciseDiagnosis": "Interaction is 0% (28% vs. 28%): Nominal text distractors drive a +28% main effect while Extra Numeric distractors add +2%. Target distinguishing categorical labels from quantitative scatterplot axes.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 3)",
            "flaw1Fix": "Counterbalance Datasets via Latin Square (KC 9.1): Author 4 matched datasets (Coffee, Bike Share, Weather, Library) and rotate them across 4 forms (including item order) so each student sees each DFA cell once on a distinct dataset.",
            "flaw2Fix": "Separate Main Effects from Interaction (KC 9.2): Nominal main effect = +28% (41% - 13%), Extra Numeric = +2% (28% - 26%), Interaction = (42 - 14) - (40 - 12) = 0%. Provide targeted practice and immediate feedback on excluding categorical text columns from quantitative scatterplot axes.",
            "cleanDesignProtocol": "Assign 4 matched datasets across 4 counterbalanced Latin-square forms and focus tutor practice on filtering out categorical columns during axis selection.",
        },
    },
    {
        "activityId": "P04",
        "title": "Scenario 4: Loop Boundary & Nesting Tracing DFA",
        "domainBadge": "Introductory Programming",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A programming team builds a 2x2 step-tracing DFA crossing Loop Stop Rule (0 = Inclusive 'stop at 3' vs. 1 = Exclusive 'stop before 3') "
            "with Loop Depth (0 = Single Loop vs. 1 = Nested Outer-and-Inner Loop):\n"
            "- Cell 00 (Inclusive, Single): Count steps for i from 0 through 2 inclusive (3 iterations).\n"
            "- Cell 10 (Exclusive, Single): Count steps for i from 0 stopping before 3 (3 iterations).\n"
            "- Cell 01 (Inclusive, Nested): Count pairs for i in 0..2 inclusive and j in 0..2 inclusive (9 pairs).\n"
            "- Cell 11 (Exclusive, Nested): Count pairs for i stopping before 3 and j stopping before i, exiting early if j is even.\n\n"
            "After repairing Cell 11 to match the 3x3 loop body with no early exit, equal-sample error rates are:\n"
            "Inclusive Single (E00): 15% | Exclusive Single (E10): 33%\n"
            "Inclusive Nested (E01): 35% | Exclusive Nested (E11): 53%\n"
            "The team concludes: 'The 53% error in Cell 11 proves Exclusive bounds and Nesting interact multiplicatively, so beginners should skip single-loop drills and practice only nested loops.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Dependent inner limit (before i) and early-exit rule confounded into Cell 11",
                "requiredConcept": "Cell 11 changes the fixed inner bound (3 steps) to a variable bound ('stopping before i') and adds an early-exit 'if j is even' rule absent from Cells 00, 10, and 01. Repair Cell 11 to use fixed 'i stopping before 3 and j stopping before 3' with no early exit.",
                "detectionKeywords": ["before i", "range(i)", "early", "exit", "break", "even", "dependent", "fixed", "3x3", "cell 11", "confound"],
                "socraticQuestion": "Compare Cell 01 (fixed 0..2 inner loop with no early exit) to Cell 11 ('j stopping before i, exiting early if j is even'): what extra logic entered Cell 11?",
                "conciseDiagnosis": "Cell 11 adds a dependent inner limit ('before i') and a conditional early-exit rule absent from Cell 01, confounding loop stop style and nesting depth.",
            },
            {
                "kcId": "KC2",
                "flawName": "Mistook two purely additive main effects (+18% and +20%) for an interaction (0%)",
                "requiredConcept": "Exclusive stop rules add +18% error in both rows (33-15=18%; 53-35=18%) and Nesting adds +20% error in both columns (35-15=20%; 53-33=20%), so the interaction is 0% (18 - 18 = 0%); instruction should sequence modular practice on single-loop exclusive endpoints before nested tracing.",
                "detectionKeywords": ["18", "20", "additive", "0%", "zero", "no interaction", "independent", "both", "single", "modular", "before"],
                "socraticQuestion": "Check the Exclusive-stop penalty on Single loops (33% - 15%) versus Nested loops (53% - 35%): are the two factors interacting or adding independently?",
                "conciseDiagnosis": "The effects are purely additive (+18% for Exclusive bounds and +20% for Nesting; 0% interaction), so instruction should build single-loop endpoint mastery first and then add nested tracking.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 4)",
            "flaw1Fix": "Match Rectangular 3x3 Loop Body in Cell 11 (KC 9.1): Keep 'i from 0 stopping before 3 and j from 0 stopping before 3' with no early-exit rule, matching Cell 01's exact 9-pair iteration count.",
            "flaw2Fix": "Recognize Purely Additive Main Effects (KC 9.2): Exclusive-bound main effect = +18% (43% - 25%), Nesting main effect = +20% (44% - 24%), Interaction = (53 - 35) - (33 - 15) = 0%. Sequence focused single-loop exclusive-endpoint practice before combining with nested loops.",
            "cleanDesignProtocol": "Hold the 3x3 loop body constant across all four cells and sequence modular sub-skill mastery on exclusive stop bounds followed by nested loop tracing.",
        },
    },
    {
        "activityId": "P05",
        "title": "Scenario 5: Table-Join & Filter Null-Preservation DFA",
        "domainBadge": "Database & Data Tables",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A data-skills course runs a 2x2 query DFA crossing Join Type (0 = Matched-Only INNER JOIN vs. 1 = Keep-All-Customers LEFT JOIN "
            "with blank/NULL if no orders) and Year Filter (0 = No Filter vs. 1 = Restrict Orders to 2026, where filtering in the wrong place accidentally drops customers with blank orders):\n"
            "- Cell 00 (Matched-Only, No Filter): List customers and order amounts for matching orders.\n"
            "- Cell 10 (Keep-All LEFT, No Filter): List all customers and order amounts, keeping blank rows if no orders.\n"
            "- Cell 01 (Matched-Only, 2026 Filter): List customers with matching 2026 order amounts.\n"
            "- Cell 11 (Keep-All LEFT, 2026 Filter): Group customers by region and filter regions where total 2026 orders exceed $500.\n\n"
            "After repairing Cell 11 to remove regional grouping and $500 totals, equal-sample error rates are:\n"
            "Matched-Only, No Filter (E00): 14% | Keep-All LEFT, No Filter (E10): 18%\n"
            "Matched-Only, 2026 Filter (E01): 16% | Keep-All LEFT, 2026 Filter (E11): 62%\n"
            "The team concludes: 'Students fail Keep-All LEFT JOINs in general, so assign 20 unfiltered LEFT JOIN drills.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Regional grouping and $500 sum threshold confounded into Cell 11",
                "requiredConcept": "Cell 11 adds regional grouping and a > $500 sum threshold absent from Cells 00, 10, and 01. Repair Cell 11 to list all customers and their 2026 order amounts (showing blank/NULL if no 2026 orders) without grouping or summing.",
                "detectionKeywords": ["group", "region", "500", "sum", "total", "exceed", "having", "aggregat", "cell 11", "confound"],
                "socraticQuestion": "Look at Cell 11 compared with Cells 01 and 10: what extra grouping and $500 threshold steps were added beyond Keep-All LEFT JOIN and the 2026 filter?",
                "conciseDiagnosis": "Cell 11 adds regional grouping and a > $500 sum threshold absent from the other three cells, confounding filtered joins with multi-row aggregation.",
            },
            {
                "kcId": "KC2",
                "flawName": "Missed +42% super-additive interaction on Filtered Keep-All Joins",
                "requiredConcept": "Unfiltered Keep-All LEFT JOIN adds only +4% error (18% vs 14%), whereas combining Keep-All LEFT JOIN + 2026 Filter spikes error to 62% (+42% interaction: [62-16] - [18-14] = 42%); unfiltered drills miss the bottleneck, so practice must target combining Keep-All LEFT JOINs with filters without dropping blank/NULL customers (e.g., ON-clause vs WHERE-clause filtering).",
                "detectionKeywords": ["62", "18", "interact", "42", "unfiltered", "both", "combine", "filter", "null", "blank", "where", "on"],
                "socraticQuestion": "Notice that unfiltered Keep-All LEFT JOIN has only 18% error while filtered Keep-All LEFT JOIN jumps to 62%: will 20 unfiltered drills fix why Cell 11 fails?",
                "conciseDiagnosis": "A +42% super-additive interaction ([62-16] - [18-14] = 42%) shows unfiltered LEFT JOINs are already mastered (18% error); instruction must target filtering Keep-All joins while preserving blank/NULL customer rows.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 5)",
            "flaw1Fix": "Remove Grouping & Sum Threshold from Cell 11 (KC 9.1): Rewrite Cell 11 as 'List all customers and their 2026 order amounts, showing blank/NULL if a customer has no 2026 orders' with zero regional grouping or $500 thresholds.",
            "flaw2Fix": "Target the +42% Super-Additive Interaction (KC 9.2): Main effects (+25% Keep-All LEFT, +23% Filter) reflect a +42% interaction ([62 - 16] - [18 - 14] = 46% - 4% = +42%). Skip extra unfiltered drills (18% error) and practice contrasting filter placement on Keep-All LEFT JOINs so unmatched customers stay preserved.",
            "cleanDesignProtocol": "Match row-level customer/order outputs across all 4 cells and focus practice directly on the joint Keep-All Join + Year Filter interaction.",
        },
    },
    {
        "activityId": "P06",
        "title": "Scenario 6: Geometry Isosceles Angle DFA",
        "domainBadge": "High School Geometry",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A geometry team runs a 2x2 DFA on finding a missing angle in an isosceles triangle (two equal legs and two equal base angles, angles sum to 180 deg), "
            "crossing Figure Orientation (0 = Upright Base at Bottom vs. 1 = Tilted 37 Degrees) with Given Angle Role (0 = Top Vertex Given vs. 1 = Base Angle Given):\n"
            "- Cell 00 (Upright, Vertex Given): Vertex angle = 40 deg; find one base angle.\n"
            "- Cell 10 (Tilted, Vertex Given): Tilted isosceles triangle, vertex angle = 40 deg; find one base angle.\n"
            "- Cell 01 (Upright, Base Given): Base angle = 40 deg; find vertex angle.\n"
            "- Cell 11 (Tilted, Base Given): Tilted isosceles triangle inscribed inside a tangent circle; base angle = 40 deg; find exterior circle-secant angle.\n\n"
            "Once Cell 11 is repaired to remove the circle and secant, equal-sample error rates are:\n"
            "Upright Vertex Given (E00): 12% | Tilted Vertex Given (E10): 15%\n"
            "Upright Base Given (E01): 16% | Tilted Base Given (E11): 51%\n"
            "The team concludes: 'Tilting figures adds only 3% error (15% vs. 12%), so orientation barely matters; just drill subtracting from 180 on upright triangles.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Inscribed circle and exterior secant angle confounded into Cell 11",
                "requiredConcept": "Cell 11 embeds a tangent circle and asks for an exterior secant angle instead of the triangle's vertex angle, confounding Orientation x Angle Role with circle theorems. Repair Cell 11 to show only the tilted triangle and ask for its vertex angle.",
                "detectionKeywords": ["circle", "tangent", "secant", "exterior", "vertex", "apex", "inscrib", "cell 11", "confound"],
                "socraticQuestion": "Compare what Cell 11 draws and asks for ('tangent circle... exterior circle-secant angle') with Cell 01 ('find vertex angle'): what extra geometry features entered Cell 11?",
                "conciseDiagnosis": "Cell 11 adds an inscribed tangent circle and asks for an exterior secant angle instead of the vertex angle, confounding orientation and angle role with circle theorems.",
            },
            {
                "kcId": "KC2",
                "flawName": "Read only Row 1 simple effect (+3%) and missed +19% Orientation main effect and +32% interaction",
                "requiredConcept": "Comparing only Cell 10 vs Cell 00 (15% vs 12% = +3%) ignores the Base-Given row (51% vs 16% = +35%), yielding a +19% Orientation main effect (33% vs 14%) and a +32% interaction (35% - 3%); upright drills fail because students need practice identifying equal base angles opposite marked equal legs on tilted/rotated triangles.",
                "detectionKeywords": ["51", "16", "interact", "both", "base", "side", "leg", "equal", "tilted", "rotat", "32", "19", "marginal"],
                "socraticQuestion": "Look at the second row (Upright Base-Given 16% vs. Tilted Base-Given 51%): why did looking only at 15% vs. 12% miss the real bottleneck, and will upright-only drills fix it?",
                "conciseDiagnosis": "Reading only Row 1 (+3%) missed the +19% Orientation main effect and +32% interaction (Tilted Base-Given hits 51% vs. 16%): train learners to locate equal angles opposite congruent legs on rotated triangles.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 6)",
            "flaw1Fix": "Isolate Triangle Orientation in Cell 11 (KC 9.1): Present the standalone tilted isosceles triangle with marked equal legs, base angle = 40 deg, and ask for the vertex angle.",
            "flaw2Fix": "Compute Marginal & Interaction Effects Across Both Rows (KC 9.2): Orientation main effect = +19% ([15+51]/2 - [12+16]/2 = 33% - 14%), Role main effect = +20% (33.5% - 13.5%), Interaction = (51 - 16) - (15 - 12) = +32%. Train learners to highlight angles opposite equal legs on rotated triangles before subtracting from 180.",
            "cleanDesignProtocol": "Keep standalone triangle structure constant across all 4 cells and target visual feature-mapping practice on rotated triangles where a base angle is given.",
        },
    },
    {
        "activityId": "P07",
        "title": "Scenario 7: Medical Screening Frequency vs. Percentage DFA",
        "domainBadge": "Statistical Reasoning",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A statistics team designs a 2x2 DFA on medical test accuracy, crossing Numerical Format "
            "(0 = Percentages vs. 1 = Natural Frequencies 'out of 1,000 patients') with Condition Rarity (0 = Rare 1% vs. 1 = Common 40%):\n"
            "- Cell 00 (Percentage, Rare 1%): 1% have disease; 90% true-positive rate; 9% false-positive rate (text only).\n"
            "- Cell 10 (Frequency, Rare 1%): 10 of 1,000 have disease (9 test positive); 89 of 990 healthy test positive, PLUS a pre-drawn visual tree diagram.\n"
            "- Cell 01 (Percentage, Common 40%): 40% have disease; 90% true-positive rate; 9% false-positive rate (text only).\n"
            "- Cell 11 (Frequency, Common 40%): 400 of 1,000 have disease (360 test positive); 54 of 600 healthy test positive (text only, no tree).\n\n"
            "After removing the visual tree diagram from Cell 10, equal-sample error rates are:\n"
            "Percentage Rare (E00): 76% | Frequency Rare (E10): 28%\n"
            "Percentage Common (E01): 44% | Frequency Common (E11): 20%\n"
            "The team concludes: 'Because Frequency Rare still has 28% error vs. 20% in Frequency Common, natural frequencies barely help; we should drill rote memorization of the symbolic probability formula.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Visual tree diagram confounded exclusively into Cell 10",
                "requiredConcept": "Cell 10 adds a pre-drawn visual tree diagram while Cells 00, 01, and 11 are text-only, confounding Natural Frequency text format with a visual diagram scaffold. Remove the tree diagram from Cell 10 (or hold diagram presence constant across all four cells).",
                "detectionKeywords": ["tree", "diagram", "visual", "cell 10", "text only", "scaffold", "confound"],
                "socraticQuestion": "Compare Cell 10 and Cell 11 carefully: besides Rare vs. Common prevalence, what visual aid appeared in Cell 10 alone?",
                "conciseDiagnosis": "Cell 10 bundles a pre-drawn visual tree diagram absent from the other cells, confounding natural-frequency text with visual diagramming.",
            },
            {
                "kcId": "KC2",
                "flawName": "Ignored -36% Natural Frequency main effect and +24% interaction (48-point drop on Rare)",
                "requiredConcept": "Natural Frequencies reduce error by -36 percentage points overall (24% vs 60%), with an even larger 48-point error drop on Rare base rates (76% -> 28%, vs 24-point drop on Common 44% -> 20%; interaction = +24% or 24 points); instruction should teach learners to convert percentage word problems into concrete 'out of 1,000' frequency counts rather than rote formula memorization.",
                "detectionKeywords": ["76", "28", "36", "48", "24", "frequenc", "1,000", "1000", "translate", "convert", "count", "table"],
                "socraticQuestion": "Compare the Percentage vs. Frequency columns across both rows (76% vs. 28% and 44% vs. 20%): how large is the Frequency main effect, and how can instruction help learners solve Percentage problems?",
                "conciseDiagnosis": "Natural Frequencies cut errors by 36 points overall (and by 48 points on rare base rates: 76% down to 28%); teach learners to translate percentage inputs into a 1,000-person frequency count rather than memorizing abstract symbols.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 7)",
            "flaw1Fix": "Remove Visual Tree from Cell 10 (KC 9.1): Keep all four cells text-only (or provide the exact same blank template in all four) so Format and Rarity vary without visual-scaffold confounds.",
            "flaw2Fix": "Leverage the -36% Frequency Advantage (KC 9.2): Frequency main effect = -36% ([28+20]/2 - [76+44]/2 = 24% - 60%), Common vs. Rare main effect = -20% (32% - 52%), Interaction = (20 - 44) - (28 - 76) = +24% (a 48-point rescue on Rare items vs. 24 points on Common). Train learners to convert percentage prompts into concrete 1,000-case frequency counts.",
            "cleanDesignProtocol": "Hold presentation modality text-only across all 4 cells and scaffold percentage-to-frequency representation translation.",
        },
    },
    {
        "activityId": "P08",
        "title": "Scenario 8: Fraction Subtraction Mixed-Number DFA",
        "domainBadge": "Middle School Math",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A math team runs a 2x2 DFA on mixed-number subtraction crossing Denominator Match (0 = Like Denominators vs. 1 = Unlike Denominators) "
            "with Whole-Number Borrowing (0 = Unneeded [first fraction part larger] vs. 1 = Borrowing Needed [first fraction part smaller]):\n"
            "- Cell 00 (Like, Borrow Unneeded): 4 5/8 - 1 2/8\n"
            "- Cell 10 (Unlike, Borrow Unneeded): 4 3/4 - 1 1/2 (note: 3/4 > 1/2)\n"
            "- Cell 01 (Like, Borrowing Needed): 4 2/8 - 1 5/8\n"
            "- Cell 11 (Unlike, Borrowing Needed): 4 3/4 - 1 1/3\n\n"
            "After repairing Cell 11 so borrowing is genuinely required (4 1/4 - 1 2/3, since 3/12 < 8/12), equal-sample error rates are:\n"
            "Like, Borrow Unneeded (E00): 8% | Unlike, Borrow Unneeded (E10): 14%\n"
            "Like, Borrowing Needed (E01): 42% | Unlike, Borrowing Needed (E11): 48%\n"
            "The team concludes: 'Students fail Cell 11 (48% error) mainly because common denominators are hard, so double common-denominator drills.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Cell 11 failed to instantiate Borrowing (3/4 = 9/12 exceeds 1/3 = 4/12)",
                "requiredConcept": "In Cell 11 (4 3/4 - 1 1/3), 3/4 = 9/12 is greater than 1/3 = 4/12, so zero borrowing is required and Cell 11 duplicates Cell 10. Replace with an item like 4 1/4 - 1 2/3 where the first fractional part is smaller.",
                "detectionKeywords": ["3/4", "1/3", "9/12", "4/12", "greater", "larger", "no borrow", "unneeded", "smaller", "1/4", "2/3", "cell 11"],
                "socraticQuestion": "Convert the fractional parts of Cell 11 (3/4 and 1/3) to twelfths: is 9/12 smaller than 4/12, or did Cell 11 fail to require borrowing?",
                "conciseDiagnosis": "In 4 3/4 - 1 1/3, 9/12 > 4/12 so no borrowing occurs; Cell 11 needs a smaller first fraction part (such as 4 1/4 - 1 2/3) to instantiate Borrowing.",
            },
            {
                "kcId": "KC2",
                "flawName": "Blamed +6% Unlike-Denominator factor instead of +34% Borrowing main effect",
                "requiredConcept": "Unlike Denominators add only +6% error (31% vs 25%), whereas Borrowing adds +34% error (45% vs 11%) with 0% interaction ([48-42] - [14-8] = 0%); instruction must target regrouping 1 whole into n/n fractional parts (e.g., rewriting 4 2/8 as 3 10/8) rather than extra common-denominator drills.",
                "detectionKeywords": ["34", "6%", "borrow", "regroup", "whole", "lcd", "denominator", "0%", "zero", "42", "45"],
                "socraticQuestion": "Compare the Borrowing main effect (45% vs. 11% error) against the Unlike-Denominator main effect (31% vs. 25% error): which cognitive step causes most errors?",
                "conciseDiagnosis": "Borrowing drives a +34% main effect (45% vs. 11%) while Unlike Denominators add just +6% (0% interaction); focus instruction on regrouping 1 whole into n/n rather than common-denominator worksheets.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 8)",
            "flaw1Fix": "Ensure Cell 11 Genuinely Requires Regrouping (KC 9.1): Replace 4 3/4 - 1 1/3 with 4 1/4 - 1 2/3 (since 3/12 < 8/12) so Borrowing is active alongside Unlike Denominators.",
            "flaw2Fix": "Target Whole-to-Fraction Regrouping (KC 9.2): Borrowing main effect = +34% ([42+48]/2 - [8+14]/2 = 45% - 11%), Unlike-Denominator main effect = +6% (31% - 25%), Interaction = (48 - 42) - (14 - 8) = 0%. Focus step-level hints and practice on decomposing 1 whole into n/n (e.g., 4 1/4 -> 3 5/4) before subtracting.",
            "cleanDesignProtocol": "Verify fraction inequalities across all 4 cells and concentrate tutor practice on mixed-number regrouping.",
        },
    },
    {
        "activityId": "P09",
        "title": "Scenario 9: Recipe & Chemistry Proportional-Limiting DFA",
        "domainBadge": "Science Problem Solving",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A chemistry team runs a 2x2 DFA on predicting water batches formed in the balanced reaction 2 H2 + 1 O2 -> 2 H2O, crossing "
            "Input Unit (0 = Moles Given Directly vs. 1 = Grams Given with unit weights supplied) and Limiting Check "
            "(0 = Excess O2 Stated vs. 1 = Both Amounts Given so learners must check which runs out first):\n"
            "- Cell 00 (Moles, Excess Stated): Given 4 mol H2 and plenty of O2, find mol H2O.\n"
            "- Cell 10 (Grams, Excess Stated): Given 8 g H2 (weight = 2 g/mol) and plenty of O2, find mol H2O.\n"
            "- Cell 01 (Moles, Limiting Unstated): Given 4 mol H2 and 3 mol O2, find mol H2O.\n"
            "- Cell 11 (Grams, Limiting Unstated): Unbalanced H2 + O2 -> H2O; given 8 g H2 and 96 g O2 (unit weights omitted), find grams H2O.\n\n"
            "After repairing Cell 11 to match the balanced equation, supplied weights, and mole output, equal-sample error rates are:\n"
            "Moles, Excess Stated (E00): 10% | Grams, Excess Stated (E10): 16%\n"
            "Moles, Limiting Unstated (E01): 44% | Grams, Limiting Unstated (E11): 52%\n"
            "The team concludes: 'Because Cell 11 hits 52% error vs. 10% in Cell 00, gram-to-mole conversion is the main barrier; drill unit-weight division.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Unbalanced reaction, omitted unit weights, and grams-output confounded into Cell 11",
                "requiredConcept": "Cell 11 removes reaction coefficients (unbalanced), omits unit weights (g/mol), and asks for grams H2O instead of moles H2O, adding three extra steps absent from Cells 00, 10, and 01.",
                "detectionKeywords": ["unbalanc", "balanc", "weight", "molar", "grams h2o", "mol h2o", "omitted", "output", "cell 11", "confound"],
                "socraticQuestion": "Check Cell 11 against Cells 10 and 01: besides giving both inputs in grams, what three extra changes crept into the reaction equation, supplied weights, and requested output unit?",
                "conciseDiagnosis": "Cell 11 uses an unbalanced reaction, omits unit weights, and asks for grams H2O instead of moles H2O, confounding the 2x2 contrast.",
            },
            {
                "kcId": "KC2",
                "flawName": "Compared diagonal extremes (52% vs 10%) and misidentified +7% Grams effect over +35% Limiting-Check effect",
                "requiredConcept": "Comparing Cell 11 to Cell 00 (52% vs 10%) changes both factors at once; marginal main effects show Limiting Check adds +35% error (48% vs 13%) while Grams adds only +7% (34% vs 27%) with +2% interaction ([52-44] - [16-10] = 2%); instruction should target comparing input-to-recipe ratios to find which reactant runs out first.",
                "detectionKeywords": ["35", "7%", "limiting", "runs out", "ratio", "coefficient", "diagonal", "cell 00", "44", "16", "48"],
                "socraticQuestion": "Separate the two marginal main effects (Grams vs. Moles: 34% vs. 27%; Limiting vs. Excess: 48% vs. 13%): why did comparing 52% to 10% point to the wrong drill?",
                "conciseDiagnosis": "Comparing 52% vs. 10% conflated both factors: Grams adds only +7% error whereas identifying the limiting reactant adds +35% (interaction +2%). Target comparing mole-to-coefficient ratios to see which input runs out first.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 9)",
            "flaw1Fix": "Standardize Equation, Supplied Weights & Output in Cell 11 (KC 9.1): Keep balanced '2 H2 + 1 O2 -> 2 H2O', supply 2 g/mol and 32 g/mol, and ask for 'mol H2O' just like Cells 00, 10, and 01.",
            "flaw2Fix": "Compute Marginal Main Effects Properly (KC 9.2): Limiting-Check main effect = +35% ([44+52]/2 - [10+16]/2 = 48% - 13%), Grams main effect = +7% (34% - 27%), Interaction = (52 - 44) - (16 - 10) = +2%. Focus tutor practice on comparing available moles per required reaction coefficient.",
            "cleanDesignProtocol": "Hold balanced equation, supplied weights, and mole output constant across all 4 cells, and target instruction at limiting-reactant ratio comparison.",
        },
    },
    {
        "activityId": "P10",
        "title": "Scenario 10: Speed-Time Graph vs. Formula DFA",
        "domainBadge": "Physics & Quantitative Graphs",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A physics team runs a 2x2 DFA on finding forward displacement (area under velocity over 4 seconds), crossing Representation "
            "(0 = Velocity Formula vs. 1 = Velocity-Time Graph) with Trend (0 = Speeding Up vs. 1 = Slowing Down while still moving forward, v > 0):\n"
            "- Cell 00 (Formula, Speeding Up): v(t) = 2 + 3t from t=0 to 4 s (goes from 2 to 14 m/s); find net forward displacement.\n"
            "- Cell 10 (Graph, Speeding Up): Straight line v(t) from 2 m/s at t=0 to 14 m/s at t=4 s; find net forward displacement.\n"
            "- Cell 01 (Formula, Slowing Down): v(t) = 14 - 3t from t=0 to 4 s (goes from 14 down to 2 m/s); find net forward displacement.\n"
            "- Cell 11 (Graph, Slowing Down): Straight line v(t) from 10 m/s at t=0 to -6 m/s at t=4 s (crossing v=0 into reverse motion); find total footsteps walked.\n\n"
            "Once Cell 11 is matched to 14 m/s down to 2 m/s asking for net forward displacement, equal-sample error rates are:\n"
            "Formula, Speeding Up (E00): 18% | Graph, Speeding Up (E10): 20%\n"
            "Formula, Slowing Down (E01): 22% | Graph, Slowing Down (E11): 56%\n"
            "The team concludes: 'Graph reading and negative slopes add small equal penalties, so assign more upward-sloping graph area worksheets.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Zero-crossing reverse motion (-6 m/s) and total-distance prompt confounded into Cell 11",
                "requiredConcept": "Cell 11 alters velocities (10 to -6 m/s so velocity crosses zero into reverse motion) and changes the target from net displacement to total distance walked. Repair Cell 11 to plot 14 m/s down to 2 m/s and ask for net forward displacement.",
                "detectionKeywords": ["cross", "zero", "-6", "reverse", "distance", "footstep", "displacement", "14", "2 m/s", "cell 11", "confound"],
                "socraticQuestion": "Compare Cell 01 (14 down to 2 m/s, find net forward displacement) with Cell 11 (10 down to -6 m/s, find total footsteps walked): what two extra changes entered Cell 11?",
                "conciseDiagnosis": "Cell 11 introduces a v=0 direction reversal (10 to -6 m/s) and switches from net displacement to total distance walked, breaking equivalence with Cell 01.",
            },
            {
                "kcId": "KC2",
                "flawName": "Missed +32% Graph x Slowing-Down interaction (confusing downward slope with backward motion)",
                "requiredConcept": "Graph adds only +2% when Speeding Up (20% vs 18%) but +34% when Slowing Down (56% vs 22%), a +32% interaction; upward-sloping graph worksheets miss the misconception (already 20% error), so instruction must target downward-sloping positive velocity graphs (distinguishing positive height v > 0 from negative slope).",
                "detectionKeywords": ["56", "22", "20", "32", "34", "interact", "downward", "slowing", "negative", "slope", "upward", "area"],
                "socraticQuestion": "If upward-sloping Speeding-Up graphs already have low error (20%), why do downward-sloping Slowing-Down graphs spike to 56%, and will upward-sloping worksheets fix that?",
                "conciseDiagnosis": "A +32% interaction ([56-22] - [20-18] = 32%) shows errors spike specifically on downward-sloping velocity graphs (56%): contrast positive graph height (forward motion) against negative slope (slowing down).",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 10)",
            "flaw1Fix": "Match Endpoints & Target Quantity in Cell 11 (KC 9.1): Plot v(t) linearly from 14 m/s at t=0 down to 2 m/s at t=4 s and ask for net forward displacement, matching Cell 01.",
            "flaw2Fix": "Target the +32% Graph x Slowing-Down Interaction (KC 9.2): Graph main effect = +18% (38% - 20%), Slowing-Down main effect = +20% (39% - 19%), Interaction = (56 - 22) - (20 - 18) = +32%. Skip extra upward-sloping drills and target positive area calculation under downward-sloping v(t) > 0 graphs.",
            "cleanDesignProtocol": "Equate velocities (14 to 2 m/s) and displacement prompt across cells, and target instruction at separating graph height (v > 0) from graph slope.",
        },
    },
    {
        "activityId": "P11",
        "title": "Scenario 11: Academic Sentence Comprehension DFA",
        "domainBadge": "Reading Comprehension",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A reading-comprehension team runs a 2x2 DFA asking 'Who praised/drafted whom?', crossing Embedded Clause Order "
            "(0 = Subject-First 'that praised the reporter' vs. 1 = Object-First 'that the reporter praised') with Main Verb Voice "
            "(0 = Active 'wrote the bill' vs. 1 = Passive 'was interviewed by the host'):\n"
            "- Cell 00 (Subject-First, Active): 'The senator that praised the reporter wrote the bill.'\n"
            "- Cell 10 (Object-First, Active): 'The senator that the reporter praised wrote the bill.'\n"
            "- Cell 01 (Subject-First, Passive): 'The senator that praised the reporter was interviewed by the host.'\n"
            "- Cell 11 (Object-First, Passive): 'Unless the committee intervened, the bill that the lobbyist drafted was vetoed.'\n\n"
            "After rewriting Cell 11 with matched two-person nouns ('senator/reporter/host') and no 'Unless' clause, equal-sample error rates are:\n"
            "Subject-First, Active (E00): 9% | Object-First, Active (E10): 37%\n"
            "Subject-First, Passive (E01): 15% | Object-First, Passive (E11): 45%\n"
            "The team concludes: 'Passive voice is the primary cause of the 45% error rate, so spend class time converting simple active sentences to passive.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Added 'Unless' conditional clause and inanimate noun ('the bill') shortcut in Cell 11",
                "requiredConcept": "Cell 11 prepends an extra 'Unless...' conditional clause and replaces reversible human nouns (senator/reporter) with inanimate 'the bill' (since bills cannot draft lobbyists, world knowledge gives away the answer without grammar parsing). Repair Cell 11 to 'The senator that the reporter praised was interviewed by the host.'",
                "detectionKeywords": ["unless", "bill", "inanimate", "animate", "person", "senator", "plausib", "conditional", "clause", "cell 11", "confound"],
                "socraticQuestion": "Compare Cell 11 to Cells 00-01: besides Object-First + Passive Voice, what changed about the opening 'Unless...' clause and inanimate 'bill' vs. two human roles?",
                "conciseDiagnosis": "Cell 11 adds an 'Unless...' clause and uses inanimate 'bill' (letting readers guess who drafted what without parsing word order), confounding syntax.",
            },
            {
                "kcId": "KC2",
                "flawName": "Blamed +7% Passive-Voice effect instead of +29% Object-First Embedded-Clause main effect",
                "requiredConcept": "Object-First Clauses drive a +29% main effect ([37+45]/2 - [9+15]/2 = 41% - 12%), whereas Passive Voice adds only +7% (30% vs 23%) with +2% interaction ([45-15] - [37-9] = 2%); instruction should target unpacking center-embedded 'that [Person B] [verbed]' clauses rather than simple passive-voice drills.",
                "detectionKeywords": ["29", "28", "30", "7%", "6%", "object", "embedded", "clause", "passive", "37", "15", "41"],
                "socraticQuestion": "Compute the marginal main effect of Object-First vs. Subject-First Clause (41% vs. 12%) and compare it to Passive vs. Active Voice (30% vs. 23%): which structure drives most errors?",
                "conciseDiagnosis": "Object-First embedded clauses drive a +29% main effect (41% vs. 12%) while Passive Voice adds only +7% (interaction +2%); target parsing embedded 'that [Person] [verbed]' clauses.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 11)",
            "flaw1Fix": "Match Human Nouns & Clause Count in Cell 11 (KC 9.1): Use 'The senator that the reporter praised was interviewed by the host' so reversible human nouns and clause count match Cells 00, 10, and 01.",
            "flaw2Fix": "Focus Instruction on the +29% Object-Clause Bottleneck (KC 9.2): Object-Clause main effect = +29% (41% - 12%), Passive main effect = +7% (30% - 23%), Interaction = (45 - 15) - (37 - 9) = +2%. Prioritize bracket-and-subject mapping practice on embedded object-first clauses.",
            "cleanDesignProtocol": "Keep reversible human noun triples constant across counterbalanced forms and focus practice on parsing object-first embedded clauses.",
        },
    },
    {
        "activityId": "P12",
        "title": "Scenario 12: Budget Proration & Payment-Timing DFA",
        "domainBadge": "Business & Budgeting",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A business-math team runs a 2x2 DFA on computing 2026 calendar-year expense, crossing Cash Timing "
            "(0 = Prepaid Upfront vs. 1 = Billed Later) with Month Span (0 = Full 12-Month Year vs. 1 = Partial Year starting Oct 1 through Dec 31, which spans 3 months: Oct, Nov, Dec):\n"
            "- Cell 00 (Prepaid, Full Year): $1,200 annual service paid Jan 1 and used all 12 months of 2026; find 2026 expense.\n"
            "- Cell 10 (Billed Later, Full Year): $1,200 annual service used all 12 months of 2026, billed next Jan; find 2026 expense.\n"
            "- Cell 01 (Prepaid, Partial Year): $1,200 12-month service paid Oct 1, 2026; find 2026 expense for Oct 1 through Dec 31.\n"
            "- Cell 11 (Billed Later, Partial Year): $10,000 loan taken Oct 1 at 9% compound quarterly interest plus a 2% fee; find 2026 cost.\n\n"
            "After repairing Cell 11 to a $1,200 12-month service started Oct 1 and billed next year, equal-sample error rates are:\n"
            "Prepaid, Full Year (E00): 12% | Billed Later, Full Year (E10): 16%\n"
            "Prepaid, Partial Year (E01): 38% | Billed Later, Partial Year (E11): 42%\n"
            "The team concludes: 'Billed-Later timing confuses learners (42% error), so replace calendar timelines with vocabulary flashcards on Prepaid vs. Billed-Later.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Compound interest rate (9%) and 2% fee math confounded into Cell 11",
                "requiredConcept": "Cell 11 replaces the $1,200 linear 12-month contract with a $10,000 loan involving 9% quarterly compound interest and a 2% fee. Repair Cell 11 to a $1,200 12-month service started Oct 1 and billed later.",
                "detectionKeywords": ["interest", "9%", "compound", "quarterly", "fee", "2%", "10,000", "1,200", "loan", "cell 11", "confound"],
                "socraticQuestion": "Compare the arithmetic in Cell 01 ($1,200 over 12 months from Oct 1) with Cell 11 ($10,000 at 9% compound interest + 2% fee): what extra math entered Cell 11?",
                "conciseDiagnosis": "Cell 11 introduces compound percentage interest and loan fees absent from Cell 01, confounding partial-year proration with financial-interest formulas.",
            },
            {
                "kcId": "KC2",
                "flawName": "Misattributed +26% Partial-Year Month-Counting bottleneck to +4% Cash-Timing factor",
                "requiredConcept": "Billed-Later vs Prepaid adds only +4% error (29% vs 25%), while Partial-Year Month Counting adds +26% error (40% vs 14%) with 0% interaction ([42-38] - [16-12] = 0%), typically from subtracting 12 - 10 = 2 months instead of counting Oct, Nov, Dec = 3 months; keep and strengthen visual month-span timelines rather than vocabulary flashcards.",
                "detectionKeywords": ["26", "4%", "prorat", "partial", "month", "timeline", "oct", "3 month", "0%", "zero", "flashcard", "40"],
                "socraticQuestion": "Compare the Billed-Later vs. Prepaid difference (+4%) against the Partial-Year vs. Full-Year difference (+26%): will vocabulary flashcards fix why learners miss Oct 1 through Dec 31?",
                "conciseDiagnosis": "Partial-year proration drives a +26% main effect while payment timing adds only +4% (0% interaction); target inclusive month-span counting (Oct, Nov, Dec = 3/12) with visual timelines rather than vocabulary flashcards.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 12)",
            "flaw1Fix": "Match Linear $1,200 Structure in Cell 11 (KC 9.1): Use '$1,200 12-month service started Oct 1, 2026, billed next year; find 2026 expense' matching Cell 01's exact $1,200 * (3/12) arithmetic.",
            "flaw2Fix": "Target Inclusive Month-Span Counting (KC 9.2): Partial-Year main effect = +26% ([38+42]/2 - [12+16]/2 = 40% - 14%), Cash-Timing main effect = +4% (29% - 25%), Interaction = (42 - 38) - (16 - 12) = 0%. Provide interactive calendar-timeline practice highlighting inclusive partial-year spans (Oct, Nov, Dec = 3 months).",
            "cleanDesignProtocol": "Keep $1,200 12-month linear terms constant across all 4 cells and focus tutor feedback on inclusive month-span proration.",
        },
    },
]
