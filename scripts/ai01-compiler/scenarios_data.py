"""
12 isomorphic two-flaw Quantitative CTA / Difficulty Factors Assessment (DFA) scenarios (P01..P12)
for Study AI 01 (CMU 05-823 Module 9: Quantitative CTA - Difficulty Factors Assessment).

Enforces the Global KLI Fixed-Time KC Scope & Zero-Breadth-Confound Law:
- Targets EXACTLY 2 pure, homogeneous Knowledge Components (KC1 and KC2) for the 20:00 arena.
- 100% of assessed KCs ({KC1, KC2}) are practiced starting in Scenario 1 (P01).
- Scenarios P02..P12 introduce ZERO new KCs; every scenario embeds:
  (1) 1 KC1 flaw in the 2x2 factorial DFA task matrix or form counterbalancing, AND
  (2) 1 KC2 flaw in interpreting main effects / interactions / targeted instruction from the 2x2 error table.
  Learners who invest deeper Socratic deliberation per KC are never disadvantaged by unseen-KC breadth
  compared with learners who complete more scenarios.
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
        "title": "9.1: Construct unconfounded 2x2 factorial DFA task contrasts",
        "parentId": "OBJ_ROOT",
    },
    "KC2": {
        "id": "KC2",
        "code": "9.2",
        "title": "9.2: Diagnose main effects, interactions, and targeted instruction from 2x2 DFA error tables",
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
            "A curriculum team runs a 2x2 DFA crossing Representation (Equation vs. Story) with Unknown Position "
            "(Result-Unknown vs. Start-Unknown):\n"
            "- Cell 00 (Equation, Result-Unknown): Solve 6 * 3 + 66 = x\n"
            "- Cell 10 (Story, Result-Unknown): Waiter Ted earns $6/hr plus $66 tips for 3 hours. Find total pay.\n"
            "- Cell 01 (Equation, Start-Unknown): Solve 6x + 66 = 84\n"
            "- Cell 11 (Story, Start-Unknown): Waiter Ted earns $6.50/hr plus $66.40 tips and makes $85.90 total. Find hours.\n\n"
            "After fixing the item numbers on a follow-up pilot (n=200 across Latin-square forms), error rates are:\n"
            "Equation Result-Unknown: 10% | Story Result-Unknown: 12%\n"
            "Equation Start-Unknown: 54% | Story Start-Unknown: 26%\n"
            "The team concludes: 'Story context always hurts algebra performance, so we should drill keyword-to-symbol story translation first.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Decimal arithmetic confounded into Cell 11",
                "requiredConcept": "Cell 11 introduces decimal numbers ($6.50, $66.40, $85.90) while the other three cells use whole numbers (6, 66, 84), confounding Story x Start-Unknown with decimal arithmetic.",
                "detectionKeywords": ["decimal", "6.50", "66.40", "85.90", "whole", "integer", "number", "cell 11", "confound"],
                "socraticQuestion": "Compare the numbers in Cell 11 ($6.50, $66.40, $85.90) against Cells 00, 10, and 01 (6, 66, 84): what extra difficulty factor slipped into Cell 11?",
                "conciseDiagnosis": "Cell 11 switches from whole numbers (6, 66, 84) to decimals ($6.50, $66.40, $85.90), confounding Story x Start-Unknown with decimal computation.",
            },
            {
                "kcId": "KC2",
                "flawName": "Missed Representation x Unknown interaction and inverted instructional fix",
                "requiredConcept": "Start-Unknown has a large +29% main effect, and there is a strong interaction: on Start-Unknown, Equation has HIGHER error (54%) than Story (26%), refuting the claim that story text is the bottleneck; instruction should bridge informal story reasoning into formal symbolic equation solving (inductive support).",
                "detectionKeywords": ["54", "26", "easier", "lower", "equation", "symbol", "interact", "start-unknown", "informal", "inductive", "formal"],
                "socraticQuestion": "Check the Start-Unknown row closely (Equation 54% error vs. Story 26% error): which representation actually caused more errors, and what skill bottleneck should instruction target?",
                "conciseDiagnosis": "Start-Unknown drives a +29% error jump and interacts with Representation: Equation (54% error) is much harder than Story (26%), so instruction should scaffold formal equation manipulation from intuitive story solutions.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 1)",
            "flaw1Fix": "Repair Cell 11 Contrast (KC 9.1): Keep exact whole numbers matched to Cell 01 ('Waiter Ted earns $6/hr plus $66 in tips and makes $84 total. How many hours did Ted work?') so only Representation and Unknown Position vary.",
            "flaw2Fix": "Diagnose Table & Target Bottleneck (KC 9.2): Unknown Position has a +29% main effect ([40% - 11%]), Representation has a -13% main effect ([19% - 32%]), and the -30% interaction ([26-54] - [12-10]) shows formal equations (54%), not stories (26%), are the bottleneck. Use inductive-support sequencing (solve concrete story first, then symbolize and solve 6x + 66 = 84).",
            "cleanDesignProtocol": "Match whole-number structure (6, 66, 84) across all four 2x2 cells on Latin-square forms, and sequence instruction from grounded story reasoning into formal start-unknown equation solving.",
        },
    },
    {
        "activityId": "P02",
        "title": "Scenario 2: Two-Operation Symbolizing & Hints DFA",
        "domainBadge": "Algebra Symbolization",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "Researchers test why learners struggle to write algebraic expressions from word problems using a 2x2 DFA crossing "
            "Operator Count (1-Op vs. 2-Op Composition) with Reading Hint (No Hint vs. Comprehension Hint):\n"
            "- Cell 00 (1-Op, No Hint): 'Ann has $72 and spends m dollars. Write an expression for money left.'\n"
            "- Cell 10 (2-Op, No Hint): 'Ann has $72, spends m dollars, and splits the rest equally among 4 jars. Write jar amount.'\n"
            "- Cell 01 (1-Op, Hint): Same as Cell 00 + hint restating how spending reduces $72.\n"
            "- Cell 11 (2-Op, Hint): 'Ann has $72, spends $12, and splits the rest equally among 4 jars. Calculate jar amount.' + hint.\n\n"
            "After fixing Cell 11 to keep variable m, error rates are:\n"
            "1-Op No Hint: 14% | 2-Op No Hint: 48%\n"
            "1-Op Hint: 12% | 2-Op Hint: 46%\n"
            "The team concludes: 'Both factors matter, so we should add longer reading-comprehension glossaries to every 2-op story.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Replaced variable m with constant $12 in Cell 11",
                "requiredConcept": "Cell 11 replaces algebraic variable m with concrete number $12 ('Calculate jar amount'), turning algebraic symbolization into arithmetic.",
                "detectionKeywords": ["12", "variable", "m", "constant", "arithmetic", "calculat", "expression", "symbol", "cell 11", "confound"],
                "socraticQuestion": "Look at Cell 11 ('spends $12... Calculate jar amount') versus Cell 10 ('spends m dollars... Write jar amount'): what happened to the algebraic variable m?",
                "conciseDiagnosis": "Cell 11 replaces variable m with concrete $12 and asks for arithmetic instead of an algebraic expression, eliminating the symbolizing requirement.",
            },
            {
                "kcId": "KC2",
                "flawName": "Ignored +34% composition main effect vs. -2% hint null effect",
                "requiredConcept": "2-Op Composition adds +34 percentage points of error (47% vs 13%) while Comprehension Hints change error by only -2% (29% vs 31%) with 0% interaction; instruction must target symbolic expression composition/substitution (e.g., substituting 72 - m into w/4), not reading glossaries.",
                "detectionKeywords": ["34", "composition", "2-op", "two", "hint", "2%", "negligible", "no effect", "substitut", "parenthes", "combine"],
                "socraticQuestion": "Compare the marginal error change for 2-Op vs. 1-Op (47% vs. 13%) against Hint vs. No Hint (29% vs. 31%): is reading comprehension really the bottleneck?",
                "conciseDiagnosis": "2-Op composition drives a +34% main effect while reading hints reduce error by just 2% (0% interaction); instruction should drill symbolic substitution like replacing w with (72 - m) in w/4.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 2)",
            "flaw1Fix": "Preserve Algebraic Variable in Cell 11 (KC 9.1): Keep 'spends m dollars... Write an expression for the amount in each jar' identical to Cell 10, adding only the comprehension hint.",
            "flaw2Fix": "Target Symbolic Composition, Not Reading (KC 9.2): Operator Count has a +34% main effect ([48+46]/2 - [14+12]/2 = 34%), whereas Reading Hint is -2% with 0% interaction ([46-12] - [48-14] = 0%). Replace reading glossaries with focused symbolic-substitution drills ('Substitute 72 - m for w in w/4').",
            "cleanDesignProtocol": "Hold variable m constant across all four cells and dedicate tutor practice to composing nested two-operation expressions like (72 - m)/4.",
        },
    },
    {
        "activityId": "P03",
        "title": "Scenario 3: Scatterplot Distractor Variables DFA",
        "domainBadge": "Data Visualization",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A statistics team designs a 2x2 DFA crossing Nominal Distractor Column (Absent vs. Present) with Quantitative "
            "Distractor Column (Absent vs. Present) when students plot two continuous variables on a scatterplot:\n"
            "- All 4 cells use the exact same 'Campus Coffee Shop' data table and are placed back-to-back on Page 1 of every student's quiz.\n\n"
            "When re-run on counterbalanced multi-story forms, scatterplot error rates are:\n"
            "No Nominal, No Quant Distractor: 12% | Nominal Present, No Quant: 40%\n"
            "No Nominal, Quant Present: 14% | Nominal Present, Quant Present: 42%\n"
            "The team concludes: 'Because Cell 11 reaches 42% error vs. 12% in Cell 00, Nominal and Quantitative distractors strongly interact, so we must teach multi-column correlation formulas.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Same cover story repeated 4 times on one form without Latin-square counterbalancing",
                "requiredConcept": "Giving every student all 4 cells of the identical 'Campus Coffee Shop' table back-to-back on the same form creates severe carryover/practice effects instead of counterbalancing 4 stories across 4 Latin-square forms.",
                "detectionKeywords": ["same", "coffee", "all 4", "back-to-back", "latin", "counterbalanc", "form", "carryover", "repeat", "memory"],
                "socraticQuestion": "If one student solves all four 'Campus Coffee Shop' scatterplot variants in a row on the same quiz page, how will earlier items contaminate later cells?",
                "conciseDiagnosis": "Putting all 4 variants of the same 'Campus Coffee Shop' stem on one student's quiz causes carryover; use 4 matched stories counterbalanced across 4 Latin-square forms.",
            },
            {
                "kcId": "KC2",
                "flawName": "Confused single dominant main effect (+28%) with a two-factor interaction (0%)",
                "requiredConcept": "Nominal Distractor has a +28% main effect (41% vs 13%), Quantitative Distractor has only a +2% effect (28% vs 26%), and the interaction is 0% ([42-14] - [40-12] = 28 - 28 = 0%); instruction should target distinguishing categorical/nominal labels from continuous axes, not correlation formulas.",
                "detectionKeywords": ["28", "0%", "zero", "no interaction", "additive", "nominal", "categorical", "2%", "axis", "axes"],
                "socraticQuestion": "Compute the Nominal effect when Quant is absent (40% - 12%) versus when Quant is present (42% - 14%): is there actually an interaction, and which distractor drives errors?",
                "conciseDiagnosis": "Interaction is 0% (28% vs. 28%): Nominal distractors alone drive a +28% main effect while Quantitative distractors add +2%. Target filtering out categorical columns when choosing scatterplot axes.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 3)",
            "flaw1Fix": "Counterbalance Stories via Latin Square (KC 9.1): Author 4 matched datasets (e.g., Coffee, Bike Share, Weather, Library) and rotate them across 4 forms so each student sees each DFA cell once on a distinct dataset.",
            "flaw2Fix": "Separate Main Effects from Interaction (KC 9.2): Nominal Distractor main effect = +28% (41% vs. 13%), Quant Distractor = +2% (28% vs. 26%), Interaction = (42 - 14) - (40 - 12) = 0%. Add immediate error feedback when learners place categorical labels on a quantitative scatterplot axis.",
            "cleanDesignProtocol": "Assign 4 matched datasets across 4 Latin-square forms and focus tutor practice on rejecting nominal/categorical columns during scatterplot axis selection.",
        },
    },
    {
        "activityId": "P04",
        "title": "Scenario 4: Python Loop Indexing & Nesting DFA",
        "domainBadge": "CS1 Programming",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A CS1 team builds a 2x2 code-tracing DFA crossing Loop Bound Style (Inclusive <= vs. Exclusive range(n)) "
            "with Loop Depth (Single Loop vs. Nested 2D Loop):\n"
            "- Cell 00 (Inclusive, Single): Trace sum over i from 0 to 3 inclusive.\n"
            "- Cell 10 (Exclusive, Single): Trace sum over for i in range(4).\n"
            "- Cell 01 (Inclusive, Nested): Trace count of pairs over i in 0..2, j in 0..2.\n"
            "- Cell 11 (Exclusive, Nested): Trace count of pairs over for i in range(3): for j in range(i): with break on even j.\n\n"
            "After repairing Cell 11 on a clean administration, tracing error rates are:\n"
            "Inclusive Single: 15% | Exclusive Single: 33%\n"
            "Inclusive Nested: 35% | Exclusive Nested: 53%\n"
            "The team concludes: 'The 53% error in Cell 11 proves Exclusive bounds and Nesting interact multiplicatively, so beginners should skip single-loop range(n) drills and practice only nested loops.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Dependent inner bound range(i) and break statement confounded into Cell 11",
                "requiredConcept": "Cell 11 changes fixed rectangular bounds (0..2) to a triangular dependent bound range(i) and adds a conditional 'break on even j', confounding Exclusive x Nested with triangular bounds and early loop exit.",
                "detectionKeywords": ["range(i)", "break", "even", "dependent", "triangular", "range(3)", "condition", "cell 11", "confound"],
                "socraticQuestion": "Compare Cell 01 (j in 0..2 with no break) to Cell 11 (for j in range(i) with break on even j): what extra control-flow changes entered Cell 11?",
                "conciseDiagnosis": "Cell 11 introduces a dependent inner bound range(i) and a conditional break statement absent from Cell 01, confounding loop bound style and depth.",
            },
            {
                "kcId": "KC2",
                "flawName": "Mistook two purely additive main effects (+18% and +20%) for an interaction",
                "requiredConcept": "Exclusive range(n) adds +18% error at both depths (33-15=18%; 53-35=18%) and Nesting adds +20% error (35-15=20%; 53-33=20%), so the interaction is 0%; instruction should teach both KCs modularly (master exclusive range(n) stops in single loops before nested tracing).",
                "detectionKeywords": ["18", "20", "additive", "0%", "zero", "no interaction", "independent", "both", "single", "modular"],
                "socraticQuestion": "Check the Exclusive-bound penalty on Single loops (33% - 15%) versus Nested loops (53% - 35%): are the two factors interacting or adding independently?",
                "conciseDiagnosis": "The effects are purely additive (+18% for Exclusive bounds and +20% for Nesting; 0% interaction), so instruction should build single-loop range(n) mastery first and then layer 2D nesting.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 4)",
            "flaw1Fix": "Match Rectangular Loop Body in Cell 11 (KC 9.1): Use 'for i in range(3): for j in range(3):' counting pairs with no break statement, matching Cell 01's exact iteration count and body.",
            "flaw2Fix": "Recognize Additive Main Effects (KC 9.2): Exclusive bound main effect = +18%, Nested loop main effect = +20%, Interaction = (53 - 35) - (33 - 15) = 0%. Because the two bottlenecks are independent, sequence focused single-loop range(n) boundary practice before nested loop tracing.",
            "cleanDesignProtocol": "Hold loop body and rectangular 3x3 iteration structure constant across all cells, and sequence modular practice on exclusive range(n) endpoints followed by 2D loop state tracking.",
        },
    },
    {
        "activityId": "P05",
        "title": "Scenario 5: SQL JOIN Type & WHERE Filter DFA",
        "domainBadge": "Database Queries",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A database course runs a 2x2 query-writing DFA crossing Join Type (INNER JOIN vs. LEFT JOIN keeping unmatched customers) "
            "with Row Filter Location (No Filter vs. Filtering Right-Table Column):\n"
            "- Cell 00 (INNER, No Filter): List customers and order totals for matching orders.\n"
            "- Cell 10 (LEFT, No Filter): List all customers and order totals, showing NULL if no orders.\n"
            "- Cell 01 (INNER, Filter): List customers with matching orders from 2026.\n"
            "- Cell 11 (LEFT, Filter): List all customers, grouping by region with HAVING SUM(total) > 500 for 2026.\n\n"
            "After repairing Cell 11 to remove aggregation, query error rates are:\n"
            "INNER No Filter: 14% | LEFT No Filter: 18%\n"
            "INNER Filter: 16% | LEFT Filter: 62%\n"
            "The team concludes: 'Students fail LEFT JOIN syntax in general, so we should assign 20 unfiltered LEFT JOIN drills.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Added GROUP BY and HAVING SUM aggregation only to Cell 11",
                "requiredConcept": "Cell 11 introduces GROUP BY region and HAVING SUM(total) > 500 aggregation, which do not appear in Cells 00, 10, or 01.",
                "detectionKeywords": ["group by", "having", "sum", "aggregat", "region", "500", "cell 11", "confound"],
                "socraticQuestion": "Look at Cell 11 compared with Cells 01 and 10: what SQL clauses were added beyond LEFT JOIN and the 2026 filter?",
                "conciseDiagnosis": "Cell 11 adds GROUP BY and HAVING SUM(total) > 500 clauses absent from the other three cells, confounding LEFT JOIN filtering with aggregation.",
            },
            {
                "kcId": "KC2",
                "flawName": "Missed +42% super-additive interaction (WHERE null-rejection trap on LEFT JOIN)",
                "requiredConcept": "Unfiltered LEFT JOIN adds only +4% error (18% vs 14%), whereas combining LEFT JOIN + Right-Table Filter spikes error to 62% (+42% interaction: [62-16]-[18-14]=42%) because putting WHERE orders.year=2026 strips NULL rows instead of filtering inside ON; unfiltered LEFT JOIN drills miss the bottleneck.",
                "detectionKeywords": ["62", "18", "interact", "where", "on ", "on-", "null", "unfiltered", "both", "42", "combine"],
                "socraticQuestion": "Notice that unfiltered LEFT JOIN has only 18% error while filtered LEFT JOIN jumps to 62%: will 20 unfiltered LEFT JOIN drills fix why Cell 11 fails?",
                "conciseDiagnosis": "There is a +42% super-additive interaction (18% unfiltered vs. 62% filtered LEFT JOIN): learners put the 2026 condition in WHERE instead of ON, stripping NULLs. Practice must target ON-clause vs. WHERE-clause predicates.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 5)",
            "flaw1Fix": "Remove Aggregation from Cell 11 (KC 9.1): Rewrite Cell 11 as 'List all customers and their 2026 order totals, showing NULL if a customer has no 2026 orders' with zero GROUP BY or HAVING clauses.",
            "flaw2Fix": "Target the Interaction Bottleneck (KC 9.2): Main effects (+25% LEFT, +23% Filter) mask a +42% interaction ([62-16] - [18-14] = 42%). Unfiltered LEFT JOIN is already mastered (18% error); design contrasting exercises comparing ON o.year = 2026 vs. WHERE o.year = 2026 on LEFT JOINs.",
            "cleanDesignProtocol": "Match row-level SELECT columns across all 4 cells and target instruction directly at preserving NULL-extended rows via ON-clause predicates.",
        },
    },
    {
        "activityId": "P06",
        "title": "Scenario 6: Geometry Isosceles Angle DFA",
        "domainBadge": "High School Geometry",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A geometry team runs a 2x2 DFA on finding a missing angle in an isosceles triangle, crossing Figure Orientation "
            "(Upright Base at Bottom vs. Tilted 37 Degrees) with Given Angle Role (Vertex Angle Given vs. Base Angle Given):\n"
            "- Cell 00 (Upright, Vertex Given): Apex angle = 40 deg; find one base angle.\n"
            "- Cell 10 (Tilted, Vertex Given): Tilted isosceles triangle, apex angle = 40 deg; find one base angle.\n"
            "- Cell 01 (Upright, Base Given): Base angle = 40 deg; find apex angle.\n"
            "- Cell 11 (Tilted, Base Given): Tilted isosceles triangle inscribed inside a tangent circle; base angle = 40 deg; find exterior secant angle.\n\n"
            "Once Cell 11 is repaired to remove the circle/secant, error rates are:\n"
            "Upright Vertex Given: 12% | Tilted Vertex Given: 15%\n"
            "Upright Base Given: 16% | Tilted Base Given: 51%\n"
            "The team concludes: 'Tilting figures adds only 3% error (15% vs. 12%), so orientation does not matter; just review subtracting from 180 on upright triangles.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Circle tangent/secant theorem confounded into Cell 11",
                "requiredConcept": "Cell 11 embeds a tangent circle and asks for an exterior secant angle instead of the triangle's apex angle, introducing extra circle-geometry KCs.",
                "detectionKeywords": ["circle", "tangent", "secant", "exterior", "apex", "vertex", "inscrib", "cell 11", "confound"],
                "socraticQuestion": "Compare what Cell 11 draws and asks for ('tangent circle... exterior secant angle') with Cell 01 ('find apex angle'): what extra geometry theorems were added?",
                "conciseDiagnosis": "Cell 11 adds an inscribed tangent circle and asks for an exterior secant angle instead of the apex angle, confounding orientation and angle role with circle theorems.",
            },
            {
                "kcId": "KC2",
                "flawName": "Read only simple effect (15% vs 12%) and missed +32% Orientation x Role interaction",
                "requiredConcept": "Comparing only Cell 10 vs Cell 00 (15% vs 12%) ignores the Base-Given row (51% vs 16% = +35%), yielding a +19% Orientation main effect and a +32% interaction; students identify equal base angles visually by 'bottom horizontal corners' unless trained to locate opposite equal sides on tilted triangles.",
                "detectionKeywords": ["51", "16", "interact", "both", "base", "side", "equal", "tilted", "rotat", "32", "19", "marginal"],
                "socraticQuestion": "Look at the second row (Upright Base-Given 16% vs. Tilted Base-Given 51%): why did looking only at 15% vs. 12% miss the real bottleneck, and will upright-only drills fix it?",
                "conciseDiagnosis": "Reading only 15% vs. 12% missed the +32% interaction (Tilted Base-Given spikes to 51% vs. 16%): learners rely on 'bottom corners look equal' and need practice pairing angles opposite marked congruent sides on rotated figures.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 6)",
            "flaw1Fix": "Isolate Triangle Orientation in Cell 11 (KC 9.1): Present the standalone tilted isosceles triangle with marked congruent legs, base angle = 40 deg, and ask for the apex angle.",
            "flaw2Fix": "Compute Full Marginal & Interaction Effects (KC 9.2): Orientation main effect = +19% ([15+51]/2 - [12+16]/2), Role main effect = +20%, Interaction = (51 - 16) - (15 - 12) = +32%. Train learners to mark angles opposite congruent legs across varied rotations before applying 180 - 2(40).",
            "cleanDesignProtocol": "Keep triangle angle structure identical across all 4 cells and target perceptual-feature training on rotated triangles where a base angle is given.",
        },
    },
    {
        "activityId": "P07",
        "title": "Scenario 7: Bayesian Medical Base-Rate DFA",
        "domainBadge": "Statistical Reasoning",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A statistics team designs a 2x2 DFA on positive predictive value, crossing Numerical Format "
            "(Percentages vs. Natural Frequencies 'out of 1,000') with Base-Rate Salience (Standard Rare 1% vs. Common 40%):\n"
            "- Cell 00 (Percentage, Rare 1%): 1% prevalence, 90% sensitivity, 9% false-positive rate. Find P(Disease | Positive).\n"
            "- Cell 10 (Frequency, Rare 1%): 10 of 1,000 have disease; 9 test positive; 89 of 990 healthy test positive, and a pre-filled 2x2 tree diagram is drawn.\n"
            "- Cell 01 (Percentage, Common 40%): 40% prevalence, 90% sensitivity, 9% false-positive rate.\n"
            "- Cell 11 (Frequency, Common 40%): 400 of 1,000 have disease; 360 test positive; 54 of 600 healthy test positive (text only, no tree).\n\n"
            "After removing the tree diagram from Cell 10, error rates are:\n"
            "Percentage Rare: 76% | Frequency Rare: 28%\n"
            "Percentage Common: 44% | Frequency Common: 20%\n"
            "The team concludes: 'Because Frequency Rare still has 28% error vs. 20% in Frequency Common, natural frequencies barely help; we should drill algebraic memorization of Bayes formula.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Visual tree diagram confounded into Cell 10 only",
                "requiredConcept": "Cell 10 adds a pre-filled visual tree diagram while Cell 11 (and Cells 00/01) are text-only, confounding Natural Frequency format with external visual scaffolding.",
                "detectionKeywords": ["tree", "diagram", "visual", "cell 10", "text only", "scaffold", "confound"],
                "socraticQuestion": "Compare Cell 10 and Cell 11 carefully: besides Rare vs. Common prevalence, what visual aid appeared in Cell 10 alone?",
                "conciseDiagnosis": "Cell 10 bundles a pre-filled visual tree diagram absent from the other cells, confounding natural-frequency text with visual diagramming.",
            },
            {
                "kcId": "KC2",
                "flawName": "Ignored massive -36% Natural Frequency main effect and -24% interaction",
                "requiredConcept": "Natural Frequencies cut errors by 36 percentage points overall (24% vs 60%), with an even larger -48% drop on Rare base rates (76% -> 28%, a 24-point interaction); instruction should teach learners to translate percentage word problems into natural-frequency counts (e.g., per 1,000) before computing ratios.",
                "detectionKeywords": ["76", "28", "36", "48", "24", "frequenc", "1,000", "1000", "translate", "convert", "count"],
                "socraticQuestion": "Compare the Percentage vs. Frequency columns across both rows (76% vs. 28% and 44% vs. 20%): how big is the Frequency main effect, and how can learners bridge Percentage problems?",
                "conciseDiagnosis": "Natural Frequencies reduce error by -36% overall (and -48% on rare base rates: 76% to 28%); teach learners to convert percentage inputs into a 1,000-person frequency table rather than rote formula memorization.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 7)",
            "flaw1Fix": "Remove Visual Tree from Cell 10 (KC 9.1): Present all four cells as text-only problem statements (or include the same blank structure across all four) so Format and Prevalence vary orthogonally.",
            "flaw2Fix": "Leverage the -36% Frequency Advantage (KC 9.2): Format main effect = -36% ([28+20]/2 - [76+44]/2 = 24% - 60%), Prevalence main effect = -20%, Interaction = 24%. Scaffold progressive translation from percentages into natural-frequency sets ('Imagine 1,000 patients...') especially under rare base rates.",
            "cleanDesignProtocol": "Keep presentation modality text-only across all 4 cells and train percentage-to-frequency representation conversion.",
        },
    },
    {
        "activityId": "P08",
        "title": "Scenario 8: Fraction Subtraction Mixed-Number DFA",
        "domainBadge": "Middle School Math",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A math team runs a 2x2 DFA on fraction subtraction crossing Denominator Relation (Like vs. Unlike Denominators) "
            "with Whole-Number Borrowing (No Borrowing: first fraction part larger vs. Borrowing Needed: first fraction part smaller):\n"
            "- Cell 00 (Like, No Borrow): 4 5/8 - 1 2/8\n"
            "- Cell 10 (Unlike, No Borrow): 4 3/4 - 1 1/2 (note: 3/4 > 1/2)\n"
            "- Cell 01 (Like, Borrow): 4 2/8 - 1 5/8\n"
            "- Cell 11 (Unlike, Borrow): 4 3/4 - 1 1/3\n\n"
            "After fixing Cell 11 so borrowing is genuinely required (e.g., 4 1/4 - 1 2/3), error rates are:\n"
            "Like No Borrow: 8% | Unlike No Borrow: 14%\n"
            "Like Borrow: 42% | Unlike Borrow: 48%\n"
            "The team concludes: 'Students fail Cell 11 (48% error) primarily because finding least common denominators is too hard, so we should double LCD worksheet practice.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Cell 11 failed to instantiate Borrowing (3/4 > 1/3 requires no borrow)",
                "requiredConcept": "In Cell 11 (4 3/4 - 1 1/3), 3/4 = 9/12 is GREATER than 1/3 = 4/12, so no borrowing is needed; Cell 11 accidentally duplicates Cell 10 (Unlike, No Borrow).",
                "detectionKeywords": ["3/4", "1/3", "9/12", "4/12", "greater", "larger", "no borrow", "not require", "doesn't borrow", "cell 11"],
                "socraticQuestion": "Convert the fractional parts of Cell 11 (3/4 and 1/3) to twelfths: is 9/12 smaller than 4/12, or did Cell 11 fail to require borrowing?",
                "conciseDiagnosis": "In 4 3/4 - 1 1/3, 9/12 > 4/12 so zero borrowing occurs; Cell 11 must have a smaller first fraction part (such as 4 1/4 - 1 2/3) to instantiate Borrowing.",
            },
            {
                "kcId": "KC2",
                "flawName": "Blamed +6% LCD factor instead of +34% Whole-Number Borrowing bottleneck",
                "requiredConcept": "Unlike Denominators add only +6% error (31% vs 25%), whereas Borrowing adds +34% error (45% vs 11%) with 0% interaction ([48-42]-[14-8]=0%); instruction must target regrouping 1 whole into n/n fractional units (e.g., rewriting 4 2/8 as 3 10/8), not extra LCD drills.",
                "detectionKeywords": ["34", "6%", "borrow", "regroup", "whole", "lcd", "denominator", "0%", "zero", "42"],
                "socraticQuestion": "Compare the Borrowing main effect (45% vs. 11% error) against the Unlike-Denominator main effect (31% vs. 25% error): which cognitive step is actually causing most mistakes?",
                "conciseDiagnosis": "Borrowing drives a +34% error jump (45% vs. 11%) while Unlike Denominators add just +6% (0% interaction); focus instruction on regrouping 1 whole as n/n rather than extra LCD worksheets.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 8)",
            "flaw1Fix": "Ensure Cell 11 Requires Regrouping (KC 9.1): Replace 4 3/4 - 1 1/3 with 4 1/4 - 1 2/3 (since 3/12 < 8/12) so Borrowing is truly active alongside Unlike Denominators.",
            "flaw2Fix": "Target Whole-to-Fraction Regrouping (KC 9.2): Borrowing main effect = +34% ([42+48]/2 - [8+14]/2), Denominator main effect = +6%, Interaction = 0%. Dedicate step-level tutor hints and practice to decomposing 1 whole into n/n (e.g., 4 1/4 = 3 + 4/4 + 1/4 = 3 5/4) before subtracting.",
            "cleanDesignProtocol": "Verify fraction inequalities across all 4 cells and concentrate instructional practice on mixed-number regrouping.",
        },
    },
    {
        "activityId": "P09",
        "title": "Scenario 9: Chemistry Stoichiometry DFA",
        "domainBadge": "General Chemistry",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A chemistry team runs a 2x2 DFA on predicting product yield, crossing Reactant Input Unit (Moles Given vs. Grams Given "
            "requiring molar mass) with Stoichiometric Setup (Excess Reactant Specified vs. Limiting Reactant Unspecified):\n"
            "- Cell 00 (Moles, Excess Specified): 2H2 + O2 -> 2H2O; given 4 mol H2 and excess O2, find mol H2O.\n"
            "- Cell 10 (Grams, Excess Specified): 2H2 + O2 -> 2H2O; given 8 g H2 (M=2 g/mol) and excess O2, find mol H2O.\n"
            "- Cell 01 (Moles, Limiting Unspecified): 2H2 + O2 -> 2H2O; given 4 mol H2 and 3 mol O2, find mol H2O.\n"
            "- Cell 11 (Grams, Limiting Unspecified): Unbalanced H2 + O2 -> H2O; given 8 g H2 and 96 g O2 (no molar masses provided), find grams H2O.\n\n"
            "After fixing Cell 11 on a clean test, error rates are:\n"
            "Moles + Excess: 10% | Grams + Excess: 16%\n"
            "Moles + Limiting: 44% | Grams + Limiting: 52%\n"
            "The team concludes: 'Because Grams + Limiting hits 52% error vs. 10% in Moles + Excess, gram-to-mole conversion is the main barrier; drill periodic-table molar mass lookups.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Unbalanced equation, omitted molar masses, and grams-output confounded into Cell 11",
                "requiredConcept": "Cell 11 leaves the chemical equation unbalanced, withholds molar masses, and asks for grams H2O instead of moles H2O, adding three extra steps absent from Cells 00, 10, and 01.",
                "detectionKeywords": ["unbalanc", "balanc", "molar mass", "grams h2o", "mol h2o", "output", "provided", "cell 11", "confound"],
                "socraticQuestion": "Check Cell 11 against Cells 10 and 01: besides giving both reactants in grams, what three extra changes crept into the equation, given constants, and requested output unit?",
                "conciseDiagnosis": "Cell 11 uses an unbalanced equation, omits molar masses, and asks for grams H2O instead of moles H2O, confounding the 2x2 contrast.",
            },
            {
                "kcId": "KC2",
                "flawName": "Compared diagonal extremes (52% vs 10%) and misidentified +7% Grams effect over +35% Limiting-Reactant effect",
                "requiredConcept": "Comparing Cell 11 to Cell 00 (52% vs 10%) conflates both factors; marginal main effects show Limiting Reactant adds +35% error (48% vs 13%) while Grams-to-Moles adds only +7% (34% vs 27%) with minimal interaction (+2%); instruction should target mole-to-coefficient ratio comparison to identify the limiting reactant.",
                "detectionKeywords": ["35", "7%", "limiting", "ratio", "coefficient", "diagonal", "cell 00", "44", "16", "molar mass"],
                "socraticQuestion": "Separate the two marginal main effects (Grams vs. Moles: 34% vs. 27%; Limiting vs. Excess: 48% vs. 13%): why did comparing 52% to 10% point to the wrong instructional drill?",
                "conciseDiagnosis": "Comparing 52% vs. 10% conflated both factors: Grams adds only +7% error whereas Limiting Reactant adds +35% (interaction +2%). Target dividing reactant moles by stoichiometric coefficients to identify the limiting reagent.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 9)",
            "flaw1Fix": "Standardize Equation, Constants & Output in Cell 11 (KC 9.1): Keep balanced '2H2 + O2 -> 2H2O', supply M(H2)=2 g/mol and M(O2)=32 g/mol, and ask for 'mol H2O' just like Cells 00, 10, and 01.",
            "flaw2Fix": "Compute Marginal Main Effects Properly (KC 9.2): Limiting-Reactant main effect = +35% ([44+52]/2 - [10+16]/2), Grams main effect = +7% ([16+52]/2 - [10+44]/2), Interaction = (52-44)-(16-10) = +2%. Focus tutor scaffolding on comparing mol/coefficient ratios rather than molar-mass arithmetic.",
            "cleanDesignProtocol": "Hold balanced reaction, provided molar masses, and mole output constant across cells, and focus practice on limiting-reactant mole-ratio comparison.",
        },
    },
    {
        "activityId": "P10",
        "title": "Scenario 10: Physics Kinematics Graph-to-Motion DFA",
        "domainBadge": "Introductory Physics",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A physics team runs a 2x2 DFA on finding displacement over 4 seconds, crossing Input Representation "
            "(Algebraic Velocity Formula vs. Velocity-Time Graph) with Acceleration Sign (Positive Speeding Up vs. Negative Slowing Down):\n"
            "- Cell 00 (Formula, Positive): v(t) = 2 + 3t from t=0 to 4 s; find displacement.\n"
            "- Cell 10 (Graph, Positive): Straight line v(t) from 2 m/s at t=0 to 14 m/s at t=4 s; find displacement.\n"
            "- Cell 01 (Formula, Negative): v(t) = 14 - 3t from t=0 to 4 s; find displacement.\n"
            "- Cell 11 (Graph, Negative): Straight line v(t) from 10 m/s at t=0 to -6 m/s at t=4 s (crossing v=0 at t=2.5 s); find total distance walked.\n\n"
            "Once Cell 11 is matched to v(t) from 14 m/s down to 2 m/s asking for displacement, error rates are:\n"
            "Formula Positive: 18% | Graph Positive: 20%\n"
            "Formula Negative: 22% | Graph Negative: 56%\n"
            "The team concludes: 'Graph reading and negative signs add small equal penalties, so assign more positive-slope area-under-curve worksheets.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Zero-crossing direction reversal and distance-vs-displacement confounded into Cell 11",
                "requiredConcept": "Cell 11 changes endpoints (10 to -6 m/s so velocity crosses zero into negative direction) and switches the question from net displacement to total distance walked.",
                "detectionKeywords": ["cross", "zero", "-6", "distance", "displacement", "14", "2 m/s", "direction", "cell 11", "confound"],
                "socraticQuestion": "Compare Cell 01 (14 down to 2 m/s, find displacement) with Cell 11 (10 down to -6 m/s, find total distance walked): what two extra changes entered Cell 11?",
                "conciseDiagnosis": "Cell 11 introduces a v=0 sign reversal (10 to -6 m/s) and asks for scalar distance instead of displacement, breaking numerical and conceptual equivalence with Cell 01.",
            },
            {
                "kcId": "KC2",
                "flawName": "Missed +32% Graph x Negative-Slope interaction (slope-height confusion on downward velocity graphs)",
                "requiredConcept": "Graph Positive is 20% vs 18% (+2%), whereas Graph Negative jumps to 56% vs 22% (+34%), a +32% interaction; learners confuse a downward-sloping positive velocity line with 'moving backward/subtracting area' and need targeted practice distinguishing v>0 (forward motion) from dv/dt<0 (negative slope) when computing trapezoid area.",
                "detectionKeywords": ["56", "22", "20", "32", "interact", "downward", "negative", "slope", "trapezoid", "area", "positive-slope"],
                "socraticQuestion": "If Graph Positive already has low error (20%), why does Graph Negative spike to 56%, and would more positive-slope graph worksheets address that misconception?",
                "conciseDiagnosis": "A +32% interaction ([56-22] - [20-18]) shows errors spike specifically on downward-sloping v-t graphs (56%): learners misread negative slope as negative displacement. Contrast positive velocity height vs. negative slope on decelerating v-t graphs.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 10)",
            "flaw1Fix": "Match Endpoints & Target Quantity in Cell 11 (KC 9.1): Plot v(t) linearly from 14 m/s at t=0 to 2 m/s at t=4 s and ask for net displacement, matching Cell 01's exact kinematics.",
            "flaw2Fix": "Target the Graph x Negative-Slope Interaction (KC 9.2): Graph main effect = +18%, Negative-slope main effect = +20%, Interaction = (56 - 22) - (20 - 18) = +32%. Positive-slope graphs are already mastered (20% error); design targeted practice computing positive trapezoid area under downward-sloping v(t) > 0 lines.",
            "cleanDesignProtocol": "Equate initial/final velocities (14 to 2 m/s) and displacement prompt across cells, and target instruction at separating graph height (v > 0) from graph slope (a < 0).",
        },
    },
    {
        "activityId": "P11",
        "title": "Scenario 11: Sentence Comprehension Relative-Clause DFA",
        "domainBadge": "Academic Reading & ESL",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A language-learning team runs a 2x2 DFA on identifying 'who performed the action' in academic English, crossing "
            "Clause Extraction (Subject-Extracted 'that [verb] NP' vs. Object-Extracted 'that NP [verb]') with Main Verb Voice "
            "(Active vs. Passive):\n"
            "- Cell 00 (Subject Clause, Active): 'The senator that praised the reporter wrote the bill.'\n"
            "- Cell 10 (Object Clause, Active): 'The senator that the reporter praised wrote the bill.'\n"
            "- Cell 01 (Subject Clause, Passive): 'The senator that praised the reporter was interviewed by the host.'\n"
            "- Cell 11 (Object Clause, Passive): 'Unless the committee intervened, the legislation that the lobbyist drafted was vetoed.'\n\n"
            "After rewriting Cell 11 with the matched animate nouns ('senator/reporter/host') and no 'Unless' clause, error rates are:\n"
            "Subject Active: 9% | Object Active: 37%\n"
            "Subject Passive: 15% | Object Passive: 45%\n"
            "The team concludes: 'Passive voice is the primary culprit behind the 45% error rate, so spend most class time converting simple active sentences to passive.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Added conditional 'Unless' clause and switched animate/inanimate nouns in Cell 11",
                "requiredConcept": "Cell 11 prepends a subordinate 'Unless...' conditional clause and replaces reversible animate nouns (senator/reporter) with inanimate 'legislation' (semantic plausibility cue), confounding syntax with extra clauses and animacy.",
                "detectionKeywords": ["unless", "legislation", "inanimate", "animate", "senator", "plausib", "conditional", "clause", "cell 11", "confound"],
                "socraticQuestion": "Compare Cell 11 to Cells 00-01: besides Object Clause + Passive Voice, what changed about the opening clause and 'legislation' vs. 'senator'?",
                "conciseDiagnosis": "Cell 11 adds an 'Unless...' conditional clause and switches to inanimate 'legislation' (giving away who drafted what semantically), confounding syntactic structure.",
            },
            {
                "kcId": "KC2",
                "flawName": "Blamed +7% Passive Voice effect instead of +29% Object-Relative Clause main effect",
                "requiredConcept": "Object-Extracted Relative Clauses add +29% error ([37+45]/2 - [9+15]/2 = 41% - 12%), whereas Passive Voice adds only +7% (30% vs 23%) with near-zero interaction (+2%); instruction should target parsing center-embedded object-relative clauses ('The X [that the Y verbed]...'), not simple passive drills.",
                "detectionKeywords": ["29", "28", "30", "7%", "6%", "object", "relative", "embedded", "passive", "37", "15"],
                "socraticQuestion": "Compute the marginal main effect of Object vs. Subject Clause (41% vs. 12%) and compare it to Passive vs. Active Voice (30% vs. 23%): which syntactic structure actually drives most errors?",
                "conciseDiagnosis": "Object-extracted relative clauses drive a +29% error increase (41% vs. 12%) while Passive Voice adds only +7% (interaction +2%); target unpacking center-embedded 'that NP verbed' clauses.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 11)",
            "flaw1Fix": "Match Lexical Nouns & Clause Count in Cell 11 (KC 9.1): Use 'The senator that the reporter praised was interviewed by the host' so reversible animate nouns and clause count match Cells 00, 10, and 01.",
            "flaw2Fix": "Focus Instruction on the +29% Object-Clause Bottleneck (KC 9.2): Object-Clause main effect = +29%, Passive main effect = +7%, Interaction = (45-15)-(37-9) = +2%. Prioritize bracket-and-agent mapping drills on center-embedded object-relative clauses.",
            "cleanDesignProtocol": "Keep reversible animate noun triples identical across Latin-square forms and focus practice on parsing object-extracted relative clauses.",
        },
    },
    {
        "activityId": "P12",
        "title": "Scenario 12: Financial Accounting Accrual Adjustment DFA",
        "domainBadge": "Business & Accounting",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "An accounting team runs a 2x2 DFA on year-end adjusting entries, crossing Cash Timing "
            "(Deferral: Cash Paid/Received Earlier vs. Accrual: Cash Paid/Received Later) with Multi-Month Proration "
            "(Full Period Given vs. Partial-Year Month Counting Required):\n"
            "- Cell 00 (Deferral, Full Period): $1,200 prepaid insurance used in full this year; record expense.\n"
            "- Cell 10 (Accrual, Full Period): $1,200 wages earned this year to be paid in January; record expense.\n"
            "- Cell 01 (Deferral, Prorated): $1,200 12-month policy bought Oct 1; record Dec 31 adjusting entry.\n"
            "- Cell 11 (Accrual, Prorated): $10,000 note borrowed Oct 1 at 9% annual interest compounded quarterly with a 2% origination fee; record Dec 31 entry.\n\n"
            "After simplifying Cell 11 to a $1,200 12-month service contract started Oct 1 billed next Oct, error rates are:\n"
            "Deferral Full: 12% | Accrual Full: 16%\n"
            "Deferral Prorated: 38% | Accrual Prorated: 42%\n"
            "The team concludes: 'Accruals are inherently confusing (42% error), so replace proration timelines with flashcards defining Accrual vs. Deferral.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Compound interest rate and origination-fee math confounded into Cell 11",
                "requiredConcept": "Cell 11 introduces percentage interest (9%), quarterly compounding, and a 2% loan origination fee instead of a simple $1,200 12-month linear amount matching Cell 01.",
                "detectionKeywords": ["interest", "9%", "compound", "quarterly", "fee", "2%", "10,000", "1,200", "cell 11", "confound"],
                "socraticQuestion": "Compare the financial arithmetic in Cell 01 ($1,200 over 12 months from Oct 1) with Cell 11 (9% quarterly compound interest + 2% fee): what extra KCs entered Cell 11?",
                "conciseDiagnosis": "Cell 11 introduces compound percentage interest and loan origination fees absent from Cell 01, confounding accrual proration with financial-math formulas.",
            },
            {
                "kcId": "KC2",
                "flawName": "Misattributed +26% Proration timeline bottleneck (Oct 1 -> Dec 31 = 3 months, not 2) to +4% Accrual label",
                "requiredConcept": "Accrual vs Deferral adds only +4% error (29% vs 25%), while Partial-Year Month Proration adds +26% error (40% vs 14%) with 0% interaction ([42-38]-[16-12]=0%), typically from miscounting Oct 1 to Dec 31 as 2 months instead of 3; keep and strengthen inclusive month-counting timelines rather than vocabulary flashcards.",
                "detectionKeywords": ["26", "4%", "prorat", "month", "timeline", "oct", "3 month", "0%", "zero", "flashcard"],
                "socraticQuestion": "Compare the Accrual vs. Deferral difference (+4%) against the Prorated vs. Full-Period difference (+26%): would vocabulary flashcards fix why students miss Oct 1 to Dec 31 entries?",
                "conciseDiagnosis": "Proration drives a +26% main effect while Accrual vs. Deferral adds only +4% (0% interaction); target inclusive month-span counting (Oct, Nov, Dec = 3/12) with visual timelines, not definition flashcards.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked DFA Audit & Redesign (Scenario 12)",
            "flaw1Fix": "Match Linear Dollar Structure in Cell 11 (KC 9.1): Use '$1,200 12-month maintenance service begun Oct 1, cash payable upon completion next year; record Dec 31 entry' matching Cell 01's exact $1,200 * (3/12) arithmetic.",
            "flaw2Fix": "Target Inclusive Month-Counting Proration (KC 9.2): Proration main effect = +26% ([38+42]/2 - [12+16]/2), Accrual main effect = +4%, Interaction = 0%. Provide interactive timeline scaffolds highlighting inclusive partial-year months (Oct 1 through Dec 31 = 3 months).",
            "cleanDesignProtocol": "Keep $1,200 12-month linear terms constant across all 4 cells and focus tutor feedback on inclusive month-span proration.",
        },
    },
]
