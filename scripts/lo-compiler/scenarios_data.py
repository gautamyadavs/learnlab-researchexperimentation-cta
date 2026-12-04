"""
Pretraining curriculum, Arena UI configuration, and 12 isomorphic two-flaw scenarios (LO-P01..LO-P12)
for Study 3 (writing_los_v1 — CMU 05-823 Module 4.1: Writing Measurable Learning Objectives using KLI,
Revised Bloom's Taxonomy, and ABCD).

Enforces Global KLI Fixed-Time KC Scope & Zero-Breadth-Confound Law:
- Strictly 2 focal Knowledge Components:
    1. KC_LO_4_1A (4.1a): Formulate learner-centered, observable, single-skill behaviors
    2. KC_LO_4_1B (4.1b): Align action verbs, task conditions, and criteria with target KLI and Bloom levels
- 100% of assessed KCs ({KC_LO_4_1A, KC_LO_4_1B}) are practiced starting in Scenario 1 (LO-P01).
- Scenarios LO-P02..LO-P12 introduce ZERO new KCs; every scenario embeds 1 4.1a flaw + 1 4.1b flaw.
"""

OBJECTIVES = {
    "OBJ_ROOT": {
        "id": "OBJ_ROOT",
        "code": "M04.1",
        "title": "M04.1: Evaluate and improve instructional goals using KLI, Revised Bloom's Taxonomy, and ABCD",
        "parentId": None,
    },
    "KC_LO_4_1A": {
        "id": "KC_LO_4_1A",
        "code": "4.1a",
        "title": "4.1a: Formulate learner-centered, observable, single-skill behaviors",
        "parentId": "OBJ_ROOT",
    },
    "KC_LO_4_1B": {
        "id": "KC_LO_4_1B",
        "code": "4.1b",
        "title": "4.1b: Align action verbs, task conditions, and criteria with target KLI and Bloom levels",
        "parentId": "OBJ_ROOT",
    },
}

ARENA_CONFIG = {
    "checklistButtonLabel": "2-Rule Objective Checklist",
    "checklistTitle": "Quick Reference: Two Core Rules for Measurable Learning Objectives",
    "principles": [
        {
            "code": "LO 1 (4.1a) · Audience, Behavior & Scope",
            "title": "Learner-Centered, Observable, Single-Skill Behavior",
            "summary": (
                "Write from the learner's perspective after instruction (never instructor actions like teach/provide/expose "
                "or classroom activities like group discussion/complete a worksheet). Replace covert mental verbs "
                "(understand, learn, know, appreciate, comprehend, become aware of) with one overt action verb targeting a single coherent skill."
            ),
        },
        {
            "code": "LO 2 (4.1b) · KLI, Bloom & ABCD Context",
            "title": "Aligned KLI/Bloom Verb + Task-Authentic Condition & Criterion",
            "summary": (
                "Match the action verb to the brief's target KLI category (Fact: recall/identify; Skill: apply/calculate/classify/debug/rewrite; "
                "Principle: explain/compare/predict how variable changes affect outcomes). Specify the assessment Condition ('Given ...') "
                "rather than prior instruction ('After Lecture 3') or exam-grade proxies ('score 80% on Quiz 2')."
            ),
        },
    ],
    "diagnosisLabel": "1. Diagnose What Makes the Draft Goal Unmeasurable or Misaligned",
    "diagnosisPlaceholder": "Identify the Audience/Behavior/Scope flaw (4.1a) AND the KLI/Bloom or Condition/Criterion flaw (4.1b)...",
    "diagnosisHelperText": (
        "Briefly name both (a) why the draft fails learner-centered observability or single-skill scope, and "
        "(b) why its verb, condition, or criterion misses the brief's target KLI/Bloom capability."
    ),
    "redesignLabel": "2. Write One Measurable 1-Sentence Learning Objective",
    "redesignPlaceholder": "Given ..., students will ...",
    "diagnosisRows": 2,
    "redesignRows": 2,
    "completeBannerTitle": "AI Tutor - Complete Objective Audit & Rewrite",
    "allCompletedHeading": "All 12 Learning Objective Scenarios Completed!",
    "workedProtocolLabel": "Model 1-Sentence Objective: ",
}

SCENARIOS = [
    {
        "activityId": "LO-P01",
        "title": "Scenario 1: Physics Universal Gravitation Principle",
        "domainBadge": "Introductory Physics",
        "objectiveIds": ["KC_LO_4_1A", "KC_LO_4_1B"],
        "stem": (
            "Instructional Brief: In an introductory physics unit, learners should master a KLI Principle about Newton's law "
            "of universal gravitation (explaining how changing mass or distance affects gravitational force), given two planetary "
            "mass-and-distance scenarios without course notes.\n\n"
            "Flawed Draft Goal: 'After watching Lecture 3, teach students to understand Newton's law of universal gravitation.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC_LO_4_1A",
                "flawName": "Instructor-centered 'teach' and unobservable 'understand'",
                "requiredConcept": "The draft frames what the instructor does ('teach students') and uses the covert, unobservable verb 'understand' rather than a learner-centered overt action verb.",
                "detectionKeywords": ["teach", "instructor", "teacher", "student", "learner", "understand", "observable", "measurable", "vague", "covert"],
                "socraticQuestion": "Look at 'teach students to understand' in the draft: who is performing 'teach', and can an assessor directly observe 'understand'?",
                "conciseDiagnosis": "The draft is instructor-centered ('teach students') and relies on the covert mental verb 'understand' instead of an observable learner behavior.",
            },
            {
                "kcId": "KC_LO_4_1B",
                "flawName": "Prior-instruction condition 'After watching Lecture 3' and missing Principle causal verb",
                "requiredConcept": "The phrase 'After watching Lecture 3' describes prior instruction rather than the assessment condition ('Given two planetary scenarios without notes'), and a KLI Principle requires a causal verb like 'explain' or 'predict' how changing mass or distance changes force (not reciting the formula).",
                "detectionKeywords": ["lecture 3", "watching", "prior", "condition", "given", "scenario", "notes", "explain", "predict", "mass", "distance", "principle"],
                "socraticQuestion": "Does 'After watching Lecture 3' describe what learners are given during assessment, and what observable verb captures a KLI Principle about changing mass or distance?",
                "conciseDiagnosis": "'After watching Lecture 3' states instructional history instead of the assessment condition ('Given two scenarios without notes'), and the Principle requires explaining or predicting how mass/distance changes force.",
                "rewriteVerbPattern": r"\b(?:explain|predict|compar|describ\w*\s+how)\w*\b",
                "rewriteConditionPattern": r"\b(?:given|provided|for\s+two|across\s+two)\b.*\b(?:planetary|mass|distance|scenarios?)\b",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Objective Audit & Rewrite (Scenario 1)",
            "flaw1Fix": "Fix Audience & Observable Behavior (LO 4.1a): Replace instructor-centered 'teach students' and covert 'understand' with a learner-centered observable verb ('students will explain').",
            "flaw2Fix": "Fix Condition & KLI Principle Alignment (LO 4.1b): Replace instructional history ('After watching Lecture 3') with the assessment task condition ('Given two planetary mass-and-distance scenarios without course notes') and target causal Principle reasoning rather than formula recall.",
            "cleanDesignProtocol": "Given two planetary mass-and-distance scenarios without course notes, students will explain how changing mass or distance changes gravitational force.",
        },
    },
    {
        "activityId": "LO-P02",
        "title": "Scenario 2: Clinical Medication Reconciliation",
        "domainBadge": "Nursing Education",
        "objectiveIds": ["KC_LO_4_1A", "KC_LO_4_1B"],
        "stem": (
            "Instructional Brief: In a clinical nursing module, trainees are given a simulated patient's home medication list "
            "and hospital discharge orders and must apply medication-reconciliation rules (KLI Skill / Bloom Analyze-Apply) "
            "to identify all dosing or drug-interaction discrepancies without error.\n\n"
            "Flawed Draft Goal: 'Organize a small-group case discussion so nursing trainees appreciate medication safety and score at least 85% on Quiz 2.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC_LO_4_1A",
                "flawName": "Instructor/classroom-activity framing ('Organize a discussion') and covert 'appreciate'",
                "requiredConcept": "Organizing a group discussion describes an instructional classroom activity rather than a post-instruction learner capability, and 'appreciate' is an unobservable affective state.",
                "detectionKeywords": ["organize", "discussion", "activity", "appreciate", "instructor", "unobservable", "measurable", "identify", "flag", "detect"],
                "socraticQuestion": "Is 'Organize a small-group case discussion so trainees appreciate...' describing a measurable post-lesson skill or a classroom activity paired with an unobservable attitude?",
                "conciseDiagnosis": "'Organize a discussion' is an instructor/classroom activity and 'appreciate' is an unobservable affective verb rather than an overt learner skill.",
            },
            {
                "kcId": "KC_LO_4_1B",
                "flawName": "Missing chart task condition and exam-score proxy ('85% on Quiz 2')",
                "requiredConcept": "The rewrite must specify the assessment inputs ('Given a patient's home medication list and discharge orders'), use an aligned skill verb ('identify/detect discrepancies'), and replace the '85% on Quiz 2' grade proxy with the brief's zero-error discrepancy standard.",
                "detectionKeywords": ["given", "home", "discharge", "list", "orders", "chart", "quiz 2", "85%", "proxy", "discrepanc", "without error", "all"],
                "socraticQuestion": "Instead of 'score at least 85% on Quiz 2', what specific clinical inputs are trainees given and what discrepancy-detection standard defines mastery?",
                "conciseDiagnosis": "'85% on Quiz 2' is a test-score proxy instead of a task criterion; specify 'Given a home medication list and discharge orders' and identifying all dosing/interaction discrepancies without error.",
                "rewriteVerbPattern": r"\b(?:identif|detect|flag|reconcil|find)\w*\b",
                "rewriteConditionPattern": r"\b(?:given|provided|using)\b.*\b(?:medication|home|discharge|orders?|chart)\b",
                "rewriteCriterionPattern": r"\b(?:all|every|zero|no|without(?:\s+any)?)\b.*\b(?:discrepanc\w*|errors?)\b",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Objective Audit & Rewrite (Scenario 2)",
            "flaw1Fix": "Fix Activity & Covert Verb (LO 4.1a): Replace the instructor-led group discussion and covert 'appreciate' with a learner-centered observable skill ('nursing trainees will identify').",
            "flaw2Fix": "Fix Condition & Criterion Proxy (LO 4.1b): Add the clinical task inputs ('Given a simulated patient's home medication list and hospital discharge orders') and replace '85% on Quiz 2' with 'all dosing or drug-interaction discrepancies without error'.",
            "cleanDesignProtocol": "Given a simulated patient's home medication list and hospital discharge orders, nursing trainees will identify all dosing or drug-interaction discrepancies without error.",
        },
    },
    {
        "activityId": "LO-P03",
        "title": "Scenario 3: Python Loop Boundary Debugging",
        "domainBadge": "Introductory CS",
        "objectiveIds": ["KC_LO_4_1A", "KC_LO_4_1B"],
        "stem": (
            "Instructional Brief: In an introductory Python course, learners are given an unfamiliar 10-line `for`-loop function "
            "containing an off-by-one index bug and must debug the loop bounds (KLI Skill / Bloom Evaluate-Apply) so all unit tests pass.\n\n"
            "Flawed Draft Goal: 'After reading Chapter 4, expose CS1 students to loop boundaries so they can list Python loop syntax rules.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC_LO_4_1A",
                "flawName": "Instructor-centered 'expose CS1 students to'",
                "requiredConcept": "'Expose CS1 students to loop boundaries' describes instructor presentation rather than a learner-centered observable capability.",
                "detectionKeywords": ["expose", "instructor", "teacher", "student-centered", "learner-centered", "students will"],
                "socraticQuestion": "Who is the actor in 'expose CS1 students to loop boundaries' - the instructor or the student?",
                "conciseDiagnosis": "'Expose CS1 students to' is instructor-centered teaching language rather than a student-centered outcome.",
            },
            {
                "kcId": "KC_LO_4_1B",
                "flawName": "Prior-reading condition and KLI Fact downgrade ('list syntax rules')",
                "requiredConcept": "'After reading Chapter 4' is prior instruction rather than the task input ('Given an unfamiliar 10-line for-loop with an off-by-one bug'), and 'list syntax rules' downgrades a KLI debugging Skill into rote Fact recall.",
                "detectionKeywords": ["chapter 4", "reading", "list", "fact", "recall", "skill", "debug", "fix", "correct", "repair", "given", "unit test"],
                "socraticQuestion": "Does 'list Python loop syntax rules after reading Chapter 4' measure the brief's KLI debugging Skill given buggy code, or does it downgrade to Fact recall?",
                "conciseDiagnosis": "'After reading Chapter 4' is instructional history and 'list syntax rules' downgrades debugging into KLI Fact recall instead of fixing an unfamiliar buggy loop so unit tests pass.",
                "rewriteVerbPattern": r"\b(?:debug|fix|repair|correct|locat)\w*\b",
                "rewriteConditionPattern": r"\b(?:given|provided)\b.*\b(?:loop|python|function|off-by-one|code)\b",
                "rewriteCriterionPattern": r"\b(?:unit\s+tests?\s+pass|passing\s+all\s+unit\s+tests|zero\s+index\s+errors?)\b",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Objective Audit & Rewrite (Scenario 3)",
            "flaw1Fix": "Fix Instructor Framing (LO 4.1a): Replace 'expose CS1 students to' with a single student-centered action ('CS1 students will locate and fix' or 'debug').",
            "flaw2Fix": "Fix Fact Downgrade & Reading Condition (LO 4.1b): Replace 'After reading Chapter 4' and Fact-level 'list syntax rules' with 'Given an unfamiliar 10-line Python for-loop containing an off-by-one bug' and debugging the bounds so all unit tests pass.",
            "cleanDesignProtocol": "Given an unfamiliar 10-line Python for-loop containing an off-by-one index bug, CS1 students will debug the loop bounds so all unit tests pass.",
        },
    },
    {
        "activityId": "LO-P04",
        "title": "Scenario 4: Choosing Skewed-Distribution Summary Statistics",
        "domainBadge": "Introductory Statistics",
        "objectiveIds": ["KC_LO_4_1A", "KC_LO_4_1B"],
        "stem": (
            "Instructional Brief: For Lesson 2 of an introductory statistics course, the single target KLI Principle/Skill "
            "is selecting the appropriate measure of center (median vs. mean) and explaining why when given a skewed real-world "
            "income histogram.\n\n"
            "Flawed Draft Goal: 'After completing Lab 1, students will master descriptive statistics, probability distributions, linear regression, and hypothesis testing.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC_LO_4_1A",
                "flawName": "Vast multi-unit scope sprawl and unobservable verb 'master'",
                "requiredConcept": "'Master' is unobservable and bundling descriptive statistics, probability, regression, and hypothesis testing packs an entire semester of KCs into a single lesson goal instead of scoping to one coherent capability.",
                "detectionKeywords": ["master", "broad", "vast", "sprawl", "multiple", "too many", "single", "scope", "observable", "select", "choose"],
                "socraticQuestion": "Can one lesson objective realistically assess 'master descriptive statistics, probability, regression, and hypothesis testing', and is 'master' directly observable?",
                "conciseDiagnosis": "'Master' is covert/unobservable and the draft bundles four whole units instead of scoping to one coherent single-KC behavior.",
            },
            {
                "kcId": "KC_LO_4_1B",
                "flawName": "Prior-lab condition ('After completing Lab 1') and missing skewed-histogram justification",
                "requiredConcept": "'After completing Lab 1' states prior coursework instead of the task condition ('Given a skewed income histogram'), and the objective must align with selecting median vs. mean and explaining why.",
                "detectionKeywords": ["lab 1", "completing", "given", "skewed", "histogram", "median", "mean", "center", "explain", "justify"],
                "socraticQuestion": "Instead of 'After completing Lab 1', what data display are students given during assessment and what selection-plus-explanation behavior matches the brief?",
                "conciseDiagnosis": "Replace 'After completing Lab 1' with 'Given a skewed income histogram' and align the behavior to selecting the appropriate center measure (median vs. mean) and explaining why.",
                "rewriteVerbPattern": r"\b(?:select|choos|identif)\w*\b.*\b(?:explain|justif)\w*\b",
                "rewriteConditionPattern": r"\b(?:given|provided|from\s+a)\b.*\b(?:skewed|histogram|income|distribution)\b",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Objective Audit & Rewrite (Scenario 4)",
            "flaw1Fix": "Narrow Scope & Make Observable (LO 4.1a): Drop semester-wide sprawl and unobservable 'master', focusing strictly on choosing and justifying a measure of center.",
            "flaw2Fix": "Add Task Condition & Principle Alignment (LO 4.1b): Replace 'After completing Lab 1' with 'Given a skewed real-world income histogram' and pair selection with causal justification.",
            "cleanDesignProtocol": "Given a skewed real-world income histogram, students will select the appropriate measure of center and explain why the median resists extreme outliers better than the mean.",
        },
    },
    {
        "activityId": "LO-P05",
        "title": "Scenario 5: Microeconomics Price Elasticity Principle",
        "domainBadge": "Microeconomics",
        "objectiveIds": ["KC_LO_4_1A", "KC_LO_4_1B"],
        "stem": (
            "Instructional Brief: In an introductory microeconomics unit, learners should demonstrate a KLI Principle about "
            "determinants of price elasticity: given descriptions of two goods with different substitute availability, they "
            "should explain why a 10% price hike reduces quantity demanded more sharply for one good than the other.\n\n"
            "Flawed Draft Goal: 'Cover price elasticity determinants in lecture so students recall the elasticity formula and earn 80% on Exam 1.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC_LO_4_1A",
                "flawName": "Instructor-centered 'Cover ... in lecture'",
                "requiredConcept": "'Cover price elasticity determinants in lecture' describes instructor content coverage rather than a student-centered post-instruction behavior.",
                "detectionKeywords": ["cover", "lecture", "instructor", "teacher", "student-centered", "learner", "students will"],
                "socraticQuestion": "Does 'Cover price elasticity determinants in lecture' state what the learner can do afterward or what the instructor presents?",
                "conciseDiagnosis": "'Cover ... in lecture' describes instructor content delivery rather than a learner-centered performance outcome.",
            },
            {
                "kcId": "KC_LO_4_1B",
                "flawName": "Fact-recall downgrade ('recall the formula'), missing two-good condition, and exam proxy",
                "requiredConcept": "'Recall the elasticity formula' downgrades a causal KLI Principle into Fact memorization, omits the 'Given two goods with different substitute availability' condition, and uses '80% on Exam 1' as an external grade proxy.",
                "detectionKeywords": ["recall", "formula", "fact", "principle", "explain", "substitute", "given", "two goods", "exam 1", "80%", "proxy"],
                "socraticQuestion": "Why does 'recall the elasticity formula and earn 80% on Exam 1' miss both the brief's KLI Principle and the assessment condition?",
                "conciseDiagnosis": "'Recall the formula' tests KLI Fact memory instead of Principle explanation, omits 'Given two goods with different substitute availability', and uses an Exam 1 score proxy.",
                "rewriteVerbPattern": r"\b(?:explain|predict|compar|analyz)\w*\b",
                "rewriteConditionPattern": r"\b(?:given|provided|comparing)\b.*\b(?:two\s+goods|substitut\w*)\b",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Objective Audit & Rewrite (Scenario 5)",
            "flaw1Fix": "Make Learner-Centered & Observable (LO 4.1a): Remove 'Cover ... in lecture' and frame the student as the subject ('students will explain').",
            "flaw2Fix": "Align to KLI Principle & Task Condition (LO 4.1b): Replace formula recall and '80% on Exam 1' with 'Given descriptions of two goods with different substitute availability' and explaining why a 10% price increase reduces quantity demanded more sharply for the good with close substitutes.",
            "cleanDesignProtocol": "Given descriptions of two goods with different substitute availability, students will explain why a 10% price hike reduces quantity demanded more sharply for the good with close substitutes.",
        },
    },
    {
        "activityId": "LO-P06",
        "title": "Scenario 6: Chemistry Limiting Reactant Calculation",
        "domainBadge": "General Chemistry",
        "objectiveIds": ["KC_LO_4_1A", "KC_LO_4_1B"],
        "stem": (
            "Instructional Brief: In general chemistry, given a balanced chemical equation, starting reactant masses in grams, "
            "and a periodic table, learners must apply stoichiometry (KLI Skill / Bloom Apply) to identify the limiting reactant "
            "and calculate theoretical product yield to two significant figures.\n\n"
            "Flawed Draft Goal: 'Have students watch a stoichiometry reaction video after Unit 5 to comprehend limiting reactants.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC_LO_4_1A",
                "flawName": "Learning-activity framing ('watch a video') and covert verb 'comprehend'",
                "requiredConcept": "Watching a reaction video is an instructional/passive learning activity rather than an assessment outcome, and 'comprehend' is an unobservable mental state.",
                "detectionKeywords": ["watch", "video", "activity", "comprehend", "unobservable", "vague", "measurable", "identify", "calculate", "determine"],
                "socraticQuestion": "Are 'watch a stoichiometry reaction video' and 'comprehend' observable post-instruction skills, or a passive activity plus a covert mental state?",
                "conciseDiagnosis": "'Watch a video' describes an instructional activity and 'comprehend' is an unobservable mental verb rather than an overt stoichiometry skill.",
            },
            {
                "kcId": "KC_LO_4_1B",
                "flawName": "Prior-unit condition ('after Unit 5') and missing stoichiometry condition & sig-fig criterion",
                "requiredConcept": "Replace 'after Unit 5' with the assessment inputs ('Given a balanced equation, reactant masses in grams, and a periodic table') and specify the KLI Skill behavior and criterion (identify limiting reactant and calculate theoretical yield to two significant figures).",
                "detectionKeywords": ["unit 5", "given", "balanced", "grams", "periodic table", "calculate", "yield", "two significant", "sig", "skill"],
                "socraticQuestion": "What task inputs and accuracy standard from the brief should replace 'after Unit 5' so this KLI Skill is unambiguously measurable?",
                "conciseDiagnosis": "Replace 'after Unit 5' with 'Given a balanced chemical equation, reactant masses in grams, and a periodic table' and include calculating theoretical yield to two significant figures.",
                "rewriteVerbPattern": r"\b(?:identif|determin)\w*\b.*\b(?:calculat|comput)\w*\b|\b(?:calculat|comput)\w*\b",
                "rewriteConditionPattern": r"\b(?:given|provided|using)\b.*\b(?:balanced|grams|periodic\s+table|reactant)\b",
                "rewriteCriterionPattern": r"\b(?:two|2)\s+significant\s+figures\b",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Objective Audit & Rewrite (Scenario 6)",
            "flaw1Fix": "Replace Passive Activity & Covert Verb (LO 4.1a): Drop 'watch a video' and 'comprehend' in favor of overt student actions ('students will identify ... and calculate').",
            "flaw2Fix": "Specify Task Condition, Apply Verb & Criterion (LO 4.1b): Replace 'after Unit 5' with 'Given a balanced chemical equation, starting reactant masses in grams, and a periodic table' and include 'to two significant figures'.",
            "cleanDesignProtocol": "Given a balanced chemical equation, starting reactant masses in grams, and a periodic table, students will identify the limiting reactant and calculate theoretical product yield to two significant figures.",
        },
    },
    {
        "activityId": "LO-P07",
        "title": "Scenario 7: Historical Primary-Source Corroboration",
        "domainBadge": "Historical Inquiry",
        "objectiveIds": ["KC_LO_4_1A", "KC_LO_4_1B"],
        "stem": (
            "Instructional Brief: In a U.S. history seminar, given two conflicting primary-source letters from the 1877 railroad "
            "strike, students should analyze author perspective and bias (Bloom Analyze / KLI Skill) by citing at least two "
            "textual details that explain why the accounts differ.\n\n"
            "Flawed Draft Goal: 'Provide students with primary letters from 1877 so they become aware of author bias and recall key strike dates.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC_LO_4_1A",
                "flawName": "Instructor-centered 'Provide students with' and covert 'become aware of'",
                "requiredConcept": "'Provide students with' states an instructor action and 'become aware of' is an unobservable internal state rather than an overt analytical behavior.",
                "detectionKeywords": ["provide", "instructor", "aware", "unobservable", "vague", "measurable", "student-centered", "analyze", "compare", "explain"],
                "socraticQuestion": "Look at 'Provide students with primary letters ... so they become aware of': whose action is 'Provide', and how could you observe 'become aware of'?",
                "conciseDiagnosis": "'Provide students with' is instructor-centered and 'become aware of' is unobservable rather than an overt student analysis verb.",
            },
            {
                "kcId": "KC_LO_4_1B",
                "flawName": "Bloom Remember downgrade ('recall key strike dates') and missing two-evidence criterion",
                "requiredConcept": "'Recall key strike dates' drops from Bloom Analyze (corroborating conflicting perspectives) down to Remember (rote facts) and omits the condition ('Given two conflicting 1877 letters') and criterion ('citing at least two textual details').",
                "detectionKeywords": ["recall", "dates", "fact", "remember", "analyze", "given", "two conflicting", "letters", "two textual", "citing", "at least two"],
                "socraticQuestion": "Why does 'recall key strike dates' misalign with the brief's Bloom Analyze target, and what condition and evidence standard belong in the objective?",
                "conciseDiagnosis": "'Recall key strike dates' downgrades Bloom Analyze into Fact recall; specify 'Given two conflicting 1877 primary-source letters' and citing at least two textual details explaining why the accounts differ.",
                "rewriteVerbPattern": r"\b(?:analyz|explain|compar|corroborat|evaluat)\w*\b",
                "rewriteConditionPattern": r"\b(?:given|provided|using)\b.*\b(?:two\s+conflicting|primary[- ]source|1877|letters?)\b",
                "rewriteCriterionPattern": r"\b(?:at\s+least\s+)?(?:two|2)\s+(?:textual\s+)?(?:details?|quotations?|passages?|pieces?\s+of\s+evidence)\b",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Objective Audit & Rewrite (Scenario 7)",
            "flaw1Fix": "Make Learner-Centered & Overt (LO 4.1a): Convert instructor 'Provide students with' into a 'Given...' condition and replace covert 'become aware of' with 'students will analyze/explain'.",
            "flaw2Fix": "Align to Bloom Analyze & Evidence Standard (LO 4.1b): Drop rote 'recall key strike dates' and require explaining why the two accounts differ by citing at least two textual details.",
            "cleanDesignProtocol": "Given two conflicting primary-source letters from the 1877 railroad strike, students will explain how author perspective shapes the disagreement by citing at least two textual details.",
        },
    },
    {
        "activityId": "LO-P08",
        "title": "Scenario 8: UX Usability Heuristic Evaluation",
        "domainBadge": "Interaction Design",
        "objectiveIds": ["KC_LO_4_1A", "KC_LO_4_1B"],
        "stem": (
            "Instructional Brief: In an interaction design course, given a 4-screen mobile checkout wireframe and Nielsen's "
            "10 usability heuristics reference card, learners must evaluate the interface (Bloom Evaluate / KLI Skill) by "
            "diagnosing heuristic violations and proposing one concrete UI repair per violation.\n\n"
            "Flawed Draft Goal: 'After attending Workshop 1, introduce students to Nielsen's heuristics so they become familiar with good mobile UX.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC_LO_4_1A",
                "flawName": "Instructor verb 'introduce students to' and covert 'become familiar with'",
                "requiredConcept": "'Introduce students to' is an instructor action and 'become familiar with good mobile UX' is both unobservable and vaguely scoped.",
                "detectionKeywords": ["introduce", "instructor", "familiar", "unobservable", "vague", "measurable", "diagnose", "identify", "evaluate", "propose"],
                "socraticQuestion": "Can you directly score whether a learner 'became familiar with good mobile UX', and who performs 'introduce students to'?",
                "conciseDiagnosis": "'Introduce students to' is instructor-centered and 'become familiar with' is unobservable rather than an overt usability critique action.",
            },
            {
                "kcId": "KC_LO_4_1B",
                "flawName": "Workshop attendance pseudo-condition and missing Bloom Evaluate critique + repair scope",
                "requiredConcept": "'After attending Workshop 1' states attendance history instead of the assessment inputs ('Given a 4-screen mobile checkout wireframe and Nielsen's heuristics card'), and the verb must match Bloom Evaluate (diagnosing violations and proposing one UI repair per violation).",
                "detectionKeywords": ["workshop 1", "attending", "given", "wireframe", "checkout", "nielsen", "reference", "violation", "repair", "evaluate"],
                "socraticQuestion": "What specific design artifacts are learners given during assessment (instead of 'After attending Workshop 1'), and what Evaluate-level actions must they perform?",
                "conciseDiagnosis": "Replace 'After attending Workshop 1' with 'Given a 4-screen mobile checkout wireframe and Nielsen's heuristics card' and require diagnosing violations plus proposing one UI repair per violation.",
                "rewriteVerbPattern": r"\b(?:diagnos|identif|evaluat|critiqu)\w*\b.*\b(?:propos|recommend|suggest|specif)\w*\b",
                "rewriteConditionPattern": r"\b(?:given|provided|using)\b.*\b(?:wireframe|checkout|nielsen|heuristics?)\b",
                "rewriteCriterionPattern": r"\b(?:one|1|a)\s+(?:concrete\s+)?(?:ui\s+)?(?:repair|fix|redesign)\s+(?:per|for\s+each)\s+violation\b",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Objective Audit & Rewrite (Scenario 8)",
            "flaw1Fix": "Fix Instructor & Covert Phrasing (LO 4.1a): Replace 'introduce students to' and 'become familiar with' with learner-centered observable verbs ('students will diagnose ... and propose').",
            "flaw2Fix": "Add Artifact Condition & Evaluate Criterion (LO 4.1b): Replace 'After attending Workshop 1' with 'Given a 4-screen mobile checkout wireframe and Nielsen's 10 heuristics reference card' and include 'one concrete UI repair per violation'.",
            "cleanDesignProtocol": "Given a 4-screen mobile checkout wireframe and Nielsen's 10 heuristics reference card, students will diagnose usability violations and propose one concrete UI repair per violation.",
        },
    },
    {
        "activityId": "LO-P09",
        "title": "Scenario 9: Cell Biology Osmosis Principle",
        "domainBadge": "Introductory Biology",
        "objectiveIds": ["KC_LO_4_1A", "KC_LO_4_1B"],
        "stem": (
            "Instructional Brief: In introductory cell biology, learners should master a KLI Principle about osmosis: given "
            "intracellular and extracellular solute concentrations separated by a semipermeable membrane, they should predict "
            "the direction of net water movement and explain why in terms of solute gradient.\n\n"
            "Flawed Draft Goal: 'Demonstrate a potato-core osmosis lab to students after Chapter 5 so they memorize tonicity definitions.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC_LO_4_1A",
                "flawName": "Instructor action 'Demonstrate ... to students' and unobservable 'memorize'",
                "requiredConcept": "'Demonstrate a potato-core lab to students' describes instructor demonstration, and 'memorize' refers to an internal memory process rather than an overt observable action.",
                "detectionKeywords": ["demonstrate", "instructor", "teacher", "memorize", "internal", "observable", "predict", "explain", "students will"],
                "socraticQuestion": "Who performs 'Demonstrate a potato-core lab to students', and why is 'memorize' an internal process rather than an observable performance verb?",
                "conciseDiagnosis": "'Demonstrate ... to students' is instructor-centered and 'memorize' names an internal mental process instead of an overt assessment action.",
            },
            {
                "kcId": "KC_LO_4_1B",
                "flawName": "Prior-chapter pseudo-condition and Fact-definition downgrade instead of causal Principle",
                "requiredConcept": "'After Chapter 5' states prior reading instead of 'Given intracellular and extracellular solute concentrations across a semipermeable membrane', and tonicity definitions miss the KLI Principle of predicting and explaining net water movement.",
                "detectionKeywords": ["chapter 5", "definition", "fact", "principle", "given", "solute", "concentration", "membrane", "direction", "water", "predict", "explain"],
                "socraticQuestion": "Does defining tonicity terms after Chapter 5 test the brief's KLI Principle of predicting and explaining water flow from given solute concentrations?",
                "conciseDiagnosis": "Replace 'after Chapter 5' and rote definitions with 'Given intracellular and extracellular solute concentrations across a semipermeable membrane' and predicting/explaining net water movement.",
                "rewriteVerbPattern": r"\b(?:predict)\w*\b.*\b(?:explain)\w*\b|\b(?:explain\w*\s+why\s+water)\b",
                "rewriteConditionPattern": r"\b(?:given|provided)\b.*\b(?:solute|concentration|membrane)\b",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Objective Audit & Rewrite (Scenario 9)",
            "flaw1Fix": "Make Learner-Centered & Observable (LO 4.1a): Remove instructor 'Demonstrate ... to students' and covert 'memorize', making 'students will predict and explain' the main action.",
            "flaw2Fix": "Align to KLI Principle & Concentration Condition (LO 4.1b): Replace 'after Chapter 5' and definition recall with 'Given intracellular and extracellular solute concentrations separated by a semipermeable membrane' and causal gradient explanation.",
            "cleanDesignProtocol": "Given intracellular and extracellular solute concentrations separated by a semipermeable membrane, students will predict the direction of net water movement and explain why using the solute gradient.",
        },
    },
    {
        "activityId": "LO-P10",
        "title": "Scenario 10: ESL Future-Tense Paragraph Conversion",
        "domainBadge": "Language Learning",
        "objectiveIds": ["KC_LO_4_1A", "KC_LO_4_1B"],
        "stem": (
            "Instructional Brief: In an intermediate ESL grammar lesson, learners are given a 5-sentence paragraph written "
            "in past tense without grammar notes and must apply future-tense conversion rules (KLI Skill / Bloom Apply) "
            "with zero tense-contradiction errors.\n\n"
            "Flawed Draft Goal: 'After completing Grammar Module 2, students will understand future-tense grammar and score 85% on the unit test.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC_LO_4_1A",
                "flawName": "Covert mental verb 'understand future-tense grammar'",
                "requiredConcept": "'Understand future-tense grammar' uses a banned unobservable mental-state verb rather than an overt writing/conversion action such as 'rewrite' or 'convert'.",
                "detectionKeywords": ["understand", "unobservable", "vague", "covert", "measurable", "observable", "rewrite", "convert"],
                "socraticQuestion": "Can an evaluator directly observe 'understand future-tense grammar', or what overt writing verb shows the skill?",
                "conciseDiagnosis": "'Understand' is a covert mental verb; replace it with an overt, observable action verb like 'rewrite' or 'convert'.",
            },
            {
                "kcId": "KC_LO_4_1B",
                "flawName": "Module-completion pseudo-condition and unit-test score proxy ('85% on the unit test')",
                "requiredConcept": "'After completing Grammar Module 2' is prior instruction rather than 'Given a 5-sentence past-tense paragraph without grammar notes', and '85% on the unit test' is a grade proxy rather than 'with zero tense-contradiction errors'.",
                "detectionKeywords": ["module 2", "completing", "given", "past-tense", "past tense", "paragraph", "without", "notes", "85%", "unit test", "proxy", "contradiction", "zero", "no tense"],
                "socraticQuestion": "Compare 'After completing Module 2 ... score 85% on the unit test' with the brief: what exact text/constraint are learners given, and what error standard defines mastery?",
                "conciseDiagnosis": "Replace 'After completing Module 2' and '85% on the unit test' with 'Given a 5-sentence paragraph in past tense without grammar notes' and 'with zero tense-contradiction errors'.",
                "rewriteVerbPattern": r"\b(?:rewrit|convert|transform)\w*\b",
                "rewriteConditionPattern": r"\b(?:given|provided)\b.*\b(?:past[- ]tense|paragraph|without\s+grammar\s+notes)\b",
                "rewriteCriterionPattern": r"\b(?:zero|no|without(?:\s+any)?)\s+tense[- ]contradiction\s+errors?\b",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Objective Audit & Rewrite (Scenario 10)",
            "flaw1Fix": "Replace Covert Verb with Observable Action (LO 4.1a): Change 'understand future-tense grammar' to 'students will rewrite the paragraph in future tense'.",
            "flaw2Fix": "Specify Task Condition & Error Standard (LO 4.1b): Replace 'After completing Grammar Module 2' and '85% on the unit test' with 'Given a 5-sentence paragraph in past tense without grammar notes' and 'with zero tense-contradiction errors'.",
            "cleanDesignProtocol": "Given a 5-sentence paragraph written in past tense without grammar notes, ESL learners will rewrite the paragraph in future tense with zero tense-contradiction errors.",
        },
    },
    {
        "activityId": "LO-P11",
        "title": "Scenario 11: Accounting Adjusting Journal Entries",
        "domainBadge": "Financial Accounting",
        "objectiveIds": ["KC_LO_4_1A", "KC_LO_4_1B"],
        "stem": (
            "Instructional Brief: In introductory financial accounting, given an unadjusted year-end trial balance and three "
            "prepaid-service contracts without sample entry templates, trainees must apply accrual accounting (KLI Skill / "
            "Bloom Apply) to prepare balanced adjusting journal entries.\n\n"
            "Flawed Draft Goal: 'Teach accounting trainees accrual concepts during Week 4 so they state the definition of unearned revenue.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC_LO_4_1A",
                "flawName": "Instructor-centered 'Teach accounting trainees'",
                "requiredConcept": "'Teach accounting trainees accrual concepts' states the instructor's teaching responsibility rather than a learner-centered post-instruction behavior.",
                "detectionKeywords": ["teach", "instructor", "teacher", "student-centered", "learner-centered", "trainees will", "prepare", "record"],
                "socraticQuestion": "Who is the subject of 'Teach accounting trainees accrual concepts' - the instructor or the trainees?",
                "conciseDiagnosis": "'Teach accounting trainees' frames instructor teaching rather than a trainee-centered observable action.",
            },
            {
                "kcId": "KC_LO_4_1B",
                "flawName": "Week-4 timing pseudo-condition and Fact-definition downgrade ('state the definition')",
                "requiredConcept": "'During Week 4' describes course scheduling rather than 'Given an unadjusted trial balance and three prepaid contracts without templates', and 'state the definition' downgrades an accrual-entry KLI Skill into Fact recall.",
                "detectionKeywords": ["week 4", "state", "definition", "fact", "recall", "skill", "apply", "given", "trial balance", "prepaid", "without", "template", "journal", "balanced"],
                "socraticQuestion": "Does 'state the definition of unearned revenue during Week 4' measure the brief's KLI Skill of preparing balanced adjusting entries from an unadjusted trial balance?",
                "conciseDiagnosis": "'During Week 4' is schedule history and 'state the definition' downgrades an Apply-level KLI Skill into Fact recall; specify the trial-balance/contract condition and preparing balanced adjusting entries.",
                "rewriteVerbPattern": r"\b(?:prepar|record|writ|construct|draft)\w*\b",
                "rewriteConditionPattern": r"\b(?:given|provided)\b.*\b(?:trial\s+balance|prepaid|without\s+(?:sample\s+)?templates?)\b",
                "rewriteCriterionPattern": r"\b(?:balanced)\s+(?:adjusting\s+)?(?:journal\s+)?entries\b",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Objective Audit & Rewrite (Scenario 11)",
            "flaw1Fix": "Make Trainee-Centered & Observable (LO 4.1a): Replace 'Teach accounting trainees' with 'accounting trainees will prepare'.",
            "flaw2Fix": "Align to Apply Skill & Task Condition (LO 4.1b): Replace 'during Week 4' and Fact-level 'state the definition' with 'Given an unadjusted year-end trial balance and three prepaid-service contracts without templates' and 'balanced adjusting journal entries'.",
            "cleanDesignProtocol": "Given an unadjusted year-end trial balance and three prepaid-service contracts without sample templates, accounting trainees will prepare balanced adjusting journal entries.",
        },
    },
    {
        "activityId": "LO-P12",
        "title": "Scenario 12: Cybersecurity Phishing Header Triage",
        "domainBadge": "Cybersecurity Training",
        "objectiveIds": ["KC_LO_4_1A", "KC_LO_4_1B"],
        "stem": (
            "Instructional Brief: In an enterprise cybersecurity module, given raw SMTP email headers and sender authentication "
            "records (SPF/DKIM), analysts should evaluate whether a message is spoofed (Bloom Evaluate / KLI Skill) and "
            "cite at least two header indicators supporting their classification.\n\n"
            "Flawed Draft Goal: 'Have analysts click through all security awareness slides to understand phishing threats and define SPF acronyms.'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC_LO_4_1A",
                "flawName": "Slide-completion activity ('click through all slides') and covert 'understand'",
                "requiredConcept": "'Click through all security awareness slides' tracks passive slide navigation rather than a post-training capability, and 'understand phishing threats' is both covert/unobservable and overly broad.",
                "detectionKeywords": ["click", "slides", "activity", "completion", "understand", "unobservable", "broad", "vague", "evaluate", "classify", "determine"],
                "socraticQuestion": "Does clicking through 'all security awareness slides' or 'understand phishing threats' describe an observable triage skill that analysts can demonstrate afterward?",
                "conciseDiagnosis": "'Click through all slides' is passive activity completion and 'understand phishing threats' is covert and overly broad instead of a single observable skill.",
            },
            {
                "kcId": "KC_LO_4_1B",
                "flawName": "Fact-definition downgrade ('define SPF acronyms') and missing SMTP-header condition & two-indicator criterion",
                "requiredConcept": "'Define SPF acronyms' downgrades Bloom Evaluate into Fact recall and omits 'Given raw SMTP email headers and SPF/DKIM records' plus citing at least two header indicators.",
                "detectionKeywords": ["define", "acronym", "fact", "recall", "evaluate", "classify", "spoof", "given", "smtp", "header", "spf", "dkim", "two", "cite"],
                "socraticQuestion": "Why does 'define SPF acronyms' fail to assess whether analysts can classify a spoofed email from given SMTP headers and SPF/DKIM records?",
                "conciseDiagnosis": "'Define SPF acronyms' tests Fact recall instead of Bloom Evaluate; specify 'Given raw SMTP email headers and SPF/DKIM records' and citing at least two header indicators.",
                "rewriteVerbPattern": r"\b(?:evaluat|classif|determin|judg)\w*\b",
                "rewriteConditionPattern": r"\b(?:given|provided)\b.*\b(?:smtp|headers?|spf|dkim)\b",
                "rewriteCriterionPattern": r"\b(?:at\s+least\s+)?(?:two|2)\s+(?:supporting\s+)?(?:header\s+)?indicators?\b",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Objective Audit & Rewrite (Scenario 12)",
            "flaw1Fix": "Replace Slide Clicking & Covert Verb (LO 4.1a): Drop 'click through all security awareness slides' and 'understand phishing threats', centering on 'analysts will classify/evaluate'.",
            "flaw2Fix": "Align to Bloom Evaluate & Header Condition (LO 4.1b): Replace 'define SPF acronyms' with 'Given raw SMTP email headers and SPF/DKIM authentication records' and citing at least two header indicators.",
            "cleanDesignProtocol": "Given raw SMTP email headers and SPF/DKIM authentication records, analysts will classify whether an email is spoofed and cite at least two supporting header indicators.",
        },
    },
]
