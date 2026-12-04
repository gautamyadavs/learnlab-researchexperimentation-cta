"""
Forms C and D (20 disjoint assessment items: LO-Q01C..LO-Q10C and LO-Q01D..LO-Q10D)
for Study 3 (writing_los_v1 — CMU 05-823 Module 4.1: Writing Measurable Learning Objectives).
"""

from quiz_items_ab import (
    BANNED_ACTIVITY_PATTERNS,
    BANNED_COVERT_VERB_PATTERNS,
    BANNED_INSTRUCTOR_PATTERNS,
    BANNED_PRIOR_INSTRUCTION_CONDITION_PATTERNS,
    BANNED_ROTE_DOWNGRADE_PATTERNS,
    OBSERVABLE_LO1_VERBS,
)

QUIZ_ITEMS_CD = [
    # ==================== FORM C (Post-Quiz Attempt 2: 6 MCQ + 4 Open-Ended) ====================
    {
        "activityId": "LO-Q01C",
        "formId": "Form_C",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_multiple_choice",
        "title": "Distinguishing Student Capabilities from Instructional Events",
        "stem": (
            "An accounting instructor is building a unit on bank-statement reconciliations. "
            "Which candidate statement defines a learner-centered, measurable learning objective?"
        ),
        "choices": [
            (
                "a",
                "Given a company cash ledger and monthly bank statement, students will reconcile outstanding checks.",
                True,
                "Correct. Naming students as the actor and requiring them to reconcile outstanding checks from given records states an observable outcome.",
            ),
            (
                "b",
                "Demonstrate step-by-step bank-statement reconciliation procedures to students using a sample ledger.",
                False,
                "Not quite. Demonstrating procedures to students describes instructor presentation rather than what students will perform afterward.",
            ),
            (
                "c",
                "Students will watch the recorded bank-reconciliation walkthrough video before Friday's recitation.",
                False,
                "Not quite. Watching a walkthrough video is a passive instructional activity rather than an assessable accounting skill.",
            ),
            (
                "d",
                "Students will understand why monthly bank-statement reconciliations detect unauthorized cash withdrawals.",
                False,
                "Not quite. 'Understand' names a covert mental state rather than an overt action that an evaluator can directly score.",
            ),
        ],
        "explanation": "Measurable objectives (LO 4.1a) specify post-instruction learner behaviors ('reconcile outstanding checks'), avoiding instructor demonstrations, video-watching activities, and covert 'understand'.",
    },
    {
        "activityId": "LO-Q02C",
        "formId": "Form_C",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_multiple_choice",
        "title": "Matching Action Verbs to KLI Fact Goals",
        "stem": (
            "In an introductory Mandarin module, the instructor's explicit goal for Lesson 1 is KLI fact acquisition "
            "for twenty food-menu characters rather than sentence composition. Which objective best matches that KLI category?"
        ),
        "choices": [
            (
                "a",
                "Given an English food term from the twenty-item list, students will recall the matching Mandarin character.",
                True,
                "Correct. Recalling the matching character for a given English word directly assesses constant KLI fact association at the intended scope.",
            ),
            (
                "b",
                "Given a restaurant role-play prompt, students will compose an original five-line Mandarin dialogue ordering dinner.",
                False,
                "Not quite. Composing an original dialogue targets higher-level KLI skill/create generation rather than Lesson 1's constant vocabulary facts.",
            ),
            (
                "c",
                "Given regional Chinese menus, students will explain historical principles shaping northern and southern cuisines.",
                False,
                "Not quite. Explaining historical culinary relationships assesses KLI principle sense-making rather than vocabulary fact retrieval.",
            ),
            (
                "d",
                "Teach Mandarin beginners twenty food-menu characters so they become familiar with basic restaurant vocabulary.",
                False,
                "Not quite. 'Teach beginners' is instructor-centered and 'become familiar with' is unobservable rather than an overt recall behavior.",
            ),
        ],
        "explanation": "When a lesson genuinely targets KLI facts (M04.1a Slides 16-17, LO 4.1b), specific retrieval verbs like 'recall' or 'recognize' match the goal without over- or under-shooting.",
    },
    {
        "activityId": "LO-Q03C",
        "formId": "Form_C",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_multiple_choice",
        "title": "Replacing Vague Affective and Mental Verbs",
        "stem": (
            "A civil-engineering instructor drafts: 'Students will appreciate ethical trade-offs in flood-levee siting decisions.' "
            "Which revision makes the student behavior directly observable?"
        ),
        "choices": [
            (
                "a",
                "Given two competing flood-levee siting proposals, students will compare upstream and downstream risk trade-offs.",
                True,
                "Correct. Comparing specific risk trade-offs across two proposals replaces covert 'appreciate' with an overt, assessable verbal performance.",
            ),
            (
                "b",
                "Students will internalize core engineering ethics trade-offs regarding flood-levee siting near neighboring towns.",
                False,
                "Not quite. 'Internalize' remains a private mental or affective process just as unobservable as 'appreciate'.",
            ),
            (
                "c",
                "Present two historical flood-levee failure case studies to civil-engineering students during Week 6.",
                False,
                "Not quite. 'Present ... case studies to students' switches to an instructor action instead of stating a student behavior.",
            ),
            (
                "d",
                "Students will attend a guest panel discussing flood-levee ethics and community displacement.",
                False,
                "Not quite. Attending a guest panel records physical attendance at an event rather than measuring a learned analytical skill.",
            ),
        ],
        "explanation": "Replacing 'appreciate' or 'internalize' with an overt action verb like 'compare' (LO 4.1a) turns an unobservable disposition into an assessable capability.",
    },
    {
        "activityId": "LO-Q04C",
        "formId": "Form_C",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_multiple_choice",
        "title": "Targeting Revised Bloom's Analyze (Differentiating) Level",
        "stem": (
            "In a clinical reasoning course, the instructor targets Revised Bloom's Analyze (Differentiating) process "
            "when students review lengthy emergency-room intake notes. Which objective aligns with that cognitive level?"
        ),
        "choices": [
            (
                "a",
                "Given a lengthy intake note, students will separate diagnostic red-flag findings from incidental details.",
                True,
                "Correct. Distinguishing relevant diagnostic findings from irrelevant details in an unfamiliar note directly instantiates Bloom's Analyze (Differentiating) process.",
            ),
            (
                "b",
                "Given a cardiology flashcard deck, students will recall the normal adult resting heart-rate range in bpm.",
                False,
                "Not quite. Recalling a normal vital-sign range from flashcards targets Bloom's Remember level rather than analytical differentiation.",
            ),
            (
                "c",
                "Given a patient weight in kilograms, students will calculate a standard weight-based epinephrine dosage.",
                False,
                "Not quite. Executing a standard dosage multiplication formula targets Bloom's Apply (Executing) level rather than Analyze.",
            ),
            (
                "d",
                "After reading Chapter 7, students will understand which lengthy intake notes signal acute cardiac distress.",
                False,
                "Not quite. 'Understand' is not an observable action verb, and 'After reading Chapter 7' describes prior instruction rather than a task input.",
            ),
        ],
        "explanation": "Revised Bloom's Analyze -> Differentiating (LO 4.1b, M04.1b Slide 6) specifically involves distinguishing relevant/important parts from irrelevant parts in presented material.",
    },
    {
        "activityId": "LO-Q05C",
        "formId": "Form_C",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_multiple_choice",
        "title": "Diagnosing Bare Topic Listings vs. Behavioral Objectives",
        "stem": (
            "A biology syllabus includes the following bullet under Week 3 Learning Objectives: "
            "'Cellular respiration, glycolysis pathways, and mitochondrial ATP synthesis.' What is wrong with this entry?"
        ),
        "choices": [
            (
                "a",
                "It names content topics without specifying any observable behavior learners should perform with that content.",
                True,
                "Correct. Listing subject-matter nouns tells readers what topics are covered rather than whether students must recall, trace, or explain them.",
            ),
            (
                "b",
                "It sets an unrealistically strict numeric mastery degree that penalizes minor spelling mistakes.",
                False,
                "Not quite. No mastery degree appears at all; the entry is simply a verb-less list of biology content topics.",
            ),
            (
                "c",
                "It restricts students to a single closed-book testing condition without laboratory equipment.",
                False,
                "Not quite. No assessment condition is stated; the entry lacks an audience, an action verb, and a performance context.",
            ),
            (
                "d",
                "It uses a Bloom Create verb that exceeds introductory biology students' prior chemistry background.",
                False,
                "Not quite. No verb of any Bloom level is present because 'synthesis' here is a biochemical noun phrase ('ATP synthesis').",
            ),
        ],
        "explanation": "One of the four classic objective-writing errors in ABCD (LO 4.1a, M04.1a Slide 14 'Law of gravity') is listing bare syllabus topics with no learner action verb.",
    },
    {
        "activityId": "LO-Q06C",
        "formId": "Form_C",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_multiple_choice",
        "title": "Distinguishing Task Conditions from Prior Coursework",
        "stem": (
            "Which phrase functions as a valid ABCD performance Condition rather than describing prior instruction?"
        ),
        "choices": [
            (
                "a",
                "Given an unannotated circuit schematic and a digital multimeter...",
                True,
                "Correct. Naming the circuit schematic and multimeter defines the exact artifacts and tools available to the learner during assessment performance.",
            ),
            (
                "b",
                "After completing six weekly electronics lab sessions and two homework sets...",
                False,
                "Not quite. Listing prior lab sessions and homework describes instructional history leading up to testing rather than the assessment context.",
            ),
            (
                "c",
                "Following the instructor's live demonstration on series and parallel resistors...",
                False,
                "Not quite. Referring to the instructor's prior demonstration describes a teaching event rather than what inputs learners receive when assessed.",
            ),
            (
                "d",
                "Upon reading Chapters 3 and 4 of the introductory circuit-analysis textbook...",
                False,
                "Not quite. Completing assigned textbook chapters describes study preparation rather than the task circumstances under which performance occurs.",
            ),
        ],
        "explanation": "In ABCD (LO 4.1b), Condition (C) specifies what materials, representations, or constraints accompany the performance task itself ('Given a schematic and multimeter...'), not prior learning activities.",
    },
    {
        "activityId": "LO-Q07C",
        "formId": "Form_C",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Fixing Classroom Activity & Covert Verb (Healthcare Conflict)",
        "stem": (
            "Context: Interprofessional healthcare workshop (target skill: identifying communication breakdowns that escalate clinical handoff errors).\n"
            "Flawed Draft: 'Play a role-play video of two clinicians arguing and organize a group chat so trainees understand handoff breakdowns.'\n"
            "Task: Rewrite this draft as one concise, learner-centered, measurable 1-sentence learning objective."
        ),
        "inputPlaceholder": "Given ..., trainees will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given a clinical shift-handoff scenario, trainees will identify the communication breakdowns that contribute to handoff errors.",
        "rubricCriteria": [
            {
                "criterionId": "C1_TRAINEE_OUTCOME",
                "label": "Learner-centered outcome replacing video playback & group chat (0.5 pt)",
                "requiredConcept": "Frames trainees/students/learners performing an assessable outcome rather than instructor video playback or organizing a group chat.",
                "points": 0.5,
                "detectionKeywords": ["trainees", "students", "learners", "clinicians", "identify", "diagnose", "explain", "handoff", "breakdown"],
                "requiredConceptGroups": [
                    r"\b(?:trainees?|students?|learners?|nurses?|clinicians?)\b",
                    r"\b(?:handoff|communication|breakdown|error|conflict)\w*\b",
                ],
                "disallowedPatterns": BANNED_INSTRUCTOR_PATTERNS + BANNED_ACTIVITY_PATTERNS + [r"^\s*play\s+a\b"],
                "feedbackIfMissing": "Center the objective on what trainees will do afterward rather than playing a video or organizing a group chat.",
            },
            {
                "criterionId": "C2_OVERT_HANDOFF_VERB",
                "label": "Observable verb replacing covert 'understand' (0.5 pt)",
                "requiredConcept": "Replaces covert 'understand' with an overt action verb (such as identify, diagnose, classify, or explain) targeting communication/handoff breakdowns.",
                "points": 0.5,
                "detectionKeywords": ["identify", "diagnose", "classify", "explain", "describe", "pinpoint", "flag"],
                "requiredConceptGroups": [
                    OBSERVABLE_LO1_VERBS,
                    r"\b(?:handoff|communication|breakdown|error)\w*\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS,
                "feedbackIfMissing": "Replace covert 'understand' with an overt observable verb such as 'identify communication breakdowns'.",
            },
        ],
        "validationSamples": {
            "full": "Given a clinical handoff transcript, trainees will identify the communication breakdowns that escalate handoff errors.",
            "partial": "Trainees will understand how communication breakdowns escalate clinical handoff errors.",
            "zero": "Play a role-play video and organize a group chat so trainees understand handoff breakdowns.",
        },
        "explanation": "Full credit (1.0) shifts from instructor/group-chat activities to a trainee outcome (0.5) and replaces covert 'understand' with an overt verb like 'identify' (0.5).",
    },
    {
        "activityId": "LO-Q08C",
        "formId": "Form_C",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Aligning KLI Principle & Condition (Natural Selection)",
        "stem": (
            "Brief: In evolutionary biology, given an unfamiliar population trait table and an environmental shift scenario without textbook notes, learners must demonstrate a KLI Principle by predicting and explaining how allele frequencies change across generations.\n"
            "Flawed Draft: 'After reading Chapter 9, students will state the textbook definition of natural selection.'\n"
            "Task: Rewrite this draft as one 1-sentence learning objective aligned to the brief's KLI Principle and task condition."
        ),
        "inputPlaceholder": "Given ..., students will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given an unfamiliar population trait table and an environmental shift scenario without textbook notes, students will predict and explain how allele frequencies change across generations.",
        "rubricCriteria": [
            {
                "criterionId": "C1_PRINCIPLE_EVOLUTION_VERB",
                "label": "Observable KLI Principle verb (predict/explain allele change) (0.5 pt)",
                "requiredConcept": "Uses a causal Principle verb ('predict' and/or 'explain' how allele/trait frequencies change) rather than Fact definition recall ('state the definition') or covert 'understand'.",
                "points": 0.5,
                "detectionKeywords": ["predict", "explain", "allele", "trait", "frequenc", "generation"],
                "requiredConceptGroups": [
                    r"\b(?:predict\w*|explain\w*|analyz\w*|justify\w*)\b",
                    r"\b(?:allele|trait|frequenc\w*|population)\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS + BANNED_INSTRUCTOR_PATTERNS + BANNED_ROTE_DOWNGRADE_PATTERNS,
                "feedbackIfMissing": "Replace 'state the definition' with a KLI Principle verb ('predict and explain' how allele frequencies change).",
            },
            {
                "criterionId": "C2_POPULATION_CONDITION",
                "label": "Trait-table/environmental-shift condition replacing Chapter 9 (0.5 pt)",
                "requiredConcept": "Specifies the assessment condition ('Given an unfamiliar population trait table and environmental shift [without notes]') and removes 'After reading Chapter 9'.",
                "points": 0.5,
                "detectionKeywords": ["given", "provided", "population", "trait", "table", "environment", "shift", "without"],
                "requiredConceptGroups": [
                    r"\b(?:given|provided|from\s+an?)\b",
                    r"\b(?:trait|population|environment\w*\s+shift|scenario)\b",
                ],
                "disallowedPatterns": BANNED_PRIOR_INSTRUCTION_CONDITION_PATTERNS,
                "feedbackIfMissing": "Replace 'After reading Chapter 9' with the assessment Condition ('Given an unfamiliar population trait table and environmental shift without notes').",
            },
        ],
        "validationSamples": {
            "full": "Given an unfamiliar population trait table and environmental shift scenario without notes, students will predict and explain how allele frequencies change across generations.",
            "partial": "Students will explain how allele frequencies change across generations under selective pressure.",
            "zero": "After reading Chapter 9, students will state the definition of natural selection.",
        },
        "explanation": "Full credit (1.0) pairs a causal KLI Principle verb ('predict and explain allele frequency changes', 0.5) with the trait-table/environmental-shift task condition (0.5).",
    },
    {
        "activityId": "LO-Q09C",
        "formId": "Form_C",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Narrowing Sprawl to One Observable Skill (UX Interviewing)",
        "stem": (
            "Context: UX research methods lesson (single target skill for this exercise: rewriting leading user-interview questions into neutral open-ended prompts).\n"
            "Flawed Draft: 'Students will know UX research planning, participant recruiting, neutral interviewing, affinity diagramming, and executive slide storytelling.'\n"
            "Task: Rewrite this draft as one concise, learner-centered, observable 1-sentence learning objective focused strictly on the target skill."
        ),
        "inputPlaceholder": "Given ..., students will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given a draft interview guide containing leading questions, students will rewrite each leading question as a neutral open-ended prompt.",
        "rubricCriteria": [
            {
                "criterionId": "C1_NEUTRAL_QUESTION_FOCUS",
                "label": "Learner-centered focus narrowed to leading-to-neutral question rewriting (0.5 pt)",
                "requiredConcept": "Centers on students addressing leading/neutral interview prompts and drops recruiting, affinity diagramming, and executive storytelling sprawl.",
                "points": 0.5,
                "detectionKeywords": ["students", "learners", "leading", "neutral", "open-ended", "interview", "question", "prompt"],
                "requiredConceptGroups": [
                    r"\b(?:students?|learners?|researchers?)\b",
                    r"\b(?:leading|neutral|open-ended|interview)\b",
                ],
                "disallowedPatterns": BANNED_INSTRUCTOR_PATTERNS + [r"\baffinity\s+diagram\w*\b", r"\bexecutive\s+slide\b"],
                "feedbackIfMissing": "Drop multi-phase UX sprawl (recruiting, affinity diagramming, slide storytelling) and focus strictly on interview questions.",
            },
            {
                "criterionId": "C2_OVERT_REWRITE_VERB",
                "label": "Overt verb ('rewrite/revise/convert') replacing covert 'know' (0.5 pt)",
                "requiredConcept": "Replaces covert 'know' with an overt action verb such as 'rewrite', 'revise', or 'convert' leading questions into neutral open-ended prompts.",
                "points": 0.5,
                "detectionKeywords": ["rewrite", "revise", "convert", "rephrase", "transform"],
                "requiredConceptGroups": [
                    r"\b(?:rewrit\w*|revis\w*|convert\w*|rephras\w*|transform\w*)\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS,
                "feedbackIfMissing": "Replace covert 'know' with an observable verb like 'rewrite' leading questions into neutral open-ended prompts.",
            },
        ],
        "validationSamples": {
            "full": "Given a list of leading user-interview questions, students will rewrite them as neutral open-ended prompts.",
            "partial": "Students will know the difference between leading and neutral user-interview questions.",
            "zero": "Expose students to UX recruiting, affinity diagramming, and executive slide storytelling.",
        },
        "explanation": "Full credit (1.0) isolates the single neutral-question skill from the 5-topic list (0.5) and replaces covert 'know' with overt 'rewrite/revise' (0.5).",
    },
    {
        "activityId": "LO-Q10C",
        "formId": "Form_C",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Full ABCD Synthesis (Chemical Equation Balancing)",
        "stem": (
            "Brief: In high-school chemistry, given an unbalanced combustion reaction without a reference key, students must apply conservation of mass (KLI Skill / Bloom Apply) to write whole-number stoichiometric coefficients so atom counts match on both sides with zero atom imbalances.\n"
            "Flawed Draft: 'After Chemistry Lab 2, students will memorize combustion reactions and score 85% on Exam 2.'\n"
            "Task: Rewrite this draft as one complete 1-sentence ABCD learning objective aligned to the brief."
        ),
        "inputPlaceholder": "Given ..., students will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given an unbalanced combustion reaction without a reference key, students will balance the equation using whole-number coefficients with zero atom imbalances.",
        "rubricCriteria": [
            {
                "criterionId": "C1_APPLY_BALANCE_VERB",
                "label": "Observable Bloom Apply equation-balancing verb (0.5 pt)",
                "requiredConcept": "Uses an observable Apply verb ('balance', 'assign/write whole-number coefficients') rather than covert 'memorize' or rote definition recall.",
                "points": 0.5,
                "detectionKeywords": ["balance", "assign", "write", "determine", "coefficient", "combustion", "equation"],
                "requiredConceptGroups": [
                    r"\b(?:balanc\w*|assign\w*|writ\w*|determin\w*|calculat\w*)\b",
                    r"\b(?:coefficient\w*|equation|reaction|combustion)\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS + BANNED_INSTRUCTOR_PATTERNS + BANNED_ROTE_DOWNGRADE_PATTERNS,
                "feedbackIfMissing": "Replace 'memorize combustion reactions' with an Apply-level verb ('balance the equation using whole-number coefficients').",
            },
            {
                "criterionId": "C2_REACTION_CONDITION_AND_ATOM_DEGREE",
                "label": "Unbalanced-reaction condition + equal-atom/zero-imbalance degree (0.5 pt)",
                "requiredConcept": "Includes both the Condition ('Given an unbalanced combustion reaction [without a key]') and the mastery Criterion ('zero atom imbalances' / 'equal atom counts on both sides'), removing 'After Lab 2' and '85% on Exam 2'.",
                "points": 0.5,
                "detectionKeywords": ["given", "unbalanced", "combustion", "without", "zero", "imbalance", "both sides", "equal"],
                "requiredConceptGroups": [
                    r"\b(?:given|provided)\b.*\b(?:unbalanced|combustion|reaction|equation)\b",
                    r"\b(?:zero\s+atom\s+imbalanc\w*|no\s+atom\s+imbalanc\w*|match\w*\s+on\s+both\s+sides|equal\s+atom\w*\s+on\s+both\s+sides)\b",
                ],
                "disallowedPatterns": BANNED_PRIOR_INSTRUCTION_CONDITION_PATTERNS,
                "feedbackIfMissing": "Include both 'Given an unbalanced combustion reaction without a reference key' and the brief's mastery criterion ('zero atom imbalances / matching atom counts on both sides').",
            },
        ],
        "validationSamples": {
            "full": "Given an unbalanced combustion reaction without a reference key, students will balance the equation using whole-number coefficients with zero atom imbalances.",
            "partial": "Students will balance combustion equations using whole-number stoichiometric coefficients.",
            "zero": "After Chemistry Lab 2, students will memorize combustion reactions and score 85% on Exam 2.",
        },
        "explanation": "Full credit (1.0) pairs an Apply-level equation-balancing verb (0.5) with the unbalanced-reaction Condition and 'zero atom imbalances' Degree (0.5).",
    },

    # ==================== FORM D (Post-Quiz Attempt 3: 6 MCQ + 4 Open-Ended) ====================
    {
        "activityId": "LO-Q01D",
        "formId": "Form_D",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_multiple_choice",
        "title": "Identifying Learner-Centered Measurable Outcomes in Engineering",
        "stem": (
            "A mechanical-engineering instructor is designing a module on beam shear-and-moment diagrams. "
            "Which statement is a student-centered, observable learning objective?"
        ),
        "choices": [
            (
                "a",
                "Given a simply supported beam with point loads, students will construct the shear-force diagram.",
                True,
                "Correct. Specifying that students construct a shear-force diagram from a loaded beam defines a learner-centered, directly inspectable outcome.",
            ),
            (
                "b",
                "Derive shear-and-moment equations on the whiteboard for students using two cantilever beam examples.",
                False,
                "Not quite. Deriving equations on the whiteboard for students describes instructor lecturing rather than student performance.",
            ),
            (
                "c",
                "Students will work in lab triads to complete Tutorial Sheet 4 on beam free-body diagrams.",
                False,
                "Not quite. Completing Tutorial Sheet 4 in triads names a classroom exercise rather than an independent capability assessed afterward.",
            ),
            (
                "d",
                "Students will develop an intuitive feel for internal bending moments along loaded structural beams.",
                False,
                "Not quite. Developing an 'intuitive feel' is covert and unobservable unless translated into an overt action like 'construct' or 'predict'.",
            ),
        ],
        "explanation": "Measurable objectives (LO 4.1a) center on overt post-instruction student performance ('construct the shear-force diagram'), not whiteboard lecturing, worksheet completion, or covert intuition.",
    },
    {
        "activityId": "LO-Q02D",
        "formId": "Form_D",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_multiple_choice",
        "title": "Aligning Verbs When Moving from KLI Skill to KLI Principle",
        "stem": (
            "Students can already compute sample standard deviation procedurally, and the instructor now wants a KLI principle "
            "objective explaining why adding a constant c to each data point leaves standard deviation unchanged. Which objective aligns best?"
        ),
        "choices": [
            (
                "a",
                "Given a numeric dataset shifted by constant c, students will explain why deviations from the mean stay unchanged.",
                True,
                "Correct. Explaining why shifting both each value and the mean by c preserves every deviation directly measures causal KLI principle understanding.",
            ),
            (
                "b",
                "Given five whole numbers shifted by constant c, students will compute the unchanged standard deviation numerically.",
                False,
                "Not quite. Computing standard deviation on five numbers assesses routine procedural KLI skill rather than causal explanation of shift invariance.",
            ),
            (
                "c",
                "Given a statistics symbol chart, students will identify the Greek letter sigma used for population spread.",
                False,
                "Not quite. Identifying Greek notation assesses a constant KLI fact rather than the conceptual reason spread stays invariant under addition.",
            ),
            (
                "d",
                "After Lecture 6, students will appreciate how shifting datasets simplifies mental standard-deviation checks.",
                False,
                "Not quite. 'Appreciate' is an unobservable affective verb, and 'After Lecture 6' states instructional history rather than a task input.",
            ),
        ],
        "explanation": "Under KLI (LO 4.1b, M04.1a Slides 12-13), moving from procedural calculation (Skill) to conceptual sense-making (Principle) requires verbs like 'explain why' or 'compare'.",
    },
    {
        "activityId": "LO-Q03D",
        "formId": "Form_D",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_multiple_choice",
        "title": "Spotting Unobservable Verbs Disguised in Student-Centered Syntax",
        "stem": (
            "Consider the draft objective: 'Given an unfamiliar Python traceback, students will be familiar with key exception types.' "
            "Why does this objective still fail measurability despite having a Condition and Audience?"
        ),
        "choices": [
            (
                "a",
                "The verb phrase 'be familiar with' describes covert recognition comfort rather than an overt action.",
                True,
                "Correct. Even with 'Given a traceback' and 'students', 'be familiar with' cannot be directly observed until replaced by 'identify' or 'fix'.",
            ),
            (
                "b",
                "The phrase 'be familiar with' turns the statement into an instructor lecture plan rather than student prose.",
                False,
                "Not quite. 'Students' is the grammatical actor, so it is student-directed; the flaw is that 'be familiar with' is covert and unobservable.",
            ),
            (
                "c",
                "Naming 'students' as the subject violates ABCD because Audience should be omitted from technical goals.",
                False,
                "Not quite. Naming 'students' fulfills Audience (A) cleanly; the measurability flaw lies strictly in 'be familiar with'.",
            ),
            (
                "d",
                "Focusing on Python tracebacks bundles too many programming languages into a compound curriculum goal.",
                False,
                "Not quite. Interpreting Python tracebacks is narrow in topic; it simply needs an observable behavior verb such as 'diagnose the exception'.",
            ),
        ],
        "explanation": "Adding a Condition and Audience cannot rescue an unobservable Behavior phrase like 'be familiar with' (LO 4.1a); Behavior (B) must be an overt action.",
    },
    {
        "activityId": "LO-Q04D",
        "formId": "Form_D",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_multiple_choice",
        "title": "Targeting Revised Bloom's Create (Generating/Designing) Level",
        "stem": (
            "In an experimental-biology seminar, the instructor wants an objective at Revised Bloom's Create level "
            "where students design a controlled test for an observed plant-tropism phenomenon. Which objective fits?"
        ),
        "choices": [
            (
                "a",
                "Given an unexplained seedling bending case, students will design a controlled experiment testing light and gravity.",
                True,
                "Correct. Devising an original controlled experimental procedure to test competing hypotheses operates at Revised Bloom's Create (Planning/Designing) level.",
            ),
            (
                "b",
                "Given a diagram of phototropism, students will label the shoot apex and shaded auxin-transport side.",
                False,
                "Not quite. Labeling parts on a familiar diagram operates at Bloom's Remember level rather than devising a novel experimental plan.",
            ),
            (
                "c",
                "Given published auxin concentration data, students will summarize the main trend in one short sentence.",
                False,
                "Not quite. Summarizing presented data operates at Bloom's Understand (Summarizing) level rather than designing a new experiment.",
            ),
            (
                "d",
                "Given a controlled lab design report, students will check whether sample sizes support the conclusion.",
                False,
                "Not quite. Checking internal consistency of an existing report operates at Bloom's Evaluate level rather than Create.",
            ),
        ],
        "explanation": "Revised Bloom's Create category (LO 4.1b, M04.1b Slide 6: Generating, Planning/Designing, Producing) involves devising an original plan or product to meet criteria.",
    },
    {
        "activityId": "LO-Q05D",
        "formId": "Form_D",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_multiple_choice",
        "title": "Decomposing Compound Multi-Verb Objectives",
        "stem": (
            "An instructional designer reviews: 'Given raw census tables, students will clean missing values, fit spatial models, "
            "and write a municipal housing brief.' What is the best reason to split this objective?"
        ),
        "choices": [
            (
                "a",
                "A learner could succeed at data cleaning yet struggle with spatial modeling or policy-brief writing.",
                True,
                "Correct. Because cleaning data, fitting spatial models, and writing policy briefs are distinct KCs, separating them enables precise assessment and feedback.",
            ),
            (
                "b",
                "Combining spatial models with a housing brief turns 'Given raw census tables' into an instructor action.",
                False,
                "Not quite. 'Given raw census tables' is a valid task Condition; the issue is bundling three distinct analytical and writing skills into one item.",
            ),
            (
                "c",
                "Verbs like 'clean', 'fit', and 'write' are covert mental states that cannot be observed in student work.",
                False,
                "Not quite. All three verbs are overt and observable; the defect is combining three separate knowledge components into a single objective.",
            ),
            (
                "d",
                "Objectives in data-science courses must avoid mentioning real-world municipal contexts like housing.",
                False,
                "Not quite. Authentic contexts clarify transfer conditions; splitting the three verbs simply gives each KC its own clean learning curve.",
            ),
        ],
        "explanation": "KLI's single-KC specificity rule (LO 4.1a, OLI LLSS Slide 53) ensures each objective maps to one coherent skill so assessment data pinpoints exactly where learners struggle.",
    },
    {
        "activityId": "LO-Q06D",
        "formId": "Form_D",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_multiple_choice",
        "title": "Evaluating Meaningful Mastery Degrees vs. Vague Adverbs",
        "stem": (
            "Compare two endings for 'Given a pediatric weight in kilograms and a dosing chart, nursing students will calculate liquid amoxicillin volume...': "
            "(1) '...accurately and effectively' versus (2) '...within 0.1 mL of the chart target.' Why is (2) superior?"
        ),
        "choices": [
            (
                "a",
                "It defines an objective tolerance threshold so independent graders agree on whether a response meets mastery.",
                True,
                "Correct. Specifying 'within 0.1 mL' provides a concrete, verifiable Degree (D), whereas adverbs like 'effectively' leave acceptable error undefined.",
            ),
            (
                "b",
                "It converts an instructor-centered teaching statement into a learner-centered audience specification.",
                False,
                "Not quite. Both endings already share 'nursing students' as the Audience; ending (2) specifically clarifies the Degree of mastery.",
            ),
            (
                "c",
                "It shifts the cognitive demand from Bloom's Remember category up to Bloom's Create category.",
                False,
                "Not quite. Both versions assess the same Apply-level dosage calculation; ending (2) improves the precision of the mastery criterion.",
            ),
            (
                "d",
                "It replaces task-authentic clinical inputs with prior attendance at pediatric pharmacology lectures.",
                False,
                "Not quite. The Condition ('Given a pediatric weight and dosing chart') stays task-authentic; ending (2) adds a clear error tolerance.",
            ),
        ],
        "explanation": "In ABCD (LO 4.1b), when precision matters, Degree (D) should state an explicit tolerance or quality criterion ('within 0.1 mL') rather than circular adverbs ('effectively').",
    },
    {
        "activityId": "LO-Q07D",
        "formId": "Form_D",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Fixing Instructor Framing & Covert Verb (Accessibility Audit)",
        "stem": (
            "Context: Web development lesson on HTML accessibility (target skill: identifying missing alt-text and form-label defects in an HTML page).\n"
            "Flawed Draft: 'Walk students through WCAG guidelines in class so they appreciate screen-reader accessibility.'\n"
            "Task: Rewrite this draft as one concise, learner-centered, measurable 1-sentence learning objective."
        ),
        "inputPlaceholder": "Given ..., students will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given an HTML page snippet, students will identify missing image alt-text and unassociated form-label accessibility defects.",
        "rubricCriteria": [
            {
                "criterionId": "C1_LEARNER_WCAG_OUTCOME",
                "label": "Learner-centered outcome replacing 'Walk students through' (0.5 pt)",
                "requiredConcept": "Centers on students/learners performing an accessibility check rather than instructor 'Walk students through WCAG guidelines in class'.",
                "points": 0.5,
                "detectionKeywords": ["students", "learners", "developers", "identify", "flag", "diagnose", "locate", "alt", "label", "accessibility"],
                "requiredConceptGroups": [
                    r"\b(?:students?|learners?|developers?)\b",
                    r"\b(?:alt[- ]?text|label|html|accessibility|wcag|defect)\w*\b",
                ],
                "disallowedPatterns": BANNED_INSTRUCTOR_PATTERNS + BANNED_ACTIVITY_PATTERNS + [r"^\s*walk\s+students\b"],
                "feedbackIfMissing": "Make students the actor performing an accessibility task rather than 'Walk students through WCAG guidelines'.",
            },
            {
                "criterionId": "C2_OVERT_DEFECT_VERB",
                "label": "Observable verb replacing covert 'appreciate' (0.5 pt)",
                "requiredConcept": "Replaces covert 'appreciate' with an overt verb (such as identify, flag, locate, diagnose, or fix) targeting alt-text/form-label accessibility defects.",
                "points": 0.5,
                "detectionKeywords": ["identify", "flag", "locate", "diagnose", "fix", "audit", "detect"],
                "requiredConceptGroups": [
                    OBSERVABLE_LO1_VERBS,
                    r"\b(?:alt[- ]?text|label|accessibility|defect|violation)\w*\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS,
                "feedbackIfMissing": "Replace covert 'appreciate' with an observable verb like 'identify missing alt-text and form-label defects'.",
            },
        ],
        "validationSamples": {
            "full": "Given an HTML form snippet, students will identify missing alt-text and form-label accessibility defects.",
            "partial": "Students will appreciate why HTML pages need alt-text and form labels for accessibility.",
            "zero": "Walk students through WCAG guidelines so they appreciate screen-reader accessibility.",
        },
        "explanation": "Full credit (1.0) converts 'Walk students through...' into a student outcome (0.5) and replaces covert 'appreciate' with an overt verb like 'identify' (0.5).",
    },
    {
        "activityId": "LO-Q08D",
        "formId": "Form_D",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Aligning KLI Principle & Condition (Ohm's Law Circuits)",
        "stem": (
            "Brief: In introductory physics, given a simple series-circuit schematic with fixed voltage without formula notes, learners must demonstrate a KLI Principle by explaining how doubling total resistance affects circuit current.\n"
            "Flawed Draft: 'After completing Circuit Lab 1, students will state Ohm's law formula.'\n"
            "Task: Rewrite this draft as one 1-sentence learning objective aligned to the brief's KLI Principle and task condition."
        ),
        "inputPlaceholder": "Given ..., students will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given a series-circuit schematic with fixed voltage without formula notes, students will explain how doubling total resistance affects circuit current.",
        "rubricCriteria": [
            {
                "criterionId": "C1_PRINCIPLE_OHM_VERB",
                "label": "Observable KLI Principle verb (explain/predict current change) (0.5 pt)",
                "requiredConcept": "Uses a causal Principle verb ('explain' or 'predict' how changing/doubling resistance affects current) instead of rote 'state Ohm's law formula' or covert 'understand'.",
                "points": 0.5,
                "detectionKeywords": ["explain", "predict", "describe how", "resistance", "current"],
                "requiredConceptGroups": [
                    r"\b(?:explain\w*|predict\w*|analyz\w*|describ\w*\s+how)\b",
                    r"\b(?:resistance|current)\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS + BANNED_INSTRUCTOR_PATTERNS + BANNED_ROTE_DOWNGRADE_PATTERNS,
                "feedbackIfMissing": "Use a causal KLI Principle verb ('explain' or 'predict' how doubling resistance changes current) rather than stating the formula.",
            },
            {
                "criterionId": "C2_CIRCUIT_CONDITION",
                "label": "Series-circuit schematic condition replacing Lab 1 (0.5 pt)",
                "requiredConcept": "Specifies the assessment condition ('Given a series-circuit schematic with fixed voltage [without formula notes]') and drops 'After completing Circuit Lab 1'.",
                "points": 0.5,
                "detectionKeywords": ["given", "provided", "series", "circuit", "schematic", "voltage", "without"],
                "requiredConceptGroups": [
                    r"\b(?:given|provided|for\s+a)\b",
                    r"\b(?:circuit|schematic|voltage)\b",
                ],
                "disallowedPatterns": BANNED_PRIOR_INSTRUCTION_CONDITION_PATTERNS,
                "feedbackIfMissing": "Replace 'After completing Circuit Lab 1' with 'Given a series-circuit schematic with fixed voltage without formula notes'.",
            },
        ],
        "validationSamples": {
            "full": "Given a series-circuit schematic with fixed voltage without formula notes, students will explain how doubling resistance changes circuit current.",
            "partial": "Students will explain how doubling total resistance changes current at fixed voltage.",
            "zero": "After completing Circuit Lab 1, students will state Ohm's law formula.",
        },
        "explanation": "Full credit (1.0) combines causal KLI Principle reasoning ('explain how doubling resistance affects current', 0.5) with the circuit-schematic Condition (0.5).",
    },
    {
        "activityId": "LO-Q09D",
        "formId": "Form_D",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Narrowing Sprawl to One Observable Skill (Scientific Writing)",
        "stem": (
            "Context: Undergraduate biology writing seminar (single target skill for this exercise: writing a one-sentence falsifiable hypothesis specifying independent and dependent variables).\n"
            "Flawed Draft: 'Students will learn literature searching, falsifiable hypothesis writing, ANOVA computation, poster graphic design, and grant budgeting.'\n"
            "Task: Rewrite this draft as one concise, learner-centered, observable 1-sentence learning objective focused strictly on the target skill."
        ),
        "inputPlaceholder": "Given ..., students will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given a biological research question, students will write a one-sentence falsifiable hypothesis specifying the independent and dependent variables.",
        "rubricCriteria": [
            {
                "criterionId": "C1_SINGLE_HYPOTHESIS_FOCUS",
                "label": "Learner-centered focus narrowed to falsifiable hypothesis writing (0.5 pt)",
                "requiredConcept": "Focuses learners strictly on falsifiable hypothesis formulation (with independent/dependent variables) and drops literature searching, ANOVA, posters, and grant budgeting.",
                "points": 0.5,
                "detectionKeywords": ["students", "learners", "falsifiable", "hypothesis", "independent", "dependent", "variable"],
                "requiredConceptGroups": [
                    r"\b(?:students?|learners?)\b",
                    r"\b(?:hypothes[ie]s|falsifiable)\b",
                ],
                "disallowedPatterns": BANNED_INSTRUCTOR_PATTERNS + [r"\bgrant\s+budget\w*\b", r"\bposter\s+graphic\b"],
                "feedbackIfMissing": "Drop unrelated seminar sprawl (ANOVA, poster design, grant budgeting) and focus strictly on hypothesis formulation.",
            },
            {
                "criterionId": "C2_OVERT_FORMULATE_VERB",
                "label": "Overt verb ('write/formulate/construct') replacing covert 'learn' (0.5 pt)",
                "requiredConcept": "Replaces covert 'learn' with an observable action verb such as 'write', 'formulate', or 'construct' a falsifiable hypothesis.",
                "points": 0.5,
                "detectionKeywords": ["write", "formulate", "construct", "draft", "state", "generate"],
                "requiredConceptGroups": [
                    r"\b(?:writ\w*|formulat\w*|construct\w*|draft\w*|generat\w*)\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS,
                "feedbackIfMissing": "Replace covert 'learn' with an observable verb like 'write' or 'formulate' a falsifiable hypothesis.",
            },
        ],
        "validationSamples": {
            "full": "Given a biological research question, students will write a falsifiable hypothesis naming the independent and dependent variables.",
            "partial": "Students will learn about falsifiable hypotheses with independent and dependent variables.",
            "zero": "Teach students literature searching, ANOVA computation, poster design, and grant budgeting.",
        },
        "explanation": "Full credit (1.0) narrows the five-topic list to falsifiable hypothesis formulation (0.5) and replaces covert 'learn' with overt 'write/formulate' (0.5).",
    },
    {
        "activityId": "LO-Q10D",
        "formId": "Form_D",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Full ABCD Synthesis (Blood-Pressure Classification)",
        "stem": (
            "Brief: In an allied-health vitals lab, given three seated blood-pressure readings and the AHA staging table, medical-assistant trainees must apply staging rules (KLI Skill / Bloom Apply) to classify the patient's blood-pressure stage with zero staging misclassifications.\n"
            "Flawed Draft: 'After Vitals Lecture 1, trainees will recall normal blood pressure and score 80% on the skills quiz.'\n"
            "Task: Rewrite this draft as one complete 1-sentence ABCD learning objective aligned to the brief."
        ),
        "inputPlaceholder": "Given ..., medical-assistant trainees will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given three seated blood-pressure readings and the AHA staging table, medical-assistant trainees will classify the patient's blood-pressure stage with zero staging misclassifications.",
        "rubricCriteria": [
            {
                "criterionId": "C1_APPLY_CLASSIFY_BP_VERB",
                "label": "Observable Bloom Apply staging/classification verb (0.5 pt)",
                "requiredConcept": "Uses a trainee-centered Apply/Classify verb ('classify', 'categorize', or 'determine' the blood-pressure stage) rather than 'recall normal blood pressure' or 'understand'.",
                "points": 0.5,
                "detectionKeywords": ["classify", "categorize", "determine", "identify", "stage", "blood-pressure", "blood pressure"],
                "requiredConceptGroups": [
                    r"\b(?:classif\w*|categoriz\w*|determin\w*|identif\w*)\b",
                    r"\b(?:stage|staging|blood[- ]pressure)\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS + BANNED_INSTRUCTOR_PATTERNS + BANNED_ROTE_DOWNGRADE_PATTERNS,
                "feedbackIfMissing": "Replace 'recall normal blood pressure' with an Apply-aligned verb ('classify the patient's blood-pressure stage').",
            },
            {
                "criterionId": "C2_BP_CONDITION_AND_ZERO_ERROR_DEGREE",
                "label": "Readings/AHA-table condition + zero-misclassification degree (0.5 pt)",
                "requiredConcept": "Includes both the Condition ('Given three seated blood-pressure readings and the AHA staging table') and the Criterion ('zero/no staging misclassifications' or 'without error'), dropping 'After Vitals Lecture 1' and '80% on the skills quiz'.",
                "points": 0.5,
                "detectionKeywords": ["given", "three", "readings", "aha", "table", "zero", "no staging", "without error", "misclassification"],
                "requiredConceptGroups": [
                    r"\b(?:given|provided|using)\b.*\b(?:readings?|aha|table)\b",
                    r"\b(?:zero|no|without(?:\s+any)?)\s+(?:staging\s+)?(?:misclassificat\w*|errors?)\b",
                ],
                "disallowedPatterns": BANNED_PRIOR_INSTRUCTION_CONDITION_PATTERNS,
                "feedbackIfMissing": "Include both 'Given three seated blood-pressure readings and the AHA staging table' and 'with zero staging misclassifications'.",
            },
        ],
        "validationSamples": {
            "full": "Given three seated blood-pressure readings and the AHA staging table, trainees will classify the blood-pressure stage with zero staging misclassifications.",
            "partial": "Medical-assistant trainees will classify a patient's blood-pressure stage.",
            "zero": "After Vitals Lecture 1, trainees will recall normal blood pressure and score 80% on the quiz.",
        },
        "explanation": "Full credit (1.0) combines an Apply-level staging verb (0.5) with the readings/AHA-table Condition and 'zero staging misclassifications' Degree (0.5).",
    },
]
