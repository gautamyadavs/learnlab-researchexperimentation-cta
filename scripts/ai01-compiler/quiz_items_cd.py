"""
Forms C and D (20 audited 4-option scenario MCQs: AB-Q01C..AB-Q10C and AB-Q01D..AB-Q10D)
for Study AI 01 (Designing & Debugging Online A/B Experiments).

Strictly aligned to the 2 Focal KCs (5 items on KC1 + 5 items on KC2 per 10-item form):
- KC1 (19.1): Isolate a single manipulated variable and equate study exposure
- KC2 (19.2): Measure unassisted learning transfer on fair unseen tasks
"""

QUIZ_ITEMS_CD = [
    # ==================== FORM C (Post-Quiz Attempt 2: 5 KC1 + 5 KC2) ====================
    {
        "activityId": "AB-Q01C",
        "formId": "Form_C",
        "kcId": "KC1",
        "title": "Unbundling Peer Chat from Gamified Leaderboards",
        "stem": (
            "A workplace training team tests whether a points leaderboard improves phishing detection across 300 randomized employees. "
            "Condition A reviews 15 sample emails solo in 20 minutes. "
            "Condition B reviews 30 sample emails with a points leaderboard and a live peer-chat channel over 40 minutes. "
            "Which revision isolates the causal effect of the leaderboard?"
        ),
        "choices": [
            ("a", "Keep peer chat in Condition B, because leaderboards require social conversation.", False, "Leaving peer chat only in Condition B confounds the leaderboard with social collaboration."),
            ("b", "Match both arms at 15 solo emails in 20 minutes, varying only the leaderboard.", True, "Correct. Holding solo workflow, email count, and study duration constant isolates the leaderboard manipulation (KC 19.1)."),
            ("c", "Let Condition A view the leaderboard after finishing the final post-test.", False, "Post-test viewing does not remove the 2x email volume, 2x duration, and peer-chat confounds during training."),
            ("d", "Ask Condition B employees whether they looked at the chat or leaderboard more.", False, "Self-reports cannot disentangle three features bundled exclusively into one experimental arm."),
        ],
        "explanation": "Isolating a single feature (KC 19.1) requires matching practice item count, duration, and social support across both conditions.",
    },
    {
        "activityId": "AB-Q02C",
        "formId": "Form_C",
        "kcId": "KC1",
        "title": "Equating Worked-Example Count Across Representation Arms",
        "stem": (
            "Researchers compare Algebraic Equations (Condition A, 4 worked examples in 15 minutes) against Visual Bar Models (Condition B, 12 worked examples plus step-check quizzes in 35 minutes). "
            "Why is a higher post-test score in Condition B inconclusive about Visual Bar Models?"
        ),
        "choices": [
            ("a", "Condition B tripled worked examples, added quizzes, and more than doubled time.", True, "Correct. Bundling 3x examples, embedded quizzes, and 35 vs. 15 minutes confounds visual representation with dosage and testing (KC 19.1)."),
            ("b", "Visual bar models cannot represent fractional ratios in middle-school math.", False, "Bar models represent ratios cleanly; bundling extra examples, quizzes, and time into Condition B is the flaw."),
            ("c", "Fifteen-minute lessons are blocked by standard school bell-schedule timers.", False, "Logistics are not the issue; unequal instructional exposure across arms undermines causal attribution."),
            ("d", "Random assignment requires both conditions to have at least 500 learners each.", False, "Even with thousands of learners, systematic exposure confounds remain undiminished."),
        ],
        "explanation": "To compare representations cleanly (KC 19.1), both arms must receive the same number of worked examples, quiz checks, and minutes.",
    },
    {
        "activityId": "AB-Q03C",
        "formId": "Form_C",
        "kcId": "KC1",
        "title": "Isolating Error-Prompting from Instructor Walkthrough Videos",
        "stem": (
            "In a finance course, randomized Arm A studies 6 correct cash-flow statements in text for 25 minutes. "
            "Arm B studies 3 correct + 3 flawed statements with error prompts AND watches a 15-minute video by the lead professor (40 minutes total). "
            "What must change to test error-prompting cleanly?"
        ),
        "choices": [
            ("a", "Add a second professor video to Arm B so students hear two perspectives.", False, "Adding more video to Arm B worsens the media and duration confound between arms."),
            ("b", "Replace Arm A's cash-flow statements with unrelated marketing case studies.", False, "Changing domain topics introduces content confounding rather than isolating error prompts."),
            ("c", "Use text-only cases and a 25-minute cap in both arms, varying only flawed-case prompts.", True, "Correct. Holding media format, case count, and 25-minute study duration constant isolates flawed-case error prompting (KC 19.1)."),
            ("d", "Shorten Arm A to 10 minutes so novices finish before experiencing boredom.", False, "Widening the time gap (10 vs. 40 minutes) severely worsens the exposure-duration confound."),
        ],
        "explanation": "Holding media modality and total study time constant across arms ensures only the target error-prompt structure varies (KC 19.1).",
    },
    {
        "activityId": "AB-Q04C",
        "formId": "Form_C",
        "kcId": "KC1",
        "title": "Holding Glossary Access Constant When Testing Practice Format",
        "stem": (
            "A genetics team compares Drag-and-Drop Punnett Squares (Arm B) against Typed Punnett Squares (Arm A) across randomized learners for 25 minutes. "
            "Arm B's interface also includes hover-over definitions for 'heterozygous' and 'recessive,' whereas Arm A has no glossary definitions. "
            "What threat compromises this comparison?"
        ),
        "choices": [
            ("a", "Drag-and-drop interfaces cannot run on standard laptop trackpads.", False, "Trackpads support drag-and-drop normally; bundling vocabulary definitions only into Arm B is the flaw."),
            ("b", "Input format is confounded with vocabulary glossary hints present only in Arm B.", True, "Correct. Providing hover-over terminology definitions only in Arm B confounds response mechanics with vocabulary scaffolding (KC 19.1)."),
            ("c", "Genetics vocabulary terms change meaning across introductory biology textbooks.", False, "Standard mendelian terms are consistent; unequal access to hover-over definitions confounds the arms."),
            ("d", "Twenty-five minutes is too long for students to complete Punnett square problems.", False, "Matched 25-minute caps are appropriate; both arms simply need identical glossary access."),
        ],
        "explanation": "Even small UI additions like hover-over glossaries confound an A/B contrast unless held identical across both conditions (KC 19.1).",
    },
    {
        "activityId": "AB-Q05C",
        "formId": "Form_C",
        "kcId": "KC1",
        "title": "Preventing Task-Selection Confounds Between Guidance Styles",
        "stem": (
            "To compare Conceptual Hints (Condition A) against Worked Examples (Condition B) in stoichiometry, an instructor pulls Condition A's problems from Chapter 2 (single-step molar mass) and Condition B's problems from Chapter 6 (multi-step limiting reagents). "
            "Why does this break internal validity?"
        ),
        "choices": [
            ("a", "Chemistry chapters must always be studied in reverse numerical order online.", False, "Chapter numbering is arbitrary; assigning entirely different subtopics and complexities across arms is the flaw."),
            ("b", "Molar mass numbers require scientific notation that web forms cannot parse.", False, "Web inputs parse scientific notation easily; unmatched training content across conditions breaks validity."),
            ("c", "Instructional support is confounded with different chemistry topics and complexity.", True, "Correct. Assigning Chapter 2 tasks to one arm and Chapter 6 tasks to the other confounds guidance type with content and difficulty (KC 19.1)."),
            ("d", "Worked examples cannot display balanced chemical equations on laptop screens.", False, "Equations render cleanly in both arms; both arms must practice on the exact same stoichiometry problems."),
        ],
        "explanation": "Valid single-factor experiments hold the underlying problem set identical so only the instructional support differs (KC 19.1).",
    },
    {
        "activityId": "AB-Q06C",
        "formId": "Form_C",
        "kcId": "KC2",
        "title": "Scaffolded Lab Speed vs. Unassisted Diagnostic Skill",
        "stem": (
            "In a 30-minute network-security trial, Condition A executes pre-written firewall scripts in 8 minutes on average, whereas Condition B debugs broken firewall rules from scratch in 24 minutes. "
            "Why is Condition A's faster training speed (8 vs. 24 min) poor evidence of superior learning?"
        ),
        "choices": [
            ("a", "Firewall sandboxes block browser timers from logging sessions under 10 minutes.", False, "Timers log 8-minute runs accurately; mistaking scaffolded script execution speed for learning is the error."),
            ("b", "Twenty-four-minute debugging tasks violate university minimal-risk time limits.", False, "A 24-minute lab is well within normal educational session bounds."),
            ("c", "Pre-written scripts speed up execution by bypassing the reasoning that builds skill.", True, "Correct. Fast completion under heavy automation reflects reduced cognitive work during training, not unaided diagnostic transfer (KC 19.2)."),
            ("d", "Training completion times must be converted to medians before claiming mastery.", False, "Median training speed still measures assisted execution speed rather than unaided post-test competence."),
        ],
        "explanation": "Heavy scaffolding accelerates training execution while often reducing deep learning; transfer must be tested unaided afterward (KC 19.2).",
    },
    {
        "activityId": "AB-Q07C",
        "formId": "Form_C",
        "kcId": "KC2",
        "title": "Satisfaction Ratings vs. Novel Problem-Solving Transfer",
        "stem": (
            "Across 300 randomized learners, Condition A gives warm praise after every answer, while Condition B prompts learners to diagnose why wrong probability setups fail. "
            "Condition A wins on 'Would recommend this lesson' (4.8 vs. 3.9), whereas Condition B scores 16 points higher on unseen probability word problems. "
            "Which condition produced better learning, and why?"
        ),
        "choices": [
            ("a", "Condition A, because recommendation ratings best capture deep schema formation.", False, "Affective praise boosts liking scores without building transferable problem-solving skill."),
            ("b", "Neither arm, because opposite satisfaction and test results cancel each other.", False, "When evaluating instructional effectiveness, objective transfer accuracy supersedes affective liking."),
            ("c", "Condition A, because a 16-point transfer gain is invalid if learners worked hard.", False, "Productive struggle routinely feels more effortful while generating substantially stronger mastery."),
            ("d", "Condition B, because unaided accuracy on unseen problems measures true learning.", True, "Correct. Unassisted accuracy on novel transfer items directly measures acquired probability skill, unlike satisfaction surveys (KC 19.2)."),
        ],
        "explanation": "User liking and praise ratings frequently diverge from objective transfer gains when active learning requires effortful error diagnosis (KC 19.2).",
    },
    {
        "activityId": "AB-Q08C",
        "formId": "Form_C",
        "kcId": "KC2",
        "title": "Matching Post-Tests to Target Skills Rather Than Trivia",
        "stem": (
            "Two 30-minute lessons teach students to spot confounded variables in online A/B vignettes. "
            "However, the final post-test asks students only to match historical statisticians (e.g., 'Ronald Fisher, 1925') to textbook titles. "
            "What is the primary flaw in this outcome measure?"
        ),
        "choices": [
            ("a", "Historical trivia items fail to measure the taught flaw-diagnosis transfer skill.", True, "Correct. Testing bibliographic memorization misses the target skill of diagnosing confounds in novel vignettes (KC 19.2)."),
            ("b", "Historical publication dates change frequently, breaking automated answer keys.", False, "Publication years are fixed; construct misalignment with diagnostic transfer is the defect."),
            ("c", "Name-matching questions always produce lower scores than essay questions.", False, "Item format is secondary; testing untaught historical trivia instead of vignette diagnosis violates alignment."),
            ("d", "Ronald Fisher studied agricultural plots rather than browser-based tutors.", False, "Randomized design principles apply across domains; testing citation trivia instead of skill transfer is the flaw."),
        ],
        "explanation": "Transfer post-tests must measure the taught cognitive operation on novel scenarios rather than peripheral historical trivia (KC 19.2).",
    },
    {
        "activityId": "AB-Q09C",
        "formId": "Form_C",
        "kcId": "KC2",
        "title": "Surface Visual Recall vs. Conceptual Physics Transfer",
        "stem": (
            "In a multimedia physics trial comparing Split-Text Diagrams (Arm A) against Integrated Diagrams (Arm B), half the post-test questions ask students which color border surrounded each text box in Arm B's diagram. "
            "Why does this post-test fail fair transfer measurement?"
        ),
        "choices": [
            ("a", "Color borders render slightly differently across LCD and OLED laptop monitors.", False, "Monitor tint is trivial; testing decorative details unique to Arm B rather than physics concepts is the flaw."),
            ("b", "Border-color recall favors Arm B's surface visuals over shared physics transfer.", True, "Correct. Asking about decorative details unique to one arm biases measurement and misses transferable physics understanding (KC 19.2)."),
            ("c", "Physics diagrams should never use more than one ink color in university courses.", False, "Color coding during instruction is fine, provided the post-test measures neutral physics problem solving."),
            ("d", "Integrated diagrams prevent students from reading numerical force magnitudes.", False, "Integrated labels aid reading; testing decorative border colors on the post-test is the measurement defect."),
        ],
        "explanation": "Post-tests must assess shared conceptual transfer in neutral terms rather than decorative surface details unique to one condition (KC 19.2).",
    },
    {
        "activityId": "AB-Q10C",
        "formId": "Form_C",
        "kcId": "KC2",
        "title": "Removing Auto-Calculation Aids During Outcome Testing",
        "stem": (
            "Nursing students are randomized to practice medication dosages WITH vs. WITHOUT an on-screen unit-conversion calculator for 25 minutes. "
            "During practice, the WITH-calculator arm scores 97% while the widget auto-converts milligrams to milliliters, so faculty skip giving an unaided post-test. "
            "Why is skipping the unaided post-test a critical error?"
        ),
        "choices": [
            ("a", "Milligram-to-milliliter conversions are never needed in clinical nursing work.", False, "Accurate dosage conversion is vital in clinical care, including when automated widgets are unavailable."),
            ("b", "Ninety-seven percent accuracy leaves too little room to compute standard error.", False, "The core issue is construct validity: aided widget output does not measure what students learned to compute independently."),
            ("c", "High scores while a widget auto-converts units reflect tool aid, not unaided skill.", True, "Correct. Performance while an automated aid does the conversion cannot show whether learners internalized the skill (KC 19.2)."),
            ("d", "On-screen calculators run slower than handheld calculators during timed quizzes.", False, "Execution speed is irrelevant; measuring tool-assisted output instead of unassisted post-test competence is the flaw."),
        ],
        "explanation": "To test whether a scaffold builds lasting competence rather than dependency, all scaffolds must be removed on a common post-test (KC 19.2).",
    },

    # ==================== FORM D (Post-Quiz Attempt 3: 5 KC1 + 5 KC2) ====================
    {
        "activityId": "AB-Q01D",
        "formId": "Form_D",
        "kcId": "KC1",
        "title": "Controlling Example Complexity in Recursion Experiments",
        "stem": (
            "To test Socratic Questioning (Condition B) vs. Direct Explanation (Condition A) over 25 minutes, Condition A debugs 3-line base-case functions while Condition B debugs 25-line mutual-recursion trees. "
            "Why is any post-test difference between conditions ambiguous?"
        ),
        "choices": [
            ("a", "Recursion cannot be taught in languages that use indentation instead of braces.", False, "Language syntax is irrelevant; assigning unequal problem complexity across conditions confounds the tutor contrast."),
            ("b", "Guidance style is confounded with unequal practice-problem difficulty across arms.", True, "Correct. Pairing Direct Explanation with 3-line tasks and Socratic Questioning with 25-line trees confounds guidance with difficulty (KC 19.1)."),
            ("c", "Direct explanations only help when functions exceed 50 lines of source code.", False, "Both guidance styles work on matched recursion tasks; problem sets must be identical across arms."),
            ("d", "Three-line recursive functions run too fast for browsers to log stack traces.", False, "Browsers log 3-line functions cleanly; unmatched problem difficulty across arms is the design flaw."),
        ],
        "explanation": "Both arms must debug the exact same sequence of recursion tasks so only the tutoring policy varies (KC 19.1).",
    },
    {
        "activityId": "AB-Q02D",
        "formId": "Form_D",
        "kcId": "KC1",
        "title": "Isolating Worked Examples from Extra Study Duration",
        "stem": (
            "In a randomized circuits experiment, Condition A solves 10 resistor problems for 20 minutes. "
            "Condition B studies 5 worked examples PLUS solves the same 10 resistor problems over 45 minutes. "
            "How should the researchers redesign the session to isolate the worked-example effect?"
        ),
        "choices": [
            ("a", "Equate both arms to 30 minutes total, replacing half of B's problems with examples.", True, "Correct. Matching total study time (e.g., 30 min of problems vs. 30 min of alternating worked examples and problems) isolates worked examples (KC 19.1)."),
            ("b", "Give Condition B an extra 15-minute video lecture so worked examples sink in.", False, "Adding a 15-minute video adds both media and further study-time confounds to Condition B."),
            ("c", "Keep the 20 vs. 45 minute split, because worked examples always take extra time.", False, "Leaving 45 vs. 20 minutes means any post-test gain could simply reflect 25 extra minutes of study exposure."),
            ("d", "Let Condition A stop after 10 minutes if they feel tired of solving problems.", False, "Allowing early exit widens the exposure gap even further instead of equating study time."),
        ],
        "explanation": "Replacing practice problems with worked examples inside an identical time cap isolates example structure from total time-on-task (KC 19.1).",
    },
    {
        "activityId": "AB-Q03D",
        "formId": "Form_D",
        "kcId": "KC1",
        "title": "Unbundling Audio Narration from Graphic Organizers",
        "stem": (
            "A history study compares Plain Text Passages (Arm A, silent reading, 20 min) against Graphic Organizer Maps accompanied by expressive actor voiceover (Arm B, 20 min). "
            "If Arm B wins on an unseen comprehension post-test, what confound blocks claiming Graphic Organizers caused the gain?"
        ),
        "choices": [
            ("a", "History comprehension cannot be measured with unseen multiple-choice passages.", False, "Unseen source-analysis items measure comprehension well; bundling actor voiceover with graphic organizers is the flaw."),
            ("b", "Twenty minutes is insufficient time to read primary-source history excerpts.", False, "Both arms had an identical 20-minute cap; the issue is changing visual structure and audio narration simultaneously."),
            ("c", "Graphic organizers were bundled with actor voiceover absent from Plain Text.", True, "Correct. Adding dual-channel audio narration only to Arm B confounds visual organization with modality/voiceover effects (KC 19.1)."),
            ("d", "Silent reading always outperforms audio narration in humanities experiments.", False, "Dual-channel audio can aid or hinder comprehension, making it a potent confound when present in only one arm."),
        ],
        "explanation": "To isolate graphic organizers (KC 19.1), both arms must use silent reading (or both must include identical voiceover).",
    },
    {
        "activityId": "AB-Q04D",
        "formId": "Form_D",
        "kcId": "KC1",
        "title": "Holding Peer Collaboration Constant When Testing Checklists",
        "stem": (
            "An engineering design course tests whether a Failure-Mode Checklist improves bridge critiques. "
            "Randomized Arm A critiques bridges solo without the checklist for 30 minutes, while Arm B critiques bridges in 3-person teams WITH the checklist for 30 minutes. "
            "What flaw confounds the checklist manipulation?"
        ),
        "choices": [
            ("a", "Three-person engineering teams cannot share a single checklist document online.", False, "Shared cloud docs work easily; changing solo vs. team workflow alongside the checklist is the confound."),
            ("b", "Bridge critique case studies only apply to civil-engineering seniors, not novices.", False, "Case critiques work across levels when experimental factors are cleanly isolated."),
            ("c", "Thirty-minute caps prevent teams from introducing themselves before working.", False, "Time was held equal; bundling 3-person peer collaboration exclusively with the checklist is the defect."),
            ("d", "The checklist is confounded with 3-person team collaboration present only in B.", True, "Correct. Varying checklist availability and solo-vs-team collaboration simultaneously makes their effects inseparable (KC 19.1)."),
        ],
        "explanation": "Isolating the Failure-Mode Checklist (KC 19.1) requires testing either solo-with-checklist vs. solo-without-checklist, or teams in both arms.",
    },
    {
        "activityId": "AB-Q05D",
        "formId": "Form_D",
        "kcId": "KC1",
        "title": "Matching Example Domains Across Feedback Conditions",
        "stem": (
            "In a 25-minute microeconomics tutor study, Condition A receives terse feedback on Supply-and-Demand curves while Condition B receives elaborated feedback on Game-Theory payoff matrices, followed by a Supply-and-Demand post-test. "
            "Why is this a flawed test of terse vs. elaborated feedback?"
        ),
        "choices": [
            ("a", "Feedback depth is confounded with practicing completely different economics topics.", True, "Correct. Training Condition A on Supply-and-Demand and Condition B on Game Theory confounds feedback style with topic alignment (KC 19.1)."),
            ("b", "Microeconomics graphs require vector monitors to display equilibrium intersections.", False, "Standard screens display economics graphs cleanly; training the two arms on different topics is the flaw."),
            ("c", "Terse feedback always contains more words than elaborated conceptual feedback.", False, "Terse feedback is shorter by definition; confounding feedback richness with training topic invalidates the study."),
            ("d", "Game-theory matrices cannot be randomized in online learning experiments.", False, "Any topic can be randomized, provided both conditions practice the exact same target topic."),
        ],
        "explanation": "Both feedback conditions must practice on identical Supply-and-Demand tasks so only feedback elaboration differs (KC 19.1).",
    },
    {
        "activityId": "AB-Q06D",
        "formId": "Form_D",
        "kcId": "KC2",
        "title": "Near Plug-In Mimicry vs. Conceptual Physics Transfer",
        "stem": (
            "Condition A drills plugging two given numbers into `F = m * a` where mass and acceleration always appear in that exact order. "
            "If the post-test only repeats identical two-number plug-in items rather than unseen multi-force word problems, what measurement risk arises?"
        ),
        "choices": [
            ("a", "Newton's second law applies only to laboratory carts, never written word problems.", False, "Multi-force word problems are standard conceptual transfer tasks in mechanics."),
            ("b", "Template plug-in items measure surface mimicry rather than conceptual transfer.", True, "Correct. Narrow surface templates let learners multiply two numbers blindly without understanding net force (KC 19.2)."),
            ("c", "Multiplication items always yield negative internal reliability on post-tests.", False, "Narrow drills often have high internal consistency while still failing to test conceptual transfer."),
            ("d", "Web browsers cannot score numerical mechanics items without symbolic algebra.", False, "Numeric scoring is trivial; mistaking rote number-plugging for conceptual transfer is the defect."),
        ],
        "explanation": "Valid post-tests include unseen transfer problems that require applying principles rather than repeating a surface plug-in template (KC 19.2).",
    },
    {
        "activityId": "AB-Q07D",
        "formId": "Form_D",
        "kcId": "KC2",
        "title": "Blocked Practice Fluency vs. Unseen Mixed Post-Tests",
        "stem": (
            "Students are randomized to Blocked Practice (grouped by integral rule) or Interleaved Practice (mixed integral rules) for 30 minutes. "
            "Blocked students score 91% during training (where every problem uses the rule shown at the top of the page) vs. 68% in Interleaved. "
            "Why must the team administer an unseen mixed post-test before drawing conclusions?"
        ),
        "choices": [
            ("a", "Calculus integrals cannot be graded accurately during interleaved practice blocks.", False, "Practice answers grade identically; the issue is that blocked headers give away which rule to apply during training."),
            ("b", "Thirty minutes of calculus practice erases baseline pre-test database records.", False, "Database logs persist normally; training-phase accuracy under rule headers confounds cueing with learning."),
            ("c", "Blocked headers cue the rule during practice, inflating aided performance over transfer.", True, "Correct. Knowing the rule in advance makes training easier without building the skill of selecting the right rule unaided on unseen mixed problems (KC 19.2)."),
            ("d", "Interleaved practice only benefits elementary arithmetic, never university calculus.", False, "Interleaving strongly improves calculus rule discrimination once measured on an unaided mixed post-test."),
        ],
        "explanation": "Blocked practice cues which procedure to use; only an unaided, mixed post-test of unseen problems measures true discrimination and transfer (KC 19.2).",
    },
    {
        "activityId": "AB-Q08D",
        "formId": "Form_D",
        "kcId": "KC2",
        "title": "Eliminating Length-Cueing Test-Wiseness Defects",
        "stem": (
            "On a newly drafted 10-item A/B post-test, every correct answer is a detailed 28-word conditional statement while every distractor is a vague 4-word phrase. "
            "Why does this item-writing defect undermine valid outcome measurement?"
        ),
        "choices": [
            ("a", "Twenty-eight-word choices exceed modern relational database text column limits.", False, "SQL text columns hold thousands of characters; test-wiseness cueing is the psychometric defect."),
            ("b", "Four-word distractors take much longer to read than detailed 28-word options.", False, "Short distractors read faster; the problem is letting test-wise students guess the longest option without domain mastery."),
            ("c", "Multiple-choice tests can never measure conceptual transfer even when well written.", False, "Well-designed scenario MCQs with homogeneous, plausible distractors measure conceptual transfer reliably."),
            ("d", "Length cueing lets test-wise learners spot keys without KC mastery, dulling sensitivity.", True, "Correct. Systematic length cues inflate non-content guessing, compressing variance and obscuring true treatment effects (KC 19.2)."),
        ],
        "explanation": "Fair transfer measurement (KC 19.2) requires homogeneous, plausible distractors free of test-wise cues like systematically longer keys.",
    },
    {
        "activityId": "AB-Q09D",
        "formId": "Form_D",
        "kcId": "KC2",
        "title": "Preventing Unbalanced KC Sampling on Outcome Quizzes",
        "stem": (
            "Both arms in a 20-minute experiment practice two core skills equally: Variable Isolation (KC 1) and Transfer Measurement (KC 2). "
            "However, all 10 post-test questions test Variable Isolation and 0 questions test Transfer Measurement. "
            "What is the defect in this post-test blueprint?"
        ),
        "choices": [
            ("a", "Omitting KC 2 underrepresents taught objectives and skews module conclusions.", True, "Correct. Testing 0 items on half of the module's target KCs fails to measure whether learners mastered Transfer Measurement (KC 19.2)."),
            ("b", "Assessing two knowledge components on one 10-item form violates item independence.", False, "A balanced 5-and-5 item blueprint across two focal KCs preserves item independence and boosts subscale reliability."),
            ("c", "Transfer-measurement concepts cannot be framed as scenario multiple-choice items.", False, "Scenario MCQs assess measurement flaws cleanly; omitting KC 2 from the blueprint is the alignment failure."),
            ("d", "Twenty-minute studies require at least 80 post-test items to measure two KCs.", False, "Ten well-targeted items (5 per focal KC) plus parallel retry forms measure two KCs cleanly within session limits."),
        ],
        "explanation": "A balanced post-test blueprint (5 items per focal KC across 2 KCs) ensures fair, reliable coverage of all practiced objectives (KC 19.2).",
    },
    {
        "activityId": "AB-Q10D",
        "formId": "Form_D",
        "kcId": "KC2",
        "title": "Self-Reported Motivation vs. Behavioral Detection Accuracy",
        "stem": (
            "After randomized training on spotting fabricated citations in AI-generated essays, both arms answer 'How motivated are you to double-check citations next semester?' on a 1-to-5 scale instead of auditing unseen essays. "
            "Why is this survey inadequate as the primary learning outcome?"
        ),
        "choices": [
            ("a", "Five-point Likert scales cannot be analyzed with standard t-tests or regressions.", False, "Statistical analysis is possible; the flaw is measuring behavioral intention rather than actual citation-auditing skill."),
            ("b", "Motivation intentions do not measure unaided accuracy spotting fake citations.", True, "Correct. Self-reported motivation captures attitude/intention rather than objective transfer performance on unseen essays (KC 19.2)."),
            ("c", "Fabricated citations only occur in computer-science papers, never humanities essays.", False, "Hallucinated citations occur across disciplines and can be tested directly with unseen essay excerpts."),
            ("d", "Students always rate motivation at 1 out of 5 due to social-desirability bias.", False, "Social desirability actually inflates motivation ratings upward without reflecting real verification skill."),
        ],
        "explanation": "Measuring learning requires testing unaided verification accuracy on unseen artifacts rather than self-reported future intentions (KC 19.2).",
    },
]
