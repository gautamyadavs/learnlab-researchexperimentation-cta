"""
Forms A and B (20 disjoint assessment items: LO-Q01A..LO-Q10A and LO-Q01B..LO-Q10B)
for Study 3 (writing_los_v1 — CMU 05-823 Module 4.1: Writing Measurable Learning Objectives).

Each 10-item form contains strictly:
- 6 4-option MCQs (Q01..Q06, 1.0 pt each): 3 KC_LO_4_1A + 3 KC_LO_4_1B alternating
- 4 1-sentence Open-Ended rewrites (Q07..Q10, 0 / 0.5 / 1.0 pt each): 2 KC_LO_4_1A + 2 KC_LO_4_1B alternating
Total = 10.0 max points per form (5.0 pts KC_LO_4_1A + 5.0 pts KC_LO_4_1B).
"""

# Shared regex building blocks for deterministic guardrails (applied on top of Gemini 2.5 Flash & in fallback)
BANNED_INSTRUCTOR_PATTERNS = [
    r"^\s*(?:teach|lecture|instruct|provide|present|expose|introduce|demonstrate\s+to|show\s+students|cover)\b",
    r"\b(?:instructor|teacher|professor|facilitator)\s+will\b",
    r"\b(?:organize|facilitate|host)\s+a\s+(?:class|group|peer|small-group)\s+discussion\b",
]

BANNED_ACTIVITY_PATTERNS = [
    r"\b(?:students?|learners?|trainees?|participants?|nurses?|analysts?)\s+will\s+(?:watch|attend|listen\s+to|sit\s+through|click\s+through|read\s+chapter|complete\s+worksheet|participate\s+in\s+a?\s*(?:group\s+|class\s+|peer\s+)?discussion)\b",
]

# Matches when the learner's primary verb after 'will (be able to)?' is solely a covert mental/affective verb
BANNED_COVERT_VERB_PATTERNS = [
    r"\bwill\s+(?:be\s+able\s+to\s+)?(?:thoroughly\s+|deeply\s+|fully\s+|better\s+|clearly\s+)?(?:understand|comprehend|appreciate|learn(?:\s+about)?|know(?:\s+about|\s+how)?|grasp|internalize|memorize|familiarize\s+themselves\s+with|be(?:come)?\s+(?:aware|familiar|comfortable|acquainted))\b(?!\s+.*\b(?:and|by)\s+(?:explain|identify|classify|predict|calculate|solve|rewrite|compare|analyze|evaluate|design|diagnose|construct|select|justify)\w*)",
    r"^\s*(?:understand|comprehend|appreciate|learn(?:\s+about)?|know(?:\s+about)?|grasp|memorize|be(?:come)?\s+(?:aware|familiar))\b",
]

BANNED_ROTE_DOWNGRADE_PATTERNS = [
    r"\bwill\s+(?:be\s+able\s+to\s+)?(?:list|recite|memorize|name|state\s+the\s+(?:formula|definition|rule))\b(?!\s+.*\b(?:explain|predict|apply|calculate|solve|rewrite|classify|compare|analyze|evaluate|justify|diagnose)\w*)",
]

BANNED_PRIOR_INSTRUCTION_CONDITION_PATTERNS = [
    r"\b(?:after|upon|following)\s+(?:watching|reading|attending|completing|viewing|listening\s+to)\s+(?:lecture|chapter|module|unit|lab|workshop|video|slides?)\b",
    r"\bscore\s+(?:at\s+least\s+)?\d+%\s+on\s+(?:the\s+)?(?:quiz|exam|midterm|final|unit\s+test|test)\b",
]

OBSERVABLE_LO1_VERBS = r"\b(?:identify|predict|explain|classify|describe|compare|contrast|calculate|solve|apply|rewrite|convert|select|justify|diagnose|evaluate|analyze|paraphrase|summarize|determine|construct|list|distinguish|flag|locate|fix|debug)\w*\b"


QUIZ_ITEMS_AB = [
    # ==================== FORM A (Silent Pre-Test: 6 MCQ + 4 Open-Ended) ====================
    {
        "activityId": "LO-Q01A",
        "formId": "Form_A",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_multiple_choice",
        "title": "Distinguishing Learner Outcomes from Activities and Teaching",
        "stem": (
            "An instructor is designing an online public-health module on foodborne outbreak investigations. "
            "Which statement is a learner-centered, measurable learning objective rather than an instructional activity or covert goal?"
        ),
        "choices": [
            (
                "a",
                "Students will identify the probable contaminated food source from an outbreak attack-rate table.",
                True,
                "Correct. Naming students as the actor and requiring them to identify a source from an attack-rate table states an overt, assessable post-lesson capability.",
            ),
            (
                "b",
                "Provide public-health students with three historical foodborne outbreak case studies and attack-rate tables.",
                False,
                "Not quite. Providing case studies describes what the instructor supplies during teaching rather than what students will be able to do afterward.",
            ),
            (
                "c",
                "Students will participate in a small-group discussion about recent restaurant foodborne outbreak investigations.",
                False,
                "Not quite. Participating in a group discussion describes a classroom learning activity rather than an observable capability assessed after instruction.",
            ),
            (
                "d",
                "Students will appreciate how rapid outbreak investigations protect vulnerable populations from foodborne illness.",
                False,
                "Not quite. Although student-directed, 'appreciate' refers to an internal attitude that cannot be directly observed or measured on an assessment.",
            ),
        ],
        "explanation": "A measurable objective (LO 4.1a) states what the learner can observably perform after instruction, avoiding instructor actions ('provide'), classroom activities ('participate in discussion'), and covert verbs ('appreciate').",
    },
    {
        "activityId": "LO-Q02A",
        "formId": "Form_A",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_multiple_choice",
        "title": "Aligning Objectives with KLI Principles vs. Facts and Skills",
        "stem": (
            "In a physics unit on ideal gases, the instructional goal is for learners to master a KLI principle "
            "connecting gas temperature and pressure in a sealed rigid container. Which objective best aligns with that KLI category?"
        ),
        "choices": [
            (
                "a",
                "Given a sealed rigid container, students will explain why heating the gas increases wall pressure.",
                True,
                "Correct. Asking students to explain how and why heating changes pressure in a sealed container directly assesses causal KLI principle sense-making.",
            ),
            (
                "b",
                "Given a sealed rigid container diagram, students will state the symbol used for gas pressure.",
                False,
                "Not quite. Stating a single notation symbol targets constant KLI fact recall rather than causal sense-making about gas temperature and pressure.",
            ),
            (
                "c",
                "Given numeric values for moles, volume, and temperature, students will compute gas pressure in kilopascals.",
                False,
                "Not quite. Plugging numbers into an equation measures procedural calculation skill rather than verbal causal explanation of the underlying ideal-gas principle.",
            ),
            (
                "d",
                "After watching the gas-law demo, students will understand how gas temperature relates to container pressure.",
                False,
                "Not quite. 'Understand' is an unobservable mental verb and 'After watching the demo' states prior instruction rather than an assessment condition.",
            ),
        ],
        "explanation": "Under KLI (LO 4.1b), principles require verbal causal sense-making verbs such as 'explain' or 'predict why', whereas 'state' targets facts and routine plug-in computation targets procedural skills.",
    },
    {
        "activityId": "LO-Q03A",
        "formId": "Form_A",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_multiple_choice",
        "title": "Diagnosing Why Covert Mental Verbs Fail Observability",
        "stem": (
            "A course author drafts the objective: 'Students will comprehend how wetland buffers reduce downstream nutrient runoff.' "
            "Why does this draft require revision before it can guide assessment design?"
        ),
        "choices": [
            (
                "a",
                "The verb 'comprehend' names an internal mental state rather than an observable student performance.",
                True,
                "Correct. 'Comprehend' occurs privately inside the learner's head, so an assessor must specify an overt action like 'explain' or 'predict' to infer mastery.",
            ),
            (
                "b",
                "The verb 'comprehend' frames an instructor teaching duty rather than naming students as the audience.",
                False,
                "Not quite. The draft already names 'Students' as the audience; the flaw is that 'comprehend' is covert and cannot be observed directly.",
            ),
            (
                "c",
                "The draft omits a grammatical verb altogether and lists wetland nutrient runoff as a bare topic.",
                False,
                "Not quite. 'Comprehend' is grammatically a verb, so a verb is present; the problem is that 'comprehend' is unobservable.",
            ),
            (
                "d",
                "The draft bundles four unrelated environmental science units into a compound multi-skill checklist.",
                False,
                "Not quite. Wetland buffers reducing nutrient runoff is a single focused relationship; only the covert verb 'comprehend' blocks direct measurement.",
            ),
        ],
        "explanation": "In KLI and ABCD (LO 4.1a), knowledge is covert, so learning objectives must replace internal-state verbs ('comprehend', 'understand', 'know') with overt assessment behaviors.",
    },
    {
        "activityId": "LO-Q04A",
        "formId": "Form_A",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_multiple_choice",
        "title": "Operationalizing Revised Bloom's Category 2 (Understand)",
        "stem": (
            "In Revised Bloom's Taxonomy, Category 2 is labeled 'Understand' and includes cognitive processes like classifying, "
            "paraphrasing, inferring, and explaining. How should a designer write an objective targeting Category 2?"
        ),
        "choices": [
            (
                "a",
                "Select a specific observable Category 2 process verb such as 'classify' or 'paraphrase' new examples.",
                True,
                "Correct. Category 2's header 'Understand' is a broad taxonomy label, whereas specific sub-verbs like 'classify' or 'paraphrase' define observable evidence.",
            ),
            (
                "b",
                "Write 'students will understand' directly in the objective because 'Understand' appears as Category 2's title.",
                False,
                "Not quite. Using the broad category header 'understand' leaves the assessment task ambiguous across paraphrasing, classifying, or causal explaining.",
            ),
            (
                "c",
                "Replace Category 2 goals with 'recall verbatim definitions' so each objective stays easy to score.",
                False,
                "Not quite. Substituting verbatim recall drops the cognitive demand down to Category 1 (Remember) instead of measuring meaning construction.",
            ),
            (
                "d",
                "Require learners to invent an original research apparatus because Category 2 demands novel product creation.",
                False,
                "Not quite. Inventing an original product belongs to Category 6 (Create), exceeding the meaning-construction scope of Category 2.",
            ),
        ],
        "explanation": "Revised Bloom's Taxonomy (LO 4.1b) uses 'Understand' as a category umbrella; measurable Category 2 objectives use concrete sub-process verbs (interpret/paraphrase, exemplify, classify, summarize, infer, compare, explain).",
    },
    {
        "activityId": "LO-Q05A",
        "formId": "Form_A",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_multiple_choice",
        "title": "Scoping Broad Goals to a Single Coherent Knowledge Component",
        "stem": (
            "An study-skills instructor drafts the lesson goal: 'Better self-regulated learning.' "
            "Applying KLI's granularity principle, which revision best scopes this goal to a single assessable skill?"
        ),
        "choices": [
            (
                "a",
                "When studying a worked example, students will generate a written self-explanation justifying each solution step.",
                True,
                "Correct. Generating step justifications while studying a worked example isolates one specific, observable self-regulated learning skill.",
            ),
            (
                "b",
                "Students will plan schedules, monitor comprehension, manage test anxiety, and lead peer study groups.",
                False,
                "Not quite. Bundling scheduling, comprehension monitoring, anxiety management, and group leadership packs four distinct skills into one compound goal.",
            ),
            (
                "c",
                "Students will become stronger, more independent self-regulated learners across their university coursework.",
                False,
                "Not quite. 'Become stronger, more independent learners' remains as broad and unobservable as 'Better self-regulated learning'.",
            ),
            (
                "d",
                "Introduce first-year students to evidence-based self-regulated learning strategies during orientation week.",
                False,
                "Not quite. 'Introduce first-year students to...' describes an instructor orientation activity rather than a student-centered skill.",
            ),
        ],
        "explanation": "KLI (LO 4.1a, M04.1a Slides 14-15) specifies that umbrella goals like 'Better self-regulated learning' encompass dozens of skills and must be narrowed to one observable KC such as self-explanation.",
    },
    {
        "activityId": "LO-Q06A",
        "formId": "Form_A",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_multiple_choice",
        "title": "Identifying Valid ABCD Conditions and Mastery Criteria",
        "stem": (
            "Consider the objective: 'Given an unlabeled 12-lead ECG strip without reference notes, paramedic trainees will "
            "classify the cardiac rhythm within 30 seconds.' What role does 'without reference notes' serve in ABCD?"
        ),
        "choices": [
            (
                "a",
                "It specifies part of the Condition by defining what support is withheld during task performance.",
                True,
                "Correct. In ABCD, the Condition states the inputs, tools, and resource constraints ('Given an unlabeled ECG strip without reference notes') present during assessment.",
            ),
            (
                "b",
                "It specifies the Audience by narrowing which paramedic trainees qualify for advanced certification.",
                False,
                "Not quite. 'Paramedic trainees' identifies the Audience, whereas 'without reference notes' defines the testing environment Condition.",
            ),
            (
                "c",
                "It specifies the Behavior by naming the overt classification action trainees perform on the strip.",
                False,
                "Not quite. 'Classify the cardiac rhythm' is the Behavior, while 'without reference notes' sets a resource Condition.",
            ),
            (
                "d",
                "It specifies the Degree by setting the speed threshold required for acceptable rhythm classification.",
                False,
                "Not quite. 'Within 30 seconds' sets the speed Degree, whereas 'without reference notes' defines the support Condition.",
            ),
        ],
        "explanation": "Under Mager's ABCD model (LO 4.1b), Condition (C) captures both provided task inputs and permitted/withheld tools during performance, while 'within 30 seconds' is Degree (D).",
    },
    {
        "activityId": "LO-Q07A",
        "formId": "Form_A",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Fixing Instructor Framing & Covert Verb (Cell Transport)",
        "stem": (
            "Context: Introductory biology lesson on cell transport (target skill: predicting the direction of net water movement across a semipermeable membrane).\n"
            "Flawed Draft: 'Show students a potato-core lab demo and have them discuss and understand osmosis.'\n"
            "Task: Rewrite this draft as one concise, learner-centered, measurable 1-sentence learning objective."
        ),
        "inputPlaceholder": "Given ..., students will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given solute concentrations on both sides of a semipermeable membrane, students will predict the direction of net water movement.",
        "rubricCriteria": [
            {
                "criterionId": "C1_LEARNER_OUTCOME",
                "label": "Learner-centered post-instruction outcome (0.5 pt)",
                "requiredConcept": "Frames the learner (e.g., students/learners) performing a post-instruction capability rather than an instructor demo ('show students') or classroom discussion activity.",
                "points": 0.5,
                "detectionKeywords": ["students", "learners", "predict", "determine", "identify", "explain", "water"],
                "requiredConceptGroups": [
                    r"\b(?:students?|learners?)\b",
                    r"\b(?:water|osmosis|membrane|solute|concentration|flow|movement)\w*\b",
                ],
                "disallowedPatterns": BANNED_INSTRUCTOR_PATTERNS + BANNED_ACTIVITY_PATTERNS,
                "feedbackIfMissing": "Make the learner the subject performing an assessable outcome rather than describing an instructor demo or class discussion.",
            },
            {
                "criterionId": "C2_OBSERVABLE_SINGLE_SKILL",
                "label": "Observable action verb targeting water-movement prediction (0.5 pt)",
                "requiredConcept": "Replaces covert 'understand' with an overt, observable action verb (such as predict, determine, identify, or explain) focused on water movement/osmosis.",
                "points": 0.5,
                "detectionKeywords": ["predict", "determine", "identify", "explain", "direction", "movement", "flow"],
                "requiredConceptGroups": [
                    OBSERVABLE_LO1_VERBS,
                    r"\b(?:water|osmosis|membrane|solute|direction|movement|flow)\w*\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS + BANNED_INSTRUCTOR_PATTERNS,
                "feedbackIfMissing": "Replace covert verbs like 'understand' with an overt observable verb (e.g., 'predict the direction of net water movement').",
            },
        ],
        "validationSamples": {
            "full": "Given two solutions separated by a semipermeable membrane, students will predict the direction of net water movement.",
            "partial": "Students will understand the direction of net water movement across a semipermeable membrane.",
            "zero": "Show students a potato-core demo so they understand osmosis.",
        },
        "explanation": "Full credit (1.0) requires (1) learner-centered outcome framing without instructor demos or class discussions (0.5) and (2) an overt observable verb such as 'predict' replacing 'understand' (0.5).",
    },
    {
        "activityId": "LO-Q08A",
        "formId": "Form_A",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Aligning KLI Principle & Condition (Supply and Demand)",
        "stem": (
            "Brief: In macroeconomics, given a real-world supply-chain shock scenario without textbook notes, learners must demonstrate a KLI Principle by explaining how equilibrium price and quantity change.\n"
            "Flawed Draft: 'After attending Lecture 2, students will list the definition of market equilibrium.'\n"
            "Task: Rewrite this draft as one 1-sentence learning objective aligned to the brief's KLI Principle and task condition."
        ),
        "inputPlaceholder": "Given ..., students will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given a real-world supply-chain shock scenario without textbook notes, students will explain how equilibrium price and quantity change.",
        "rubricCriteria": [
            {
                "criterionId": "C1_KLI_PRINCIPLE_VERB",
                "label": "Observable verb aligned to KLI Principle causal reasoning (0.5 pt)",
                "requiredConcept": "Uses a learner-centered causal Principle/Analyze verb (such as explain, predict, or analyze how equilibrium price and quantity shift) rather than rote Fact recall ('list/define') or covert 'understand'.",
                "points": 0.5,
                "detectionKeywords": ["explain", "predict", "analyze", "describe how", "equilibrium", "price", "quantity"],
                "requiredConceptGroups": [
                    r"\b(?:explain|predict|analyze|justify|determine\s+how|describe\s+how)\w*\b",
                    r"\b(?:price|quantity|equilibrium)\w*\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS + BANNED_INSTRUCTOR_PATTERNS + BANNED_ROTE_DOWNGRADE_PATTERNS,
                "feedbackIfMissing": "Use an observable KLI Principle verb ('explain' or 'predict' how price and quantity change) instead of Fact recall ('list/define') or 'understand'.",
            },
            {
                "criterionId": "C2_TASK_CONDITION",
                "label": "Task-authentic performance condition replacing Lecture 2 (0.5 pt)",
                "requiredConcept": "Specifies the assessment task condition from the brief (e.g., 'Given a supply-chain shock scenario [without notes]') and removes instructional history ('After attending Lecture 2').",
                "points": 0.5,
                "detectionKeywords": ["given", "provided", "supply-chain", "shock", "scenario", "without"],
                "requiredConceptGroups": [
                    r"\b(?:given|provided|when\s+presented\s+with|for\s+a\s+new)\b",
                    r"\b(?:supply|shock|scenario|market\s+event)\w*\b",
                ],
                "disallowedPatterns": BANNED_PRIOR_INSTRUCTION_CONDITION_PATTERNS,
                "feedbackIfMissing": "Replace 'After attending Lecture 2' with the assessment task condition ('Given a supply-chain shock scenario without textbook notes').",
            },
        ],
        "validationSamples": {
            "full": "Given a supply-chain shock scenario without textbook notes, students will explain how equilibrium price and quantity change.",
            "partial": "Students will explain how a supply-chain shock changes equilibrium price and quantity.",
            "zero": "After attending Lecture 2, students will list the definition of market equilibrium.",
        },
        "explanation": "Full credit (1.0) pairs a Principle-aligned verb ('explain/predict how price and quantity change', 0.5) with the task-authentic condition ('Given a supply-chain shock scenario without notes', 0.5).",
    },
    {
        "activityId": "LO-Q09A",
        "formId": "Form_A",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Narrowing Sprawl to One Observable Skill (Team Communication)",
        "stem": (
            "Context: Engineering teamwork workshop (single target skill for this exercise: paraphrasing a teammate's technical proposal in one's own words to verify shared meaning).\n"
            "Flawed Draft: 'Students will master team communication, leadership appreciation, conflict management, and project scheduling.'\n"
            "Task: Rewrite this draft as one concise, learner-centered, observable 1-sentence learning objective focused strictly on the target skill."
        ),
        "inputPlaceholder": "Given ..., students will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "During a design review, students will paraphrase a teammate's technical proposal in their own words to verify shared meaning.",
        "rubricCriteria": [
            {
                "criterionId": "C1_LEARNER_SINGLE_FOCUS",
                "label": "Learner-centered focus narrowed to paraphrasing a teammate's proposal (0.5 pt)",
                "requiredConcept": "Centers on learners performing the single target communication skill (paraphrasing/restating a teammate's proposal) and drops unrelated leadership, conflict, and scheduling sprawl.",
                "points": 0.5,
                "detectionKeywords": ["students", "learners", "paraphrase", "restate", "summarize", "own words", "teammate", "proposal"],
                "requiredConceptGroups": [
                    r"\b(?:students?|learners?|engineers?|participants?)\b",
                    r"\b(?:teammate|peer|colleague|proposal|claim)\w*\b",
                ],
                "disallowedPatterns": BANNED_INSTRUCTOR_PATTERNS + [r"\bproject\s+scheduling\b"],
                "feedbackIfMissing": "Drop unrelated multi-topic sprawl (leadership, conflict, scheduling) and center the sentence on learners addressing a teammate's proposal.",
            },
            {
                "criterionId": "C2_OVERT_PARAPHRASE_VERB",
                "label": "Overt observable verb replacing 'master' and 'appreciation' (0.5 pt)",
                "requiredConcept": "Uses a concrete observable verb such as 'paraphrase', 'restate', or 'summarize in their own words' rather than covert 'master', 'understand', or 'appreciate'.",
                "points": 0.5,
                "detectionKeywords": ["paraphrase", "restate", "repeat", "summarize", "own words", "verify", "confirm"],
                "requiredConceptGroups": [
                    r"\b(?:paraphras\w*|restat\w*|summariz\w*|repeat\w*\s+.*\bown\s+words)\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS + [r"\bwill\s+master\b"],
                "feedbackIfMissing": "Replace covert 'master' with an observable verb like 'paraphrase' or 'restate in their own words'.",
            },
        ],
        "validationSamples": {
            "full": "Given a teammate's technical proposal, students will paraphrase the proposal in their own words to confirm shared meaning.",
            "partial": "Students will understand a teammate's technical proposal during a design conversation.",
            "zero": "Teach students to master team communication, conflict management, and project scheduling.",
        },
        "explanation": "Full credit (1.0) narrows the multi-goal checklist to the single teammate-proposal focus (0.5) and uses an overt action verb like 'paraphrase/restate' instead of 'master' (0.5).",
    },
    {
        "activityId": "LO-Q10A",
        "formId": "Form_A",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Full ABCD Synthesis (SQL Filtering Skill)",
        "stem": (
            "Brief: In a database lesson, given a 3-table retail schema without query autocomplete, learners must apply SQL filtering rules (KLI Skill / Bloom Apply) to write a `SELECT` query that returns zero duplicate customer rows.\n"
            "Flawed Draft: 'After completing SQL Module 1, students will recall SQL keywords and score at least 80% on Quiz 1.'\n"
            "Task: Rewrite this draft as one complete 1-sentence ABCD learning objective aligned to the brief."
        ),
        "inputPlaceholder": "Given ..., students will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given a 3-table retail schema without query autocomplete, students will write a SQL SELECT query that returns zero duplicate customer rows.",
        "rubricCriteria": [
            {
                "criterionId": "C1_APPLY_SQL_BEHAVIOR",
                "label": "Observable Bloom Apply SQL query-writing verb (0.5 pt)",
                "requiredConcept": "Uses a learner-centered Apply/Create skill verb ('write', 'construct', or 'compose' a SQL SELECT query) rather than Fact recall ('recall SQL keywords') or covert 'understand'.",
                "points": 0.5,
                "detectionKeywords": ["write", "construct", "compose", "build", "create", "select", "query", "sql"],
                "requiredConceptGroups": [
                    r"\b(?:writ\w*|construct\w*|compos\w*|build\w*|creat\w*|formul\w*)\b",
                    r"\b(?:sql|select|query)\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS + BANNED_INSTRUCTOR_PATTERNS + BANNED_ROTE_DOWNGRADE_PATTERNS,
                "feedbackIfMissing": "Replace 'recall SQL keywords' with an Apply-level verb ('write' or 'construct' a SQL SELECT query).",
            },
            {
                "criterionId": "C2_SCHEMA_CONDITION_AND_ZERO_DUP_DEGREE",
                "label": "3-table schema condition + zero-duplicate criterion (0.5 pt)",
                "requiredConcept": "Includes both the assessment Condition ('Given a 3-table retail schema [without autocomplete]') and the mastery Criterion ('zero/no duplicate customer rows'), removing 'After SQL Module 1' and '80% on Quiz 1'.",
                "points": 0.5,
                "detectionKeywords": ["given", "schema", "3-table", "three-table", "without", "zero duplicate", "no duplicate", "distinct"],
                "requiredConceptGroups": [
                    r"\b(?:given|provided|using)\b.*\b(?:schema|tables?)\b",
                    r"\b(?:zero|no|without(?:\s+any)?)\s+duplicat\w*\b",
                ],
                "disallowedPatterns": BANNED_PRIOR_INSTRUCTION_CONDITION_PATTERNS,
                "feedbackIfMissing": "Include both the task Condition ('Given a 3-table retail schema without autocomplete') and the performance Criterion ('with zero duplicate customer rows'), dropping Module 1 and Quiz 1.",
            },
        ],
        "validationSamples": {
            "full": "Given a 3-table retail schema without query autocomplete, students will write a SQL SELECT query returning zero duplicate customer rows.",
            "partial": "Students will write a SQL SELECT query to filter customer records.",
            "zero": "After completing SQL Module 1, students will recall SQL keywords and score 80% on Quiz 1.",
        },
        "explanation": "Full credit (1.0) combines an Apply-aligned verb ('write a SQL SELECT query', 0.5) with the brief's schema condition and 'zero duplicate customer rows' degree (0.5).",
    },

    # ==================== FORM B (Post-Quiz Attempt 1: 6 MCQ + 4 Open-Ended) ====================
    {
        "activityId": "LO-Q01B",
        "formId": "Form_B",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_multiple_choice",
        "title": "Separating Measurable Student Outcomes from Classroom Tasks",
        "stem": (
            "A nursing educator is creating a clinical triage lesson on pediatric dehydration. "
            "Which candidate statement expresses a learner-centered, observable learning objective?"
        ),
        "choices": [
            (
                "a",
                "Given vital signs and capillary-refill findings, nursing students will classify pediatric dehydration severity.",
                True,
                "Correct. Specifying that nursing students classify dehydration severity from clinical findings defines an overt, directly evaluable learner capability.",
            ),
            (
                "b",
                "Walk nursing students through three simulated pediatric dehydration triage cases during Tuesday's lab.",
                False,
                "Not quite. Walking students through cases describes the instructor's teaching plan during lab rather than a student performance outcome.",
            ),
            (
                "c",
                "Nursing students will complete the interactive pediatric dehydration simulation worksheet in pairs.",
                False,
                "Not quite. Completing a worksheet in pairs names a learning activity rather than the clinical classification capability retained afterward.",
            ),
            (
                "d",
                "Nursing students will grasp why severe pediatric dehydration requires urgent intravenous fluid replacement.",
                False,
                "Not quite. 'Grasp' refers to an unobservable internal state; an objective needs an overt verb like 'classify' or 'explain'.",
            ),
        ],
        "explanation": "Learner-centered objectives (LO 4.1a) state the post-instruction capability learners demonstrate ('classify severity'), not instructor walkthroughs, worksheet completion, or covert verbs ('grasp').",
    },
    {
        "activityId": "LO-Q02B",
        "formId": "Form_B",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_multiple_choice",
        "title": "Matching Verbs to KLI Procedural Skills vs. Facts",
        "stem": (
            "In a geometry module, the goal is for students to acquire the generalizable KLI skill of finding "
            "the area of composite L-shaped floor plans. Which objective best aligns with this KLI category?"
        ),
        "choices": [
            (
                "a",
                "Given novel L-shaped floor plans with side dimensions, students will calculate total floor area.",
                True,
                "Correct. Calculating total area across novel L-shaped floor plans directly assesses generalizable procedural skill application under KLI.",
            ),
            (
                "b",
                "Given L-shaped floor plans, students will recall the textbook formula for basic rectangle area.",
                False,
                "Not quite. Recalling a rectangle formula tests a constant KLI fact association rather than applying area decomposition to novel floor plans.",
            ),
            (
                "c",
                "Given rectangles and triangles, students will explain why triangle area equals half of base times height.",
                False,
                "Not quite. Explaining why a formula holds assesses conceptual principle sense-making rather than procedural calculation on L-shaped floor plans.",
            ),
            (
                "d",
                "After reading Lesson 4, students will know how composite floor-plan dimensions determine total area.",
                False,
                "Not quite. 'Know how' is covert and unobservable, and 'After reading Lesson 4' describes prior instruction instead of a task condition.",
            ),
        ],
        "explanation": "Under KLI (LO 4.1b, M04.1a Slides 11-13), generalizable procedural skills require application verbs ('calculate', 'solve', 'apply') on variable inputs rather than fact recall or covert 'know'.",
    },
    {
        "activityId": "LO-Q03B",
        "formId": "Form_B",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_multiple_choice",
        "title": "Evaluating Measurability in Draft Objectives",
        "stem": (
            "An environmental policy instructor writes: 'Students will become aware of trade-offs between carbon taxes and cap-and-trade systems.' "
            "What is the primary defect in this objective?"
        ),
        "choices": [
            (
                "a",
                "The phrase 'become aware of' describes an unobservable internal state that lacks a measurable action.",
                True,
                "Correct. Awareness cannot be directly seen or scored; replacing it with 'compare' or 'contrast' trade-offs makes mastery observable.",
            ),
            (
                "b",
                "The phrase 'become aware of' frames the instructor as the actor instead of addressing students.",
                False,
                "Not quite. 'Students' is already the grammatical subject, so the statement is student-directed; its defect is unobservable 'become aware of'.",
            ),
            (
                "c",
                "Comparing carbon taxes with cap-and-trade combines two unrelated disciplines into one course goal.",
                False,
                "Not quite. Comparing two policy instruments within climate economics is a coherent topic once paired with an observable verb like 'compare'.",
            ),
            (
                "d",
                "Measurable policy objectives must require numerical math calculations rather than verbal policy comparisons.",
                False,
                "Not quite. Verbal actions such as comparing two policy trade-offs using explicit criteria are observable and measurable without math.",
            ),
        ],
        "explanation": "Phrases like 'become aware of', 'be familiar with', and 'understand' name covert mental states (LO 4.1a); overt verbal verbs like 'compare' make conceptual learning measurable.",
    },
    {
        "activityId": "LO-Q04B",
        "formId": "Form_B",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_multiple_choice",
        "title": "Targeting Bloom's Evaluate Level in Research Methods",
        "stem": (
            "In a psychology methods course, the instructor wants learners to operate at Revised Bloom's Evaluate level "
            "when reading causal headlines based on correlational surveys. Which objective matches that cognitive process?"
        ),
        "choices": [
            (
                "a",
                "Given a news article claiming causation from survey data, students will critique validity using confounding criteria.",
                True,
                "Correct. Critiquing whether a causal claim follows from survey evidence against explicit methodological criteria exemplifies Bloom's Evaluate process.",
            ),
            (
                "b",
                "Given a glossary study sheet, students will recognize the textbook definition of a confounding variable.",
                False,
                "Not quite. Recognizing a glossary definition operates at Bloom's Remember level rather than judging the validity of a study's conclusions.",
            ),
            (
                "c",
                "Given bivariate survey pairs, students will compute Pearson's correlation coefficient using a statistical formula.",
                False,
                "Not quite. Executing a standard correlation formula operates at Bloom's Apply level rather than critiquing unsupported causal claims.",
            ),
            (
                "d",
                "Given a correlation scatter plot, students will paraphrase the caption's summary in two plain-language sentences.",
                False,
                "Not quite. Paraphrasing a caption operates at Bloom's Understand (Interpreting) level rather than evaluating methodological validity against standards.",
            ),
        ],
        "explanation": "Revised Bloom's Evaluate category (LO 4.1b, M04.1b Slide 6) involves checking internal consistency or critiquing claims against methodological criteria.",
    },
    {
        "activityId": "LO-Q05B",
        "formId": "Form_B",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_multiple_choice",
        "title": "Repairing Multi-Verb Sprawl in Objective Writing",
        "stem": (
            "A software-engineering syllabus lists one module objective: 'Students will gather user stories, architect schemas, "
            "implement APIs, write security tests, and deploy cloud containers.' Why should an instructional designer split this statement?"
        ),
        "choices": [
            (
                "a",
                "Bundling five engineering phases masks which specific knowledge component a learner lacks.",
                True,
                "Correct. Combining five separate skills into one objective prevents targeted practice and obscures which sub-skill caused an assessment error.",
            ),
            (
                "b",
                "Action verbs in engineering objectives like 'implement' and 'write' describe instructor responsibilities.",
                False,
                "Not quite. 'Students will... implement and write' is student-centered and uses overt verbs; the defect is bundling five distinct KCs together.",
            ),
            (
                "c",
                "Learning objectives in technical courses must avoid naming domain artifacts such as schemas or APIs.",
                False,
                "Not quite. Naming concrete domain objects clarifies scope; each distinct engineering skill simply belongs in its own focused objective.",
            ),
            (
                "d",
                "Verbs from Bloom's Create and Apply categories fail measurability unless rewritten as 'understand'.",
                False,
                "Not quite. 'Implement' and 'write' are observable verbs, whereas replacing them with 'understand' would destroy measurability.",
            ),
        ],
        "explanation": "Under KLI and Mager's ABCD guidance (LO 4.1a), compound objectives spanning multiple distinct skills ('too vast/complex') should be decomposed so each objective tracks a coherent KC.",
    },
    {
        "activityId": "LO-Q06B",
        "formId": "Form_B",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_multiple_choice",
        "title": "Replacing Instructional History and Score Proxies in ABCD",
        "stem": (
            "A designer writes: 'After attending three French phonetics labs, students will transcribe dictated sentences "
            "and earn 85% on the midterm.' Which revision fixes both the Condition and Degree flaws?"
        ),
        "choices": [
            (
                "a",
                "Given a French sentence dictated twice at normal speed, students will transcribe it with zero vowel errors.",
                True,
                "Correct. 'Given a French sentence dictated twice' sets the assessment Condition, and 'zero vowel errors' sets a direct task Degree.",
            ),
            (
                "b",
                "After completing Chapters 1 through 3, students will transcribe dictated French sentences with 90% course-grade accuracy.",
                False,
                "Not quite. 'After completing Chapters 1 through 3' still states prior coursework, and '90% course-grade accuracy' remains an external grade proxy.",
            ),
            (
                "c",
                "Provide French learners with audio recordings during three phonetics labs so they transcribe sentences effectively.",
                False,
                "Not quite. 'Provide French learners...' shifts to instructor framing, and the vague adverb 'effectively' fails to specify a measurable Degree.",
            ),
            (
                "d",
                "Students will understand spoken French vowel nasality after practicing with native-speaker audio recordings.",
                False,
                "Not quite. Replacing 'transcribe' with covert 'understand' removes observability while keeping prior practice history instead of a task Condition.",
            ),
        ],
        "explanation": "Valid ABCD objectives (LO 4.1b) specify performance-time inputs/constraints ('Given a dictated sentence...') rather than prior labs, and task-specific criteria ('zero vowel-nasality errors') rather than exam grades.",
    },
    {
        "activityId": "LO-Q07B",
        "formId": "Form_B",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Fixing Instructor Action & Vague Verb (Argument Analysis)",
        "stem": (
            "Context: Critical-thinking seminar on editorial analysis (target skill: identifying the main conclusion and supporting premises of an editorial).\n"
            "Flawed Draft: 'Provide newspaper editorials to students and hold a class discussion so they grasp argument structure.'\n"
            "Task: Rewrite this draft as one concise, learner-centered, measurable 1-sentence learning objective."
        ),
        "inputPlaceholder": "Given ..., students will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given a newspaper editorial, students will identify its main conclusion and supporting premises.",
        "rubricCriteria": [
            {
                "criterionId": "C1_STUDENT_OUTCOME",
                "label": "Learner-centered outcome replacing 'Provide' and 'class discussion' (0.5 pt)",
                "requiredConcept": "Makes the learner (students/learners) the actor performing an assessable capability rather than instructor 'Provide editorials' or holding a class discussion.",
                "points": 0.5,
                "detectionKeywords": ["students", "learners", "identify", "distinguish", "extract", "list", "premises", "conclusion"],
                "requiredConceptGroups": [
                    r"\b(?:students?|learners?)\b",
                    r"\b(?:editorial|argument|premise|conclusion|claim)\w*\b",
                ],
                "disallowedPatterns": BANNED_INSTRUCTOR_PATTERNS + BANNED_ACTIVITY_PATTERNS,
                "feedbackIfMissing": "State what students will do on an assessment rather than instructor 'Provide editorials' or holding a class discussion.",
            },
            {
                "criterionId": "C2_OVERT_IDENTIFY_VERB",
                "label": "Observable action verb replacing covert 'grasp' (0.5 pt)",
                "requiredConcept": "Uses an overt action verb (such as identify, distinguish, extract, or label) targeting premises and conclusion instead of covert 'grasp' or 'understand'.",
                "points": 0.5,
                "detectionKeywords": ["identify", "distinguish", "extract", "label", "locate", "outline", "summarize"],
                "requiredConceptGroups": [
                    OBSERVABLE_LO1_VERBS,
                    r"\b(?:premise|conclusion|claim|assumption|reason)\w*\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS + BANNED_INSTRUCTOR_PATTERNS,
                "feedbackIfMissing": "Replace covert 'grasp' with an observable verb like 'identify the main conclusion and supporting premises'.",
            },
        ],
        "validationSamples": {
            "full": "Given a short newspaper editorial, students will identify the author's main conclusion and supporting premises.",
            "partial": "Students will understand the main conclusion and premises of a newspaper editorial.",
            "zero": "Provide editorials to students so they grasp argument structure.",
        },
        "explanation": "Full credit (1.0) converts instructor/discussion framing into a student outcome (0.5) and replaces covert 'grasp' with an observable verb targeting premises and conclusion (0.5).",
    },
    {
        "activityId": "LO-Q08B",
        "formId": "Form_B",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Aligning KLI Skill & Task Condition (Linear Regression)",
        "stem": (
            "Brief: In an applied data-analysis unit, given a scatter plot and fitted regression equation for housing prices without lecture slides, learners must apply slope interpretation (KLI Skill / Bloom Interpret-Apply) to state the predicted price change per extra square foot in context.\n"
            "Flawed Draft: 'After watching Video 6, students will recite the algebraic slope-intercept formula.'\n"
            "Task: Rewrite this draft as one 1-sentence learning objective aligned to the brief's KLI capability and task condition."
        ),
        "inputPlaceholder": "Given ..., students will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given a housing-price scatter plot and fitted regression equation without lecture slides, students will interpret the slope in context as the predicted price change per additional square foot.",
        "rubricCriteria": [
            {
                "criterionId": "C1_INTERPRET_SLOPE_VERB",
                "label": "Observable verb aligned to contextual slope interpretation (0.5 pt)",
                "requiredConcept": "Uses an aligned observable verb (interpret, explain, or state the predicted price change per square foot in context) rather than rote formula recitation ('recite y = mx + b') or covert 'understand'.",
                "points": 0.5,
                "detectionKeywords": ["interpret", "explain", "predict", "describe", "slope", "price", "square foot", "context"],
                "requiredConceptGroups": [
                    r"\b(?:interpret\w*|explain\w*|predict\w*|describ\w*|determin\w*)\b",
                    r"\b(?:slope|price|square\s+foot|context|change)\w*\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS + BANNED_INSTRUCTOR_PATTERNS + BANNED_ROTE_DOWNGRADE_PATTERNS,
                "feedbackIfMissing": "Replace rote formula recitation with an observable contextual skill verb ('interpret' or 'explain' the slope as predicted price change per square foot).",
            },
            {
                "criterionId": "C2_REGRESSION_CONDITION",
                "label": "Scatter-plot/equation task condition replacing Video 6 (0.5 pt)",
                "requiredConcept": "Specifies the assessment condition ('Given a housing scatter plot and fitted regression equation [without slides]') and removes 'After watching Video 6'.",
                "points": 0.5,
                "detectionKeywords": ["given", "provided", "scatter", "regression", "equation", "without"],
                "requiredConceptGroups": [
                    r"\b(?:given|provided|from\s+a|using\s+a)\b",
                    r"\b(?:scatter\s*plot|regression|equation|model)\b",
                ],
                "disallowedPatterns": BANNED_PRIOR_INSTRUCTION_CONDITION_PATTERNS,
                "feedbackIfMissing": "Replace 'After watching Video 6' with the assessment inputs ('Given a housing scatter plot and fitted regression equation without slides').",
            },
        ],
        "validationSamples": {
            "full": "Given a housing scatter plot and fitted regression equation without lecture slides, students will interpret the slope as the predicted price change per square foot.",
            "partial": "Students will interpret the regression slope as the predicted housing price change per additional square foot.",
            "zero": "After watching Video 6, students will recite the slope-intercept formula.",
        },
        "explanation": "Full credit (1.0) pairs contextual slope interpretation (0.5) with the assessment condition ('Given a scatter plot and fitted regression equation without slides', 0.5).",
    },
    {
        "activityId": "LO-Q09B",
        "formId": "Form_B",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Narrowing Broad Goal to One Observable Skill (Git Version Control)",
        "stem": (
            "Context: Developer onboarding workshop (single target skill for this exercise: resolving a two-branch Git merge conflict in a shared source file).\n"
            "Flawed Draft: 'Trainees will become comfortable with modern DevOps culture, cloud architecture, Git workflows, and automated release pipelines.'\n"
            "Task: Rewrite this draft as one concise, learner-centered, observable 1-sentence learning objective focused strictly on the target skill."
        ),
        "inputPlaceholder": "Given ..., trainees will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given a two-branch merge conflict in a shared source file, trainees will resolve the conflicting lines to produce a clean commit.",
        "rubricCriteria": [
            {
                "criterionId": "C1_SINGLE_MERGE_FOCUS",
                "label": "Learner-centered focus narrowed to Git merge-conflict resolution (0.5 pt)",
                "requiredConcept": "Frames trainees/learners addressing the single Git merge-conflict skill and drops unrelated DevOps culture, cloud architecture, and release-pipeline sprawl.",
                "points": 0.5,
                "detectionKeywords": ["trainees", "students", "learners", "developers", "merge", "conflict", "branch"],
                "requiredConceptGroups": [
                    r"\b(?:trainees?|students?|learners?|developers?)\b",
                    r"\b(?:merge|conflict|branch)\w*\b",
                ],
                "disallowedPatterns": BANNED_INSTRUCTOR_PATTERNS + [r"\bcloud\s+architecture\b", r"\brelease\s+pipelines?\b"],
                "feedbackIfMissing": "Drop unrelated DevOps/cloud/pipeline sprawl and focus the sentence on trainees handling a Git merge conflict.",
            },
            {
                "criterionId": "C2_OVERT_RESOLVE_VERB",
                "label": "Overt action verb replacing 'become comfortable with' (0.5 pt)",
                "requiredConcept": "Replaces covert 'become comfortable with' using a concrete observable action verb such as 'resolve', 'reconcile', or 'fix' the merge conflict.",
                "points": 0.5,
                "detectionKeywords": ["resolve", "fix", "reconcile", "repair", "edit", "commit"],
                "requiredConceptGroups": [
                    r"\b(?:resolv\w*|fix\w*|reconcil\w*|repair\w*|merg\w*)\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS,
                "feedbackIfMissing": "Replace covert 'become comfortable with' using an observable verb like 'resolve' the two-branch merge conflict.",
            },
        ],
        "validationSamples": {
            "full": "Given a two-branch Git merge conflict in a shared file, trainees will resolve the conflict without syntax errors.",
            "partial": "Trainees will become familiar with two-branch Git merge conflicts in a shared source file.",
            "zero": "Introduce trainees to DevOps culture, cloud architecture, and release pipelines.",
        },
        "explanation": "Full credit (1.0) narrows four broad DevOps topics to the single Git merge-conflict skill (0.5) and replaces 'become comfortable with' with overt 'resolve' (0.5).",
    },
    {
        "activityId": "LO-Q10B",
        "formId": "Form_B",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Full ABCD Synthesis (APA Citation Formatting)",
        "stem": (
            "Brief: In an academic writing workshop, given metadata for four journal articles and an APA 7th quick-reference guide, first-year students must apply citation rules (KLI Skill / Bloom Apply) to format a reference list with zero punctuation or italicization errors.\n"
            "Flawed Draft: 'After Library Session 1, students will memorize APA rules and earn 90% on the writing quiz.'\n"
            "Task: Rewrite this draft as one complete 1-sentence ABCD learning objective aligned to the brief."
        ),
        "inputPlaceholder": "Given ..., first-year students will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given metadata for four journal articles and an APA 7th quick-reference guide, first-year students will format a reference list with zero punctuation or italicization errors.",
        "rubricCriteria": [
            {
                "criterionId": "C1_APPLY_FORMAT_VERB",
                "label": "Observable Bloom Apply formatting/constructing verb (0.5 pt)",
                "requiredConcept": "Uses a learner-centered Apply verb ('format', 'construct', 'compile', or 'write' an APA reference list) instead of covert 'memorize' or rote rule listing.",
                "points": 0.5,
                "detectionKeywords": ["format", "construct", "write", "compile", "create", "produce", "reference", "citations"],
                "requiredConceptGroups": [
                    r"\b(?:format\w*|construct\w*|writ\w*|compil\w*|creat\w*|produc\w*)\b",
                    r"\b(?:reference|citation|apa)\w*\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS + BANNED_INSTRUCTOR_PATTERNS + BANNED_ROTE_DOWNGRADE_PATTERNS,
                "feedbackIfMissing": "Replace 'memorize APA rules' with an observable Apply verb ('format' or 'construct' a reference list).",
            },
            {
                "criterionId": "C2_METADATA_CONDITION_AND_ZERO_ERROR_DEGREE",
                "label": "Article-metadata/guide condition + zero punctuation/italics error degree (0.5 pt)",
                "requiredConcept": "Includes both the task Condition ('Given metadata for four articles and an APA 7th guide') and the mastery Criterion ('zero/no punctuation or italicization errors'), dropping 'After Library Session 1' and '90% on the writing quiz'.",
                "points": 0.5,
                "detectionKeywords": ["given", "metadata", "four", "guide", "zero", "no punctuation", "italic"],
                "requiredConceptGroups": [
                    r"\b(?:given|provided|using)\b.*\b(?:metadata|articles?|guide)\b",
                    r"\b(?:zero|no|without(?:\s+any)?)\s+(?:punctuation|italic\w*|formatting)\b",
                ],
                "disallowedPatterns": BANNED_PRIOR_INSTRUCTION_CONDITION_PATTERNS + [r"\blibrary\s+session\s+1\b"],
                "feedbackIfMissing": "Include both the task Condition ('Given metadata for four journal articles and an APA 7th guide') and the Degree ('with zero punctuation or italicization errors').",
            },
        ],
        "validationSamples": {
            "full": "Given metadata for four journal articles and an APA 7th quick-reference guide, first-year students will format a reference list with zero punctuation or italicization errors.",
            "partial": "First-year students will format an APA 7th reference list for four journal articles.",
            "zero": "After Library Session 1, students will memorize APA rules and score 90% on the quiz.",
        },
        "explanation": "Full credit (1.0) combines an Apply-level formatting verb (0.5) with the article-metadata/guide Condition and 'zero punctuation or italicization errors' Degree (0.5).",
    },
]
