"""
Forms E and F (20 disjoint assessment items: LO-Q01E..LO-Q10E and LO-Q01F..LO-Q10F)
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

QUIZ_ITEMS_EF = [
    # ==================== FORM E (Post-Quiz Attempt 4: 6 MCQ + 4 Open-Ended) ====================
    {
        "activityId": "LO-Q01E",
        "formId": "Form_E",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_multiple_choice",
        "title": "Separating Student Learning Outcomes from Course Activities",
        "stem": (
            "A chemistry instructor is designing a lab module on acid-base titration curves. "
            "Which statement is a learner-centered, observable learning objective?"
        ),
        "choices": [
            (
                "a",
                "Given an unlabeled monoprotic titration curve, students will determine the analyte's equivalence-point pH.",
                True,
                "Correct. Requiring students to determine equivalence-point pH from an unlabeled titration curve specifies an overt, measurable student capability.",
            ),
            (
                "b",
                "Show chemistry students how phenolphthalein changes color near the equivalence point of strong-acid titrations.",
                False,
                "Not quite. Showing students an indicator color change describes an instructor demonstration rather than a student outcome.",
            ),
            (
                "c",
                "Students will partner at Lab Bench 3 to record burette volume readings on Worksheet B.",
                False,
                "Not quite. Recording bench worksheet entries with a partner describes an in-lab activity rather than an independent post-lab capability.",
            ),
            (
                "d",
                "Students will gain a solid grasp of buffer regions and equivalence points along titration curves.",
                False,
                "Not quite. Gaining a 'solid grasp' names a covert mental state rather than an observable action verb.",
            ),
        ],
        "explanation": "Learner-centered objectives (LO 4.1a) state the observable skill demonstrated afterward ('determine equivalence-point pH'), not instructor demos, bench worksheets, or 'a solid grasp'.",
    },
    {
        "activityId": "LO-Q02E",
        "formId": "Form_E",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_multiple_choice",
        "title": "Aligning Objectives with KLI Skills vs. Rote Facts",
        "stem": (
            "In a computer-networking unit, the goal is for learners to acquire the generalizable KLI skill "
            "of subnetting IPv4 address blocks for varying department sizes. Which objective best matches that KLI category?"
        ),
        "choices": [
            (
                "a",
                "Given an IPv4 block and department host counts, students will allocate non-overlapping subnets.",
                True,
                "Correct. Allocating non-overlapping subnets across novel CIDR blocks and host counts directly measures generalizable KLI procedural skill.",
            ),
            (
                "b",
                "Given a department networking glossary, students will recall how many bits form an IPv4 address.",
                False,
                "Not quite. Recalling that IPv4 uses 32 bits tests a single constant KLI fact rather than variable subnet allocation skill.",
            ),
            (
                "c",
                "Given historical RFC excerpts, students will explain why IPv6 expanded address space beyond IPv4 limits.",
                False,
                "Not quite. Explaining historical protocol design rationale targets KLI principle understanding rather than procedural IPv4 subnetting skill.",
            ),
            (
                "d",
                "After completing Lab 4, students will know how subnet masks partition host and network bits.",
                False,
                "Not quite. 'Know how' is covert and unobservable, and 'After completing Lab 4' cites prior coursework rather than a task input.",
            ),
        ],
        "explanation": "Under KLI (LO 4.1b), generalizable skills require overt application verbs ('allocate', 'calculate', 'solve') across variable inputs rather than constant fact recall.",
    },
    {
        "activityId": "LO-Q03E",
        "formId": "Form_E",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_multiple_choice",
        "title": "Diagnosing Unobservable Verbs in Humanities Objectives",
        "stem": (
            "An art-history instructor drafts: 'Students will understand how Renaissance linear perspective creates spatial depth.' "
            "Which revision replaces the covert verb with an observable student behavior?"
        ),
        "choices": [
            (
                "a",
                "Given a new Renaissance painting, students will trace orthogonals to locate its vanishing point.",
                True,
                "Correct. Tracing orthogonals to locate the vanishing point on an unfamiliar painting provides a directly inspectable student behavior.",
            ),
            (
                "b",
                "Students will appreciate how fifteenth-century Florentine painters mastered geometric spatial illusion.",
                False,
                "Not quite. Swapping 'understand' for 'appreciate' replaces one covert internal state with another unobservable attitude.",
            ),
            (
                "c",
                "Project side-by-side slides comparing medieval flat icons with Florentine linear-perspective frescoes.",
                False,
                "Not quite. Projecting comparison slides describes what the instructor does during lecture rather than what students perform.",
            ),
            (
                "d",
                "Students will become acquainted with vanishing points and horizon lines in Italian Renaissance art.",
                False,
                "Not quite. 'Become acquainted with' remains a vague, unobservable familiarity phrase rather than an overt action.",
            ),
        ],
        "explanation": "Replacing 'understand' requires an overt observable verb ('trace orthogonals to locate the vanishing point'), not another covert phrase ('appreciate', 'become acquainted with') (LO 4.1a).",
    },
    {
        "activityId": "LO-Q04E",
        "formId": "Form_E",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_multiple_choice",
        "title": "Targeting Revised Bloom's Apply (Implementing) on Unfamiliar Tasks",
        "stem": (
            "In Revised Bloom's Taxonomy, Apply includes Executing (familiar routine) and Implementing (selecting and using "
            "a procedure on an unfamiliar task). Which physics objective targets Implementing?"
        ),
        "choices": [
            (
                "a",
                "Given a novel pulley setup, students will select and apply Newton's second law to find acceleration.",
                True,
                "Correct. Selecting and using Newton's second law in an unfamiliar multi-body setup directly instantiates Bloom's Apply (Implementing) process.",
            ),
            (
                "b",
                "Given a physics formula quiz, students will recall Newton's second law before trying to apply unit conversions.",
                False,
                "Not quite. Retrieving an equation from memory operates at Revised Bloom's Remember (Recalling) level rather than Apply.",
            ),
            (
                "c",
                "Given three solved textbook examples, students will paraphrase each force-diagram caption in plain English.",
                False,
                "Not quite. Paraphrasing captions operates at Revised Bloom's Understand (Interpreting) level rather than implementing a procedure.",
            ),
            (
                "d",
                "Given two competing lab designs, students will judge which setup reduces friction measurement bias.",
                False,
                "Not quite. Judging which of two designs better meets external validity standards operates at Bloom's Evaluate (Critiquing) level.",
            ),
        ],
        "explanation": "Revised Bloom's Apply -> Implementing (LO 4.1b, M04.1b Slide 5: 'Use Newton's Second Law in situations in which it is appropriate') requires applying a procedure to an unfamiliar situation.",
    },
    {
        "activityId": "LO-Q05E",
        "formId": "Form_E",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_multiple_choice",
        "title": "Scoping Broad Goals to Trackable Knowledge Components",
        "stem": (
            "A journalism syllabus includes one bullet: 'Effective investigative reporting.' "
            "Which revision turns this broad phrase into a single-KC, learner-centered objective?"
        ),
        "choices": [
            (
                "a",
                "Given a municipal budget spreadsheet, students will verify whether agency spending matches public press releases.",
                True,
                "Correct. Verifying agency budget figures against press releases isolates one concrete, learner-centered verification skill.",
            ),
            (
                "b",
                "Students will file public-records requests, interview whistleblowers, edit video packages, and defend libel suits.",
                False,
                "Not quite. Bundling records law, interviewing, video editing, and defamation defense packs four separate courses of KCs together.",
            ),
            (
                "c",
                "Students will develop strong investigative journalism instincts across local civic beats.",
                False,
                "Not quite. 'Develop strong instincts' remains unobservable and too broad to map onto a coherent knowledge component.",
            ),
            (
                "d",
                "Invite an investigative editor to share municipal public-records stories with journalism majors.",
                False,
                "Not quite. Inviting a guest speaker describes an instructional event rather than an observable student capability.",
            ),
        ],
        "explanation": "Like 'Better self-regulated learning' in M04.1a Slides 14-15 (LO 4.1a), 'Effective investigative reporting' must be narrowed to one observable skill.",
    },
    {
        "activityId": "LO-Q06E",
        "formId": "Form_E",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_multiple_choice",
        "title": "Diagnosing Exam-Score Proxies Masquerading as ABCD Degrees",
        "stem": (
            "A teacher writes: 'Given ten two-digit multiplication problems without a calculator, fourth-grade students will "
            "compute products and earn at least 85% on the state math exam.' What is flawed about the Degree clause?"
        ),
        "choices": [
            (
                "a",
                "It cites an external standardized-exam grade proxy instead of specifying accuracy on the assigned problems.",
                True,
                "Correct. A valid Degree (D) defines acceptable performance on the stated ten-problem multiplication behavior itself (such as 'getting at least 9 of 10 products right').",
            ),
            (
                "b",
                "It withholds calculators on the assigned problems before the state exam, blocking written work.",
                False,
                "Not quite. 'Without a calculator' is a clear, valid resource Condition; the flaw lies in using an external state exam as the Degree.",
            ),
            (
                "c",
                "It names 'fourth-grade students' as the Audience rather than addressing classroom math teachers.",
                False,
                "Not quite. Naming 'fourth-grade students' fulfills Audience (A) properly because objectives should always center on learners.",
            ),
            (
                "d",
                "It uses the verb 'compute', which belongs to covert affective attitudes rather than overt math behavior.",
                False,
                "Not quite. 'Compute products' is an overt, observable procedural verb; only the external state-test score proxy is flawed.",
            ),
        ],
        "explanation": "In ABCD (LO 4.1b), Degree (D) governs mastery of the objective's own Behavior under its stated Condition, not performance on an external standardized test.",
    },
    {
        "activityId": "LO-Q07E",
        "formId": "Form_E",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Fixing Instructor Action & Covert Verb (Nutritional Labels)",
        "stem": (
            "Context: Community health workshop on packaged-food labels (target skill: comparing per-serving sodium content across competing food products).\n"
            "Flawed Draft: 'Hand out grocery nutrition labels and lead a discussion so participants learn about hidden sodium.'\n"
            "Task: Rewrite this draft as one concise, learner-centered, measurable 1-sentence learning objective."
        ),
        "inputPlaceholder": "Given ..., participants will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given nutrition labels from competing packaged foods, participants will compare per-serving sodium content to identify the lower-sodium option.",
        "rubricCriteria": [
            {
                "criterionId": "C1_PARTICIPANT_OUTCOME",
                "label": "Learner-centered outcome replacing 'Hand out' & 'lead a discussion' (0.5 pt)",
                "requiredConcept": "Frames participants/students/learners performing an assessable label task rather than instructor 'Hand out labels' or leading a group discussion.",
                "points": 0.5,
                "detectionKeywords": ["participants", "students", "learners", "compare", "identify", "select", "determine", "sodium", "label"],
                "requiredConceptGroups": [
                    r"\b(?:participants?|students?|learners?)\b",
                    r"\b(?:sodium|nutrition|label|serving|product|food)\w*\b",
                ],
                "disallowedPatterns": BANNED_INSTRUCTOR_PATTERNS + BANNED_ACTIVITY_PATTERNS + [r"^\s*hand\s+out\b", r"\blead\s+a\s+discussion\b"],
                "feedbackIfMissing": "Center the sentence on what participants will do afterward rather than handing out labels or leading a discussion.",
            },
            {
                "criterionId": "C2_OVERT_SODIUM_VERB",
                "label": "Observable verb replacing covert 'learn about' (0.5 pt)",
                "requiredConcept": "Replaces covert 'learn about' with an overt action verb (such as compare, identify, calculate, or select) targeting per-serving sodium.",
                "points": 0.5,
                "detectionKeywords": ["compare", "identify", "select", "calculate", "determine", "rank"],
                "requiredConceptGroups": [
                    OBSERVABLE_LO1_VERBS,
                    r"\b(?:sodium|serving|label)\w*\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS,
                "feedbackIfMissing": "Replace covert 'learn about' with an observable verb such as 'compare per-serving sodium content'.",
            },
        ],
        "validationSamples": {
            "full": "Given two packaged-food nutrition labels, participants will compare per-serving sodium amounts to select the lower-sodium product.",
            "partial": "Participants will learn about per-serving sodium amounts on packaged-food nutrition labels.",
            "zero": "Hand out grocery nutrition labels so participants learn about hidden sodium.",
        },
        "explanation": "Full credit (1.0) shifts from instructor handouts/discussion to a participant outcome (0.5) and replaces 'learn about' with overt 'compare/identify' (0.5).",
    },
    {
        "activityId": "LO-Q08E",
        "formId": "Form_E",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Aligning KLI Principle & Condition (Enzyme Activity)",
        "stem": (
            "Brief: In biochemistry, given a reaction-rate graph across temperatures from 10 C to 80 C without lecture notes, learners must demonstrate a KLI Principle by explaining why extreme heat causes enzyme reaction rates to drop sharply.\n"
            "Flawed Draft: 'After Lecture 8, students will list the optimal temperature of human salivary amylase.'\n"
            "Task: Rewrite this draft as one 1-sentence learning objective aligned to the brief's KLI Principle and task condition."
        ),
        "inputPlaceholder": "Given ..., students will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given an enzyme reaction-rate graph from 10 C to 80 C without lecture notes, students will explain why extreme heat causes reaction rates to drop sharply.",
        "rubricCriteria": [
            {
                "criterionId": "C1_PRINCIPLE_ENZYME_VERB",
                "label": "Observable KLI Principle verb (explain why heat drops enzyme rate) (0.5 pt)",
                "requiredConcept": "Uses a causal Principle verb ('explain' why high temperature/denaturation reduces reaction rate) rather than Fact recall ('list optimal temperature') or covert 'understand'.",
                "points": 0.5,
                "detectionKeywords": ["explain", "analyze", "describe why", "heat", "temperature", "denatur", "rate", "drop"],
                "requiredConceptGroups": [
                    r"\b(?:explain\w*|analyz\w*|justify\w*|describ\w*\s+why)\b",
                    r"\b(?:heat|temperature|denatur\w*|rate|drop|decreas\w*)\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS + BANNED_INSTRUCTOR_PATTERNS + BANNED_ROTE_DOWNGRADE_PATTERNS,
                "feedbackIfMissing": "Replace 'list the optimal temperature' with a causal KLI Principle verb ('explain why extreme heat causes enzyme reaction rates to drop').",
            },
            {
                "criterionId": "C2_ENZYME_GRAPH_CONDITION",
                "label": "Reaction-rate temperature graph condition replacing Lecture 8 (0.5 pt)",
                "requiredConcept": "Specifies the assessment condition ('Given an enzyme reaction-rate graph across temperatures [without notes]') and removes 'After Lecture 8'.",
                "points": 0.5,
                "detectionKeywords": ["given", "provided", "graph", "curve", "10", "80", "temperature", "without"],
                "requiredConceptGroups": [
                    r"\b(?:given|provided|from\s+a)\b",
                    r"\b(?:graph|curve|plot|temperature)\b",
                ],
                "disallowedPatterns": BANNED_PRIOR_INSTRUCTION_CONDITION_PATTERNS,
                "feedbackIfMissing": "Replace 'After Lecture 8' with 'Given an enzyme reaction-rate graph across temperatures without lecture notes'.",
            },
        ],
        "validationSamples": {
            "full": "Given a reaction-rate graph from 10 C to 80 C without lecture notes, students will explain why extreme heat causes enzyme rates to drop sharply.",
            "partial": "Students will explain why extreme heat denatures active sites and drops enzyme reaction rates.",
            "zero": "After Lecture 8, students will list the optimal temperature of salivary amylase.",
        },
        "explanation": "Full credit (1.0) pairs causal KLI Principle explanation (0.5) with the reaction-rate graph Condition replacing 'After Lecture 8' (0.5).",
    },
    {
        "activityId": "LO-Q09E",
        "formId": "Form_E",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Narrowing Sprawl to One Observable Skill (Public Speaking)",
        "stem": (
            "Context: Technical presentation seminar (single target skill for this exercise: revising dense bullet-heavy slides so each slide conveys one visual takeaway).\n"
            "Flawed Draft: 'Students will master stage presence, vocal projection, slide visual revision, Q&A improvisation, and podcast editing.'\n"
            "Task: Rewrite this draft as one concise, learner-centered, observable 1-sentence learning objective focused strictly on the target skill."
        ),
        "inputPlaceholder": "Given ..., students will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given a text-heavy presentation deck, students will revise each dense slide so it communicates one clear visual takeaway.",
        "rubricCriteria": [
            {
                "criterionId": "C1_SINGLE_SLIDE_FOCUS",
                "label": "Learner-centered focus narrowed to revising dense slides (0.5 pt)",
                "requiredConcept": "Centers on students revising text-heavy/dense slides for a single visual takeaway and drops vocal projection, Q&A, and podcast editing sprawl.",
                "points": 0.5,
                "detectionKeywords": ["students", "learners", "slide", "deck", "bullet", "dense", "visual", "takeaway"],
                "requiredConceptGroups": [
                    r"\b(?:students?|learners?|presenters?)\b",
                    r"\b(?:slides?|deck|bullet\w*|visual)\b",
                ],
                "disallowedPatterns": BANNED_INSTRUCTOR_PATTERNS + [r"\bpodcast\s+edit\w*\b", r"\bvocal\s+projection\b"],
                "feedbackIfMissing": "Drop unrelated speaking/podcast sprawl and focus strictly on revising dense presentation slides.",
            },
            {
                "criterionId": "C2_OVERT_SLIDE_REVISE_VERB",
                "label": "Overt verb ('revise/redesign/rewrite') replacing covert 'master' (0.5 pt)",
                "requiredConcept": "Replaces covert 'master' with an observable action verb such as 'revise', 'redesign', or 'restructure' dense slides.",
                "points": 0.5,
                "detectionKeywords": ["revise", "redesign", "rewrite", "restructure", "convert", "simplify"],
                "requiredConceptGroups": [
                    r"\b(?:revis\w*|redesign\w*|rewrit\w*|restructur\w*|simplif\w*|convert\w*)\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS + [r"\bwill\s+master\b"],
                "feedbackIfMissing": "Replace covert 'master' with an observable verb like 'revise' or 'redesign' dense slides.",
            },
        ],
        "validationSamples": {
            "full": "Given a bullet-heavy slide deck, students will redesign each slide so it conveys a single visual takeaway.",
            "partial": "Students will understand how dense bullet-heavy slides obscure a presentation's visual takeaway.",
            "zero": "Coach students on stage presence, vocal projection, Q&A improvisation, and podcast editing.",
        },
        "explanation": "Full credit (1.0) isolates slide revision from the 5-topic list (0.5) and replaces covert 'master' with overt 'revise/redesign' (0.5).",
    },
    {
        "activityId": "LO-Q10E",
        "formId": "Form_E",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Full ABCD Synthesis (Metric Unit Conversion)",
        "stem": (
            "Brief: In an introductory pharmacology math module, given five medication orders written in milligrams and household-to-metric conversion factors without a calculator, pharmacy-tech students must apply dimensional analysis (KLI Skill / Bloom Apply) to convert doses to micrograms with zero decimal-place errors.\n"
            "Flawed Draft: 'After Pharmacology Module 1, students will list metric prefixes and score 90% on the module test.'\n"
            "Task: Rewrite this draft as one complete 1-sentence ABCD learning objective aligned to the brief."
        ),
        "inputPlaceholder": "Given ..., pharmacy-tech students will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given five milligram medication orders and conversion factors without a calculator, pharmacy-tech students will convert each dose to micrograms with zero decimal-place errors.",
        "rubricCriteria": [
            {
                "criterionId": "C1_APPLY_CONVERT_DOSE_VERB",
                "label": "Observable Bloom Apply dose-conversion verb (0.5 pt)",
                "requiredConcept": "Uses an observable Apply verb ('convert' or 'calculate' milligram doses in micrograms) rather than Fact recall ('list metric prefixes') or 'understand'.",
                "points": 0.5,
                "detectionKeywords": ["convert", "calculate", "compute", "microgram", "milligram", "dose"],
                "requiredConceptGroups": [
                    r"\b(?:convert\w*|calculat\w*|comput\w*)\b",
                    r"\b(?:microgram\w*|mcg|dose\w*)\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS + BANNED_INSTRUCTOR_PATTERNS + BANNED_ROTE_DOWNGRADE_PATTERNS,
                "feedbackIfMissing": "Replace 'list metric prefixes' with an Apply-level verb ('convert milligram doses to micrograms').",
            },
            {
                "criterionId": "C2_ORDER_CONDITION_AND_ZERO_DECIMAL_DEGREE",
                "label": "Orders/no-calculator condition + zero decimal-place error degree (0.5 pt)",
                "requiredConcept": "Includes both the task Condition ('Given five milligram orders [and conversion factors] without a calculator') and the Criterion ('zero/no decimal-place errors'), dropping 'After Module 1' and '90% on the module test'.",
                "points": 0.5,
                "detectionKeywords": ["given", "milligram", "orders", "without a calculator", "zero", "no decimal", "decimal-place"],
                "requiredConceptGroups": [
                    r"\b(?:given|provided)\b.*\b(?:orders?|milligram\w*|without\s+a?\s*calculator)\b",
                    r"\b(?:zero|no|without(?:\s+any)?)\s+decimal[- ]?place\s+errors?\b",
                ],
                "disallowedPatterns": BANNED_PRIOR_INSTRUCTION_CONDITION_PATTERNS,
                "feedbackIfMissing": "Include both 'Given five milligram medication orders without a calculator' and 'with zero decimal-place errors'.",
            },
        ],
        "validationSamples": {
            "full": "Given five milligram medication orders and conversion factors without a calculator, pharmacy-tech students will convert doses to micrograms with zero decimal-place errors.",
            "partial": "Pharmacy-tech students will convert milligram medication doses into micrograms.",
            "zero": "After Pharmacology Module 1, students will list metric prefixes and score 90% on the test.",
        },
        "explanation": "Full credit (1.0) pairs an Apply-level dose-conversion verb (0.5) with the given-orders/no-calculator Condition and 'zero decimal-place errors' Degree (0.5).",
    },

    # ==================== FORM F (Post-Quiz Attempt 5: 6 MCQ + 4 Open-Ended) ====================
    {
        "activityId": "LO-Q01F",
        "formId": "Form_F",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_multiple_choice",
        "title": "Distinguishing Measurable Learner Capabilities from Teaching Plans",
        "stem": (
            "An environmental-geology instructor is planning a unit on topographic flood-zone maps. "
            "Which candidate statement is a learner-centered, observable learning objective?"
        ),
        "choices": [
            (
                "a",
                "Given a contour topographic map and river gauge height, students will delineate the 100-year flood boundary.",
                True,
                "Correct. Having students delineate the flood boundary on a contour map specifies a learner-centered, directly evaluable spatial skill.",
            ),
            (
                "b",
                "Overlay historical flood-extent transparencies onto topographic maps for students during Thursday's lecture.",
                False,
                "Not quite. Overlaying transparencies for students describes an instructor visual aid during lecture rather than student mastery.",
            ),
            (
                "c",
                "Students will join a field-trip bus tour visiting three municipal flood-control spillways.",
                False,
                "Not quite. Riding a field-trip bus describes an instructional excursion rather than an observable capability assessed afterward.",
            ),
            (
                "d",
                "Students will appreciate how steep contour intervals accelerate flash-flood hazards in narrow canyons.",
                False,
                "Not quite. 'Appreciate' refers to an unobservable attitude rather than an overt action that an assessment can measure.",
            ),
        ],
        "explanation": "Measurable objectives (LO 4.1a) state what learners do afterward ('delineate the flood boundary'), avoiding instructor visual demos, field-trip attendance, and covert 'appreciate'.",
    },
    {
        "activityId": "LO-Q02F",
        "formId": "Form_F",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_multiple_choice",
        "title": "Aligning Objectives with KLI Principles vs. Fact Recall",
        "stem": (
            "In a finance module, the instructor wants students to master a KLI principle explaining why longer-maturity "
            "fixed-rate bonds drop further in market price than short-term bonds when interest rates rise. Which objective aligns?"
        ),
        "choices": [
            (
                "a",
                "Given a central-bank rate hike, students will explain why discounting distant cash flows magnifies long-bond price drops.",
                True,
                "Correct. Explaining the causal discounting mechanism linking maturity length to price sensitivity directly assesses a KLI principle.",
            ),
            (
                "b",
                "Given a finance vocabulary sheet, students will define coupon rate, par value, and maturity date.",
                False,
                "Not quite. Defining three bond terms assesses KLI fact terminology rather than causal explanation of interest-rate sensitivity.",
            ),
            (
                "c",
                "Given coupon, yield, and maturity inputs, students will compute a bond's price using a financial calculator.",
                False,
                "Not quite. Pressing calculator keys to compute one price measures procedural KLI skill rather than verbal causal principle explanation.",
            ),
            (
                "d",
                "After reading Chapter 8, students will understand how rising interest rates affect long-maturity bond prices.",
                False,
                "Not quite. 'Understand' is covert and unobservable, and 'After reading Chapter 8' states prior study rather than a task condition.",
            ),
        ],
        "explanation": "Under KLI (LO 4.1b), causal sense-making about how variables interact is a Principle requiring verbs like 'explain why' or 'compare' rather than fact definitions or plug-in computation.",
    },
    {
        "activityId": "LO-Q03F",
        "formId": "Form_F",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_multiple_choice",
        "title": "Auditing Observability in Language-Arts Objectives",
        "stem": (
            "A rhetoric instructor writes: 'Students will know how ethos, pathos, and logos function in civic speeches.' "
            "Why does this objective need revision?"
        ),
        "choices": [
            (
                "a",
                "The verb 'know' refers to covert internal knowledge without specifying what overt action demonstrates it.",
                True,
                "Correct. Because 'know' is unobservable, it leaves unclear whether students should define terms, classify speech excerpts, or write appeals.",
            ),
            (
                "b",
                "The verb 'know' is instructor-centered because rhetoric concepts are introduced by the classroom teacher.",
                False,
                "Not quite. 'Students' is already the grammatical actor; the problem is that 'know' names covert knowledge rather than overt behavior.",
            ),
            (
                "c",
                "Mentioning ethos, pathos, and logos violates ABCD by placing Condition after Audience in the sentence.",
                False,
                "Not quite. ABCD elements can appear in flexible grammatical order; the real defect is using the unobservable verb 'know'.",
            ),
            (
                "d",
                "Rhetorical analysis belongs to humanities, where learning objectives cannot use observable action verbs.",
                False,
                "Not quite. Humanities skills use crisp observable verbs such as 'classify excerpts', 'analyze appeals', or 'construct counterarguments'.",
            ),
        ],
        "explanation": "In KLI (LO 4.1a, M04.1a Slide 16), knowledge components are inferred from observable assessment events, so covert 'know' must be replaced by an overt verb like 'classify' or 'analyze'.",
    },
    {
        "activityId": "LO-Q04F",
        "formId": "Form_F",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_multiple_choice",
        "title": "Targeting Revised Bloom's Analyze (Attributing) Process",
        "stem": (
            "In a media-literacy seminar, the instructor targets Revised Bloom's Analyze (Attributing) cognitive process "
            "when learners examine op-ed columns on urban zoning. Which objective matches that process?"
        ),
        "choices": [
            (
                "a",
                "Given an unsigned zoning op-ed, students will infer the author's stakeholder perspective from word choice.",
                True,
                "Correct. Determining an author's underlying point of view, values, or intent from textual cues exemplifies Bloom's Analyze (Attributing) process.",
            ),
            (
                "b",
                "Given a municipal civics handout, students will list three residential zoning code abbreviations accurately.",
                False,
                "Not quite. Listing code abbreviations from a handout operates at Bloom's Remember level rather than attributing author perspective.",
            ),
            (
                "c",
                "Given parcel lot width and setback rules, students will calculate buildable floor-area square footage.",
                False,
                "Not quite. Calculating buildable floor area from zoning rules operates at Bloom's Apply level rather than textual attribution.",
            ),
            (
                "d",
                "Given neighborhood survey wishes, students will draft an original mixed-use zoning ordinance proposal.",
                False,
                "Not quite. Drafting an original ordinance operates at Bloom's Create level rather than deconstructing an op-ed author's viewpoint.",
            ),
        ],
        "explanation": "Revised Bloom's Analyze -> Attributing (LO 4.1b, M04.1b Slide 6) specifically involves determining the underlying point of view, bias, or intent in presented material.",
    },
    {
        "activityId": "LO-Q05F",
        "formId": "Form_F",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_multiple_choice",
        "title": "Breaking Apart Compound Multi-Skill Objectives",
        "stem": (
            "A statistics syllabus contains the statement: 'Generate and interpret histograms, stemplots, and boxplots, "
            "and write formal APA methods sections.' Why does OLI's objective rubric flag this statement?"
        ),
        "choices": [
            (
                "a",
                "It merges plot construction, distribution reading, and research prose into a compound multi-skill bundle.",
                True,
                "Correct. Splitting plot construction, visual interpretation, and APA writing lets assessments diagnose which specific component skill needs practice.",
            ),
            (
                "b",
                "Verbs like 'generate', 'interpret', and 'write' are covert mental states impossible to score on assignments.",
                False,
                "Not quite. Each verb can be observed; the problem is combining multiple distinct graph types and skills into one compound statement.",
            ),
            (
                "c",
                "Naming quantitative displays like histograms and boxplots makes the statement instructor-centered.",
                False,
                "Not quite. Naming statistical displays is student-centered content context; the flaw is excessive multi-skill granularity.",
            ),
            (
                "d",
                "Objectives in introductory statistics must test vocabulary definitions before allowing graphical interpretation.",
                False,
                "Not quite. Courses legitimately target graphical skills; each distinct skill simply needs its own focused learning objective.",
            ),
        ],
        "explanation": "Adapted directly from OLI LLSS Slide 44 (LO 4.1a): combining 'generate', 'interpret', multiple plot types, and APA writing obscures single-KC measurement.",
    },
    {
        "activityId": "LO-Q06F",
        "formId": "Form_F",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_multiple_choice",
        "title": "Constructing Complete ABCD Objectives Without Boilerplate Proxies",
        "stem": (
            "An instructor wants a complete ABCD objective for debugging broken spreadsheet `VLOOKUP` formulas "
            "without online search access. Which candidate includes valid Audience, Behavior, Condition, and Degree elements?"
        ),
        "choices": [
            (
                "a",
                "Given four broken VLOOKUP cells without internet access, business students will repair them to return exact matches.",
                True,
                "Correct. This specifies Condition (four broken cells + no internet), Audience (business students), Behavior (repair them), and Degree (exact matches).",
            ),
            (
                "b",
                "After watching Tutorial 3 on spreadsheet lookups, business students will understand VLOOKUP syntax and pass Quiz 3 with 80%.",
                False,
                "Not quite. 'After watching Tutorial 3' is prior instruction, 'understand' is unobservable, and 'pass Quiz 3 with 80%' is a grade proxy.",
            ),
            (
                "c",
                "Provide business students with four broken VLOOKUP spreadsheets so they practice fixing lookup reference errors.",
                False,
                "Not quite. 'Provide business students...' frames an instructor classroom activity rather than a measurable post-instruction outcome.",
            ),
            (
                "d",
                "Given a glossary sheet without internet access, business students will recall the fourth VLOOKUP argument.",
                False,
                "Not quite. Recalling what one argument represents downgrades the debugging skill into KLI fact retrieval and omits any mastery Degree.",
            ),
        ],
        "explanation": "A strong ABCD objective (LO 4.1b) pairs task-authentic inputs/constraints (C), learner Audience (A), aligned observable skill Behavior (B), and a direct task-quality Criterion (D).",
    },
    {
        "activityId": "LO-Q07F",
        "formId": "Form_F",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Fixing Instructor Action & Covert Verb ( Cybersecurity Passwords )",
        "stem": (
            "Context: Employee security orientation (target skill: distinguishing strong passphrases from brute-force-vulnerable passwords).\n"
            "Flawed Draft: 'Present password-cracking slides to employees and hold a Q&A so they become aware of weak passwords.'\n"
            "Task: Rewrite this draft as one concise, learner-centered, measurable 1-sentence learning objective."
        ),
        "inputPlaceholder": "Given ..., employees will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given a list of candidate account credentials, employees will distinguish strong passphrases from brute-force-vulnerable passwords.",
        "rubricCriteria": [
            {
                "criterionId": "C1_EMPLOYEE_OUTCOME",
                "label": "Learner-centered outcome replacing slide presentation & Q&A (0.5 pt)",
                "requiredConcept": "Frames employees/learners/students performing an assessable classification skill rather than instructor 'Present slides' or holding a Q&A.",
                "points": 0.5,
                "detectionKeywords": ["employees", "staff", "learners", "students", "distinguish", "classify", "identify", "password", "passphrase"],
                "requiredConceptGroups": [
                    r"\b(?:employees?|staff|learners?|students?|trainees?)\b",
                    r"\b(?:password\w*|passphrase\w*|credential\w*)\b",
                ],
                "disallowedPatterns": BANNED_INSTRUCTOR_PATTERNS + BANNED_ACTIVITY_PATTERNS,
                "feedbackIfMissing": "Make employees the actor performing an assessable outcome rather than 'Present slides' or holding a Q&A.",
            },
            {
                "criterionId": "C2_OVERT_PASSWORD_VERB",
                "label": "Observable verb replacing covert 'become aware of' (0.5 pt)",
                "requiredConcept": "Replaces covert 'become aware of' with an overt verb (such as distinguish, classify, identify, or select) separating strong passphrases from weak/vulnerable passwords.",
                "points": 0.5,
                "detectionKeywords": ["distinguish", "classify", "identify", "select", "differentiate", "categorize"],
                "requiredConceptGroups": [
                    OBSERVABLE_LO1_VERBS,
                    r"\b(?:strong|weak|vulnerable|passphrase\w*|password\w*)\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS,
                "feedbackIfMissing": "Replace covert 'become aware of' with an observable verb like 'distinguish strong passphrases from vulnerable passwords'.",
            },
        ],
        "validationSamples": {
            "full": "Given ten sample passwords, employees will classify each credential as a strong passphrase or a brute-force-vulnerable password.",
            "partial": "Employees will become aware of how strong passphrases differ from vulnerable passwords.",
            "zero": "Present password-cracking slides to employees so they become aware of weak passwords.",
        },
        "explanation": "Full credit (1.0) converts slide/Q&A activities into an employee outcome (0.5) and replaces 'become aware of' with overt 'distinguish/classify' (0.5).",
    },
    {
        "activityId": "LO-Q08F",
        "formId": "Form_F",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Aligning KLI Principle & Condition (Sampling Variability)",
        "stem": (
            "Brief: In introductory statistics, given two random-sampling plans with sample sizes n = 25 and n = 400 without formula notes, learners must demonstrate a KLI Principle by explaining how quadrupling sample size affects the standard error of the sample mean.\n"
            "Flawed Draft: 'After completing Module 6, students will recite the standard-error formula.'\n"
            "Task: Rewrite this draft as one 1-sentence learning objective aligned to the brief's KLI Principle and task condition."
        ),
        "inputPlaceholder": "Given ..., students will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given two random-sampling plans with n = 25 and n = 400 without formula notes, students will explain how increasing sample size affects the standard error of the sample mean.",
        "rubricCriteria": [
            {
                "criterionId": "C1_PRINCIPLE_SE_VERB",
                "label": "Observable KLI Principle verb (explain/predict standard-error change) (0.5 pt)",
                "requiredConcept": "Uses a causal Principle verb ('explain' or 'predict' how increasing/quadrupling sample size changes standard error) rather than Fact recitation ('recite the formula') or 'understand'.",
                "points": 0.5,
                "detectionKeywords": ["explain", "predict", "compare", "sample size", "standard error"],
                "requiredConceptGroups": [
                    r"\b(?:explain\w*|predict\w*|compar\w*|analyz\w*)\b",
                    r"\b(?:sample\s+size|standard\s+error|variability)\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS + BANNED_INSTRUCTOR_PATTERNS + BANNED_ROTE_DOWNGRADE_PATTERNS,
                "feedbackIfMissing": "Replace 'recite the standard-error formula' with a KLI Principle verb ('explain how increasing sample size affects standard error').",
            },
            {
                "criterionId": "C2_SAMPLING_PLAN_CONDITION",
                "label": "Two-sample-size plan condition replacing Module 6 (0.5 pt)",
                "requiredConcept": "Specifies the assessment condition ('Given two random-sampling plans [n = 25 and n = 400] without formula notes') and removes 'After completing Module 6'.",
                "points": 0.5,
                "detectionKeywords": ["given", "provided", "sampling", "25", "400", "plans", "without"],
                "requiredConceptGroups": [
                    r"\b(?:given|provided|comparing)\b",
                    r"\b(?:sampling\s+plans?|25|400|two\s+sample)\b",
                ],
                "disallowedPatterns": BANNED_PRIOR_INSTRUCTION_CONDITION_PATTERNS,
                "feedbackIfMissing": "Replace 'After completing Module 6' with 'Given two random-sampling plans (n = 25 and n = 400) without formula notes'.",
            },
        ],
        "validationSamples": {
            "full": "Given two random-sampling plans with n = 25 and n = 400 without formula notes, students will explain how larger sample size reduces the standard error of the mean.",
            "partial": "Students will explain why quadrupling sample size cuts the standard error of the sample mean in half.",
            "zero": "After completing Module 6, students will recite the standard-error formula.",
        },
        "explanation": "Full credit (1.0) combines causal KLI Principle reasoning (0.5) with the two-sampling-plans Condition replacing 'After completing Module 6' (0.5).",
    },
    {
        "activityId": "LO-Q09F",
        "formId": "Form_F",
        "kcId": "KC_LO_4_1A",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Narrowing Sprawl to One Observable Skill (Clinical Charting)",
        "stem": (
            "Context: Physical-therapy documentation class (single target skill for this exercise: writing an objective range-of-motion measurement statement in degrees for a knee-rehab SOAP note).\n"
            "Flawed Draft: 'Students will understand SOAP documentation, insurance billing codes, clinic scheduling software, malpractice law, and patient empathy.'\n"
            "Task: Rewrite this draft as one concise, learner-centered, observable 1-sentence learning objective focused strictly on the target skill."
        ),
        "inputPlaceholder": "Given ..., students will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given goniometer findings from a knee-rehab exam, physical-therapy students will write an objective range-of-motion statement in degrees for a SOAP note.",
        "rubricCriteria": [
            {
                "criterionId": "C1_SINGLE_ROM_SOAP_FOCUS",
                "label": "Learner-centered focus narrowed to SOAP range-of-motion charting (0.5 pt)",
                "requiredConcept": "Centers on students documenting knee range-of-motion in a SOAP note and drops billing codes, clinic scheduling, and malpractice law sprawl.",
                "points": 0.5,
                "detectionKeywords": ["students", "learners", "trainees", "range-of-motion", "range of motion", "degrees", "knee", "soap"],
                "requiredConceptGroups": [
                    r"\b(?:students?|learners?|trainees?)\b",
                    r"\b(?:range[- ]of[- ]motion|rom|soap|knee|degrees?)\b",
                ],
                "disallowedPatterns": BANNED_INSTRUCTOR_PATTERNS + [r"\bmalpractice\s+law\b", r"\bbilling\s+codes?\b"],
                "feedbackIfMissing": "Drop unrelated billing, scheduling, and malpractice sprawl and focus strictly on range-of-motion SOAP charting.",
            },
            {
                "criterionId": "C2_OVERT_DOCUMENT_VERB",
                "label": "Overt verb ('write/record/document') replacing covert 'understand' (0.5 pt)",
                "requiredConcept": "Replaces covert 'understand' with an observable action verb such as 'write', 'record', or 'document' the range-of-motion measurement.",
                "points": 0.5,
                "detectionKeywords": ["write", "record", "document", "draft", "enter"],
                "requiredConceptGroups": [
                    r"\b(?:writ\w*|record\w*|document\w*|draft\w*)\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS,
                "feedbackIfMissing": "Replace covert 'understand' with an observable verb like 'write' or 'document' an objective range-of-motion statement.",
            },
        ],
        "validationSamples": {
            "full": "Given knee goniometer readings, students will document an objective range-of-motion measurement in degrees in a SOAP note.",
            "partial": "Students will understand objective knee range-of-motion measurements in SOAP notes.",
            "zero": "Cover insurance billing codes, clinic scheduling software, and malpractice law for students.",
        },
        "explanation": "Full credit (1.0) narrows five disparate clinic topics to range-of-motion SOAP documentation (0.5) and replaces covert 'understand' with overt 'write/document' (0.5).",
    },
    {
        "activityId": "LO-Q10F",
        "formId": "Form_F",
        "kcId": "KC_LO_4_1B",
        "subtype": "oli_short_answer",
        "title": "1-Sentence Rewrite: Full ABCD Synthesis (JSON Schema Validation)",
        "stem": (
            "Brief: In a web-API course, given an API endpoint specification and three malformed JSON request payloads without an automated linter, learners must apply schema-validation rules (KLI Skill / Bloom Apply) to repair all three payloads with zero JSON syntax or type-mismatch errors.\n"
            "Flawed Draft: 'After API Lecture 2, students will state what JSON stands for and score 85% on the lab quiz.'\n"
            "Task: Rewrite this draft as one complete 1-sentence ABCD learning objective aligned to the brief."
        ),
        "inputPlaceholder": "Given ..., students will ...",
        "minChars": 20,
        "maxChars": 320,
        "maxPoints": 1,
        "modelAnswer": "Given an API endpoint specification and three malformed JSON payloads without an automated linter, students will repair each payload with zero JSON syntax or type-mismatch errors.",
        "rubricCriteria": [
            {
                "criterionId": "C1_APPLY_REPAIR_JSON_VERB",
                "label": "Observable Bloom Apply JSON repair/correction verb (0.5 pt)",
                "requiredConcept": "Uses an observable Apply verb ('repair', 'fix', 'correct', or 'rewrite' malformed JSON payloads) instead of Fact acronym recall ('state what JSON stands for') or 'understand'.",
                "points": 0.5,
                "detectionKeywords": ["repair", "fix", "correct", "rewrite", "payload", "json"],
                "requiredConceptGroups": [
                    r"\b(?:repair\w*|fix\w*|correct\w*|rewrit\w*|validat\w*)\b",
                    r"\b(?:json|payload\w*)\b",
                ],
                "disallowedPatterns": BANNED_COVERT_VERB_PATTERNS + BANNED_INSTRUCTOR_PATTERNS + BANNED_ROTE_DOWNGRADE_PATTERNS,
                "feedbackIfMissing": "Replace 'state what JSON stands for' with an Apply-level verb ('repair malformed JSON request payloads').",
            },
            {
                "criterionId": "C2_SPEC_CONDITION_AND_ZERO_JSON_ERROR_DEGREE",
                "label": "Spec/payloads/no-linter condition + zero syntax/type error degree (0.5 pt)",
                "requiredConcept": "Includes both the Condition ('Given an API specification and three malformed JSON payloads without a linter') and the Criterion ('zero/no syntax or type-mismatch errors'), dropping 'After API Lecture 2' and '85% on the lab quiz'.",
                "points": 0.5,
                "detectionKeywords": ["given", "specification", "malformed", "without", "linter", "zero", "no json", "syntax", "type"],
                "requiredConceptGroups": [
                    r"\b(?:given|provided)\b.*\b(?:spec\w*|malformed|payload\w*|linter)\b",
                    r"\b(?:zero|no|without(?:\s+any)?)\s+(?:json\s+)?(?:syntax|type[- ]?mismatch)\b",
                ],
                "disallowedPatterns": BANNED_PRIOR_INSTRUCTION_CONDITION_PATTERNS,
                "feedbackIfMissing": "Include both 'Given an API endpoint specification and three malformed JSON payloads without an automated linter' and 'with zero JSON syntax or type-mismatch errors'.",
            },
        ],
        "validationSamples": {
            "full": "Given an API endpoint specification and three malformed JSON payloads without an automated linter, students will repair the payloads with zero syntax or type-mismatch errors.",
            "partial": "Students will repair malformed JSON request payloads to match an API schema.",
            "zero": "After API Lecture 2, students will state what JSON stands for and score 85% on the lab quiz.",
        },
        "explanation": "Full credit (1.0) pairs an Apply-level payload-repair verb (0.5) with the spec/payloads/no-linter Condition and 'zero syntax or type-mismatch errors' Degree (0.5).",
    },
]
