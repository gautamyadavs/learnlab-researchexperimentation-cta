"""
Forms A and B (20 audited 4-option scenario MCQs: AB-Q01A..AB-Q10A and AB-Q01B..AB-Q10B)
for Study AI 01 (Designing & Debugging Online A/B Experiments).

Strictly aligned to the 2 Focal KCs (5 items on KC1 + 5 items on KC2 per 10-item form):
- KC1 (19.1): Isolate a single manipulated variable and equate study exposure
- KC2 (19.2): Measure unassisted learning transfer on fair unseen tasks
"""

QUIZ_ITEMS_AB = [
    # ==================== FORM A (Silent Pre-Test: 5 KC1 + 5 KC2) ====================
    {
        "activityId": "AB-Q01A",
        "formId": "Form_A",
        "kcId": "KC1",
        "title": "Isolating Self-Explanation Prompts in Geometry",
        "stem": (
            "A team tests whether adding a self-explanation prompt after each geometry proof improves learning. "
            "Condition A solves 12 proofs in 25 minutes with static diagrams. "
            "Condition B solves the 12 proofs with self-explanation prompts, interactive dynamic diagrams, and 45 minutes of study time. "
            "Which change best isolates the causal effect of the self-explanation prompt?"
        ),
        "choices": [
            ("a", "Add a third condition that reads static textbook proofs with no practice problems at all.", False, "Adding an unpracticed textbook arm does not remove the diagram and time confounds between Conditions A and B."),
            ("b", "Give both conditions static diagrams and a 30-minute cap, varying only the prompt.", True, "Correct. Holding diagram interactivity and total study time constant isolates the self-explanation prompt as the single manipulated factor (KC 19.1)."),
            ("c", "Double the sample size in both conditions so random assignment averages out extra features.", False, "Increasing sample size reduces random noise, not systematic confounding from bundled diagrams and study time."),
            ("d", "Let Condition A learners optionally unlock dynamic diagrams if they finish under 20 minutes.", False, "Optional diagram access introduces uneven feature exposure without equating time or visual scaffolds."),
        ],
        "explanation": "To isolate a single instructional principle (KC 19.1), both arms must match on visual representation and study exposure so only the prompt differs.",
    },
    {
        "activityId": "AB-Q02A",
        "formId": "Form_A",
        "kcId": "KC1",
        "title": "Unbundling Adaptive Hints from 3D Chemistry Visuals",
        "stem": (
            "Researchers randomly assign learners to static molecular drawings (Condition A) or a 3D titration simulation (Condition B) for 30 minutes. "
            "Condition B also displays hints naming the limiting reagent whenever a learner pauses for 10 seconds, while Condition A gives no hints. "
            "If Condition B scores higher on a valid post-test, what can the researchers conclude?"
        ),
        "choices": [
            ("a", "Nothing about 3D visuals alone, since hints were bundled only into Condition B.", True, "Correct. Bundling adaptive hints exclusively into Condition B confounds visual modality with just-in-time scaffolding (KC 19.1)."),
            ("b", "The 3D simulation caused the gain, provided learners were randomly assigned at sign-up.", False, "Random assignment equates baseline learner traits, not extra instructional features bundled inside one treatment."),
            ("c", "Adaptive hints caused the gain, because hints always outweigh visual representations in STEM.", False, "When two variables co-vary perfectly across arms, the experiment cannot separate which variable drove the difference."),
            ("d", "Both features contributed equally, allowing the team to credit half the gain to each.", False, "A two-arm bundled comparison cannot partition causal credit between two completely co-occurring features."),
        ],
        "explanation": "When 3D visuals and adaptive hints change simultaneously (KC 19.1), their causal effects are confounded even under valid randomization.",
    },
    {
        "activityId": "AB-Q03A",
        "formId": "Form_A",
        "kcId": "KC1",
        "title": "Equating Study Dosage in Spaced Vocabulary Practice",
        "stem": (
            "An app team tests spaced practice in medical terminology: Condition A studies 30 terms once in a single 15-minute block. "
            "Condition B studies the same 30 terms across three 15-minute blocks (45 minutes total, triple the exposures). "
            "Why does this comparison fail to isolate spacing?"
        ),
        "choices": [
            ("a", "Medical terminology relies on rote memorization where temporal spacing never applies.", False, "Spacing benefits lexical retention strongly once total study time and repetitions are equated across arms."),
            ("b", "Fifteen-minute blocks are too brief to record accurate response timestamps online.", False, "Millisecond logging works at any duration; the flaw is unequal total study time (15 vs. 45 minutes)."),
            ("c", "Condition B triples total study time and repetitions alongside temporal spacing.", True, "Correct. Changing total exposure from 15 to 45 minutes confounds spacing schedule with sheer practice dosage (KC 19.1)."),
            ("d", "Both conditions studied the exact same 30 terms instead of distinct word lists.", False, "Studying the same target terms across conditions is desirable; total study exposure must also match."),
        ],
        "explanation": "To isolate spacing cleanly (KC 19.1), massed and spaced learners must receive equal total study time and exposures (e.g., one 45-min block vs. three 15-min blocks).",
    },
    {
        "activityId": "AB-Q04A",
        "formId": "Form_A",
        "kcId": "KC1",
        "title": "Matching Problem Difficulty Across Tutoring Arms",
        "stem": (
            "To testWorked-Example Fading (Condition B) vs. Fixed Worked Examples (Condition A) in algebra, Condition A practices simple one-step equations while Condition B practices multi-step word problems. "
            "What design defect makes any post-test difference ambiguous?"
        ),
        "choices": [
            ("a", "Algebra equations cannot be randomized across browser-based tutoring conditions.", False, "Online platforms randomize learners cleanly; assigning different practice problems across arms is the flaw."),
            ("b", "One-step equations execute too quickly for databases to store learner keystrokes.", False, "Databases log simple items easily; confounding example structure with problem complexity is the defect."),
            ("c", "Worked examples only support advanced calculus topics rather than introductory algebra.", False, "Worked examples are well established in algebra when both arms solve matched problem sets."),
            ("d", "Example fading is confounded with unequal practice-problem complexity across arms.", True, "Correct. Giving simple equations to Condition A and multi-step word problems to Condition B confounds fading policy with task difficulty (KC 19.1)."),
        ],
        "explanation": "Both conditions must practice on identical underlying problem sets so only the instructional fading policy varies (KC 19.1).",
    },
    {
        "activityId": "AB-Q05A",
        "formId": "Form_A",
        "kcId": "KC1",
        "title": "Separating Feedback Timing from Feedback Richness",
        "stem": (
            "A tutor team compares Immediate Binary Right/Wrong Flags (Condition A) against Delayed Step-by-Step Explanations (Condition B) across 200 randomized students. "
            "When Condition B wins on a post-test, a designer claims 'delaying feedback caused the learning gain.' "
            "Why is that claim unwarranted?"
        ),
        "choices": [
            ("a", "Condition B varied both feedback timing and explanation depth at the same time.", True, "Correct. Varying timing (immediate vs. delayed) and content richness (flag vs. explanation) simultaneously confounds both factors (KC 19.1)."),
            ("b", "Binary right/wrong flags cannot be rendered accurately on mobile web browsers.", False, "Binary flags render reliably everywhere; changing two instructional dimensions at once is the flaw."),
            ("c", "Delayed explanations always lose to immediate flags unless sample size exceeds 500.", False, "Sample size does not cause or cure a two-variable confound between timing and explanation richness."),
            ("d", "Feedback timing can only be studied using eye-tracking lab equipment in person.", False, "Online experiments isolate timing cleanly whenever both arms receive identical explanation text."),
        ],
        "explanation": "To isolate feedback timing (KC 19.1), both arms must deliver the exact same explanation content, differing only in when it appears.",
    },
    {
        "activityId": "AB-Q06A",
        "formId": "Form_A",
        "kcId": "KC2",
        "title": "Distinguishing Assisted Practice Accuracy from Transfer",
        "stem": (
            "Condition A practices SQL joins with immediate bottom-out query hints on every mistake, while Condition B practices with conceptual prompts. "
            "During training, Condition A solves 94% of items within two tries compared to 71% in Condition B. "
            "Why is training-phase accuracy an invalid primary measure of which condition learned more?"
        ),
        "choices": [
            ("a", "Bottom-out hints inflate aided training scores without showing unaided transfer.", True, "Correct. Accuracy while hints are active measures scaffolded performance rather than durable independent competence (KC 19.2)."),
            ("b", "SQL join queries cannot be graded automatically without human rubric scoring.", False, "SQL query results grade objectively; measuring performance while hints remain active is the validity flaw."),
            ("c", "Training accuracy above 90% violates linear regression normality assumptions.", False, "Statistical distribution shape is secondary to conflating hint-assisted performance with unassisted learning."),
            ("d", "Conceptual prompts always confuse beginners and corrupt practice-log timestamps.", False, "Productive struggle often lowers immediate training accuracy while improving later unaided transfer."),
        ],
        "explanation": "Scaffolds that supply answers boost training performance while masking unassisted skill; learning requires an unaided transfer post-test (KC 19.2).",
    },
    {
        "activityId": "AB-Q07A",
        "formId": "Form_A",
        "kcId": "KC2",
        "title": "Subjective Fluency Ratings vs. Objective Skill",
        "stem": (
            "An online statistics study compares polished passive video lectures against active error-diagnosis exercises over 30 minutes. "
            "Afterward, learners rate 'How well did you master confidence intervals today?' from 1 to 7, and video learners rate mastery much higher. "
            "How should the researchers evaluate which lesson actually taught better?"
        ),
        "choices": [
            ("a", "Adopt the passive video, because self-rated mastery closely tracks transfer skill.", False, "Smooth passive lectures routinely inflate illusions of fluency while yielding weaker transfer than active practice."),
            ("b", "Treat the rating as perceived fluency only, and test unaided transfer problems.", True, "Correct. Judgments of learning reflect subjective fluency rather than objective skill; an unaided transfer test is required (KC 19.2)."),
            ("c", "Combine the 1-to-7 confidence rating with page-viewing speed into an index score.", False, "Averaging subjective confidence with browsing speed still omits any direct test of statistical problem solving."),
            ("d", "Convert the 1-to-7 self-ratings into z-scores so both conditions share unit variance.", False, "Rescaling a self-report survey does not turn perceived fluency into an objective transfer measure."),
        ],
        "explanation": "Effortful active learning often lowers subjective fluency ratings while improving actual post-test transfer (KC 19.2).",
    },
    {
        "activityId": "AB-Q08A",
        "formId": "Form_A",
        "kcId": "KC2",
        "title": "Preventing Verbatim Practice-Item Leakage",
        "stem": (
            "A vocabulary study compares Context Paragraphs (Condition A) against Flashcard Drills (Condition B) for 25 minutes on 20 target words. "
            "Condition B's practice flashcards use the exact multiple-choice stems and distractors that later appear verbatim on the final post-test, whereas Condition A reads stories. "
            "What measurement flaw invalidates the post-test?"
        ),
        "choices": [
            ("a", "Condition A has an unfair advantage because reading stories builds reading stamina.", False, "Condition B, not Condition A, receives verbatim exposure to the exact post-test questions."),
            ("b", "Twenty vocabulary words are too few to calculate a percentage score on a post-test.", False, "Twenty items yield clean percentage scores; differential verbatim item leakage into Condition B is the flaw."),
            ("c", "Verbatim overlap lets Condition B score via item recall rather than word transfer.", True, "Correct. Exposing one arm to the exact post-test stems measures rote item memorization rather than transferable word mastery (KC 19.2)."),
            ("d", "Flashcard drills can only be assessed using oral interviews rather than written tests.", False, "Written transfer MCQs work cleanly whenever post-test contexts are unseen by both conditions."),
        ],
        "explanation": "Fair transfer measurement (KC 19.2) requires unseen post-test items that neither condition memorized verbatim during training.",
    },
    {
        "activityId": "AB-Q09A",
        "formId": "Form_A",
        "kcId": "KC2",
        "title": "Eliminating Condition-Specific Jargon on Post-Tests",
        "stem": (
            "Two randomized lessons teach Bayes' theorem for 30 minutes: Condition A labels tree branches 'Pathway Nodes,' while Condition B teaches standard probability formulas without that coined label. "
            "Half of the post-test items ask students to 'compute the Pathway Node ratio.' "
            "Why is this post-test biased?"
        ),
        "choices": [
            ("a", "Probability ratios involve decimals that automated grading scripts cannot score.", False, "Numeric tolerances grade decimals easily; using proprietary terminology from one arm is the bias."),
            ("b", "Using Condition A's coined label penalizes Condition B learners who know the math.", True, "Correct. Proprietary jargon taught only in one arm introduces construct-irrelevant bias against the other arm (KC 19.2)."),
            ("c", "Tree diagrams and algebraic formulas target unrelated domains that cannot share tests.", False, "Both representations teach conditional probability updating and can be tested with neutral domain phrasing."),
            ("d", "Probability post-tests must ask historical trivia before applied calculation items.", False, "Applied calculation items are appropriate when written in standard, neutral domain language."),
        ],
        "explanation": "Common post-tests must use neutral domain terminology accessible to both arms rather than coined labels unique to one condition (KC 19.2).",
    },
    {
        "activityId": "AB-Q10A",
        "formId": "Form_A",
        "kcId": "KC2",
        "title": "Standardizing Closed-Book Rules Across Conditions",
        "stem": (
            "In a 30-minute statistics study, Condition A practices with a digital formula sheet that stays open during the final post-test, whereas Condition B takes the final post-test closed-book without any formula sheet. "
            "Why does this invalidate the outcome comparison?"
        ),
        "choices": [
            ("a", "Digital formula sheets only assist qualitative essays, never numerical statistics.", False, "Formula sheets directly aid equation selection and calculation on statistics post-tests."),
            ("b", "Introductory statistics experiments should never include multi-step calculations.", False, "Multi-step items are valid transfer tasks when testing rules are identical across conditions."),
            ("c", "Closed-book assessments violate open-science data archiving guidelines in education.", False, "Closed-book testing is standard for measuring internalized skill and unrelated to data archiving."),
            ("d", "Leaving an aid open for only Condition A measures assisted lookup vs. unaided skill.", True, "Correct. Allowing test-time scaffolds in only one arm confounds internalized learning with aided lookup (KC 19.2)."),
        ],
        "explanation": "Measuring unassisted transfer fairly (KC 19.2) requires identical closed-book administration rules across both experimental arms.",
    },

    # ==================== FORM B (Post-Quiz Attempt 1: 5 KC1 + 5 KC2) ====================
    {
        "activityId": "AB-Q01B",
        "formId": "Form_B",
        "kcId": "KC1",
        "title": "Unbundling Instructor Differences from Lab Manuals",
        "stem": (
            "A physics department tests a new Inquiry Lab manual against its Traditional Lab manual across randomized sections. "
            "A senior award-winning professor teaches all Inquiry sections in morning slots, while first-year TAs teach all Traditional sections at 8:00 PM. "
            "Which redesign best isolates the effect of the Inquiry Lab manual?"
        ),
        "choices": [
            ("a", "Ask students on an exit survey whether they preferred their instructor or lab manual.", False, "Opinion surveys cannot causally separate completely confounded instructor and time-of-day assignments."),
            ("b", "Have each instructor teach matched time slots balanced across both lab manuals.", True, "Correct. Balancing instructors and schedules across both manuals removes instructor skill and evening-fatigue confounds (KC 19.1)."),
            ("c", "Administer a day-one pre-test so regression models remove 8:00 PM student fatigue.", False, "Day-one pre-tests occur before evening labs start and cannot remove ongoing instructor or schedule confounds."),
            ("d", "Add two more first-year TAs to the 8:00 PM Traditional sections to increase N.", False, "Increasing sample size leaves instructor seniority and evening schedule completely confounded with manual type."),
        ],
        "explanation": "Isolating the curriculum manual (KC 19.1) requires holding instructor assignment and time-of-day constant (balanced) across both arms.",
    },
    {
        "activityId": "AB-Q02B",
        "formId": "Form_B",
        "kcId": "KC1",
        "title": "Isolating Contrasting Cases from Live TA Support",
        "stem": (
            "An accounting study compares studying correct balance sheets only (Condition A, 25 min) against comparing correct and flawed balance sheets (Condition B, 40 min plus a live TA chat widget). "
            "How should the team revise Condition B before launching the experiment?"
        ),
        "choices": [
            ("a", "Remove TA chat and cap both arms at 25 minutes on equal total balance sheets.", True, "Correct. Removing the unshared TA widget and matching study time and case volume isolates the contrasting-case design (KC 19.1)."),
            ("b", "Keep the TA chat in Condition B, because flawed examples require live supervision.", False, "Providing live human tutoring in only one arm confounds example structure with TA assistance."),
            ("c", "Allow Condition A students to email the TA after submitting the final post-test.", False, "Post-test emails happen after measurement and leave the training-phase time and TA confounds intact."),
            ("d", "Instruct Condition B students to use TA chat only during the last 15 minutes.", False, "Even restricted TA chat and 15 extra minutes still confound Condition B with extra time and human help."),
        ],
        "explanation": "Single-variable isolation (KC 19.1) requires equating total study time, example count, and human support across both arms.",
    },
    {
        "activityId": "AB-Q03B",
        "formId": "Form_B",
        "kcId": "KC1",
        "title": "Equating Time-on-Task in Pre-Training Experiments",
        "stem": (
            "Condition A watches a 20-minute cardiopulmonary animation (20 minutes total). "
            "Condition B completes a 10-minute component glossary PLUS watches the 20-minute animation (30 minutes total). "
            "If Condition B scores higher on a transfer test, what rival explanation remains open?"
        ),
        "choices": [
            ("a", "Cardiopulmonary animations only benefit students who already completed anatomy.", False, "Pre-training specifically helps novices, but unequal total study time leaves a dosage rival explanation."),
            ("b", "Ten-minute glossaries cause visual fatigue that artificially lowers Condition B.", False, "Condition B scored higher, not lower; the rival explanation is 50% more total instructional time."),
            ("c", "The gain could come from 50% more total study time (30 vs. 20 minutes) alone.", True, "Correct. Adding 10 extra minutes without matching Condition A's total study duration confounds pre-training with time-on-task (KC 19.1)."),
            ("d", "Random assignment breaks down whenever one condition has two activities.", False, "Randomization at enrollment still works; the confound comes from unequal post-randomization exposure time."),
        ],
        "explanation": "Additive designs (30 vs. 20 min) confound instructional structure with total exposure time; equating total duration isolates pre-training (KC 19.1).",
    },
    {
        "activityId": "AB-Q04B",
        "formId": "Form_B",
        "kcId": "KC1",
        "title": "Controlling Extra Reference Sheets in AI Tutor Trials",
        "stem": (
            "A Python study randomizes novices to Standard Compiler Errors (Arm A) or Socratic AI Hints plus a downloadable Syntax Quick-Reference Guide (Arm B) for 30 minutes. "
            "Why cannot a post-test gain in Arm B be attributed cleanly to Socratic AI Hints?"
        ),
        "choices": [
            ("a", "Python compiler errors vary across operating systems and browser versions.", False, "Web-based sandboxes standardize compiler output; bundling an extra reference guide into Arm B is the flaw."),
            ("b", "Novice programmers ignore reference guides whenever AI chat is on screen.", False, "Researchers cannot assume bundled materials had zero impact without holding them constant across arms."),
            ("c", "Thirty minutes is too brief for learners to encounter syntax errors in Python.", False, "Novices encounter syntax errors immediately; the confound is the unshared Syntax Quick-Reference Guide."),
            ("d", "The unshared Syntax Reference Guide was bundled only into Arm B alongside AI.", True, "Correct. Giving the Syntax Quick-Reference Guide only to Arm B confounds Socratic AI hints with static reference support (KC 19.1)."),
        ],
        "explanation": "Both arms must receive identical reference guides so Socratic AI hinting is the sole manipulated variable (KC 19.1).",
    },
    {
        "activityId": "AB-Q05B",
        "formId": "Form_B",
        "kcId": "KC1",
        "title": "Holding Media Modality Constant Across Worked Examples",
        "stem": (
            "To test whether subgoal labels improve statistics problem solving, Condition A reads plain text steps without subgoal labels, while Condition B watches narrated color-animated videos with subgoal labels for the same 25 minutes. "
            "What confound threatens this design?"
        ),
        "choices": [
            ("a", "Subgoal labels are confounded with audio narration and color animation changes.", True, "Correct. Changing modality (silent text to narrated color animation) alongside subgoal labels confounds which factor drove any effect (KC 19.1)."),
            ("b", "Twenty-five minutes is an odd number that complicates per-minute learning rates.", False, "Any fixed duration is fine when matched across arms; bundling audio and animation with subgoal labels is the flaw."),
            ("c", "Statistics steps cannot be presented in silent text without losing math accuracy.", False, "Both arms can use silent text (or both can use narrated video) so only subgoal labels differ."),
            ("d", "Color animations prevent randomized assignment from balancing prior GPA.", False, "Media format does not affect baseline randomization; it introduces a treatment-phase modality confound."),
        ],
        "explanation": "Isolating subgoal labels (KC 19.1) requires keeping presentation modality (either text in both or narrated video in both) identical across arms.",
    },
    {
        "activityId": "AB-Q06B",
        "formId": "Form_B",
        "kcId": "KC2",
        "title": "Dashboard Click Counts vs. Domain Learning",
        "stem": (
            "A product team randomizes learners to Plain Quiz Feedback (Condition A) vs. Animated Badge Fireworks Feedback (Condition B) for 25 minutes. "
            "Condition B clicks 28% more badge tabs and spends 4 extra minutes admiring trophies, so the team concludes Condition B learned more math. "
            "Why is this conclusion invalid?"
        ),
        "choices": [
            ("a", "Badge clicks and trophy browsing measure UI engagement, not math transfer.", True, "Correct. UI clickstream interaction reflects surface engagement or distraction rather than mastery of math concepts (KC 19.2)."),
            ("b", "Animated badge graphics corrupt relational database timestamps in web apps.", False, "Timestamps log cleanly alongside animations; mistaking UI clicks for domain learning is the construct error."),
            ("c", "A 28% click increase is too small to reach statistical significance online.", False, "Even highly significant click increases do not show whether students learned to solve unseen math problems."),
            ("d", "Gamification studies can only be evaluated with qualitative interviews.", False, "Gamification impacts on learning can and should be tested quantitatively with a common math transfer post-test."),
        ],
        "explanation": "Surface UI clicks and dwell time often reflect distraction; learning claims require an unaided domain transfer post-test (KC 19.2).",
    },
    {
        "activityId": "AB-Q07B",
        "formId": "Form_B",
        "kcId": "KC2",
        "title": "Five-Second Echo Recall vs. Durable Comprehension",
        "stem": (
            "Condition A types highlighted biology definitions verbatim 5 seconds after each slide, while Condition B explains how each mechanism predicts cell behavior. "
            "Condition A scores 96% on those immediate 5-second typing checks, so designers declare Condition A superior for learning. "
            "What is wrong with relying on that 5-second check?"
        ),
        "choices": [
            ("a", "Typing definitions causes hand fatigue that slows down later biology slides.", False, "Condition A scored 96%; the flaw is that 5-second typing measures short-term echo rather than comprehension."),
            ("b", "Recall 5 seconds after viewing reflects working memory, not durable transfer.", True, "Correct. Immediate verbatim repetition captures transient working-memory echo rather than consolidated transfer skill (KC 19.2)."),
            ("c", "Mechanism prediction tasks only work for PhD biologists, never undergraduates.", False, "Generative prediction tasks routinely outperform verbatim copying once measured on unseen transfer post-tests."),
            ("d", "Typed responses cannot be scored reliably because students make minor typos.", False, "Automated scoring handles minor typos easily; measuring 5-second echo instead of transfer is the defect."),
        ],
        "explanation": "Testing verbatim recall seconds after viewing measures short-term rehearsal rather than durable learning or transfer (KC 19.2).",
    },
    {
        "activityId": "AB-Q08B",
        "formId": "Form_B",
        "kcId": "KC2",
        "title": "Balancing Representation Formats on Common Post-Tests",
        "stem": (
            "For 30 minutes, Condition A learns linear functions solely via coordinate graphs while Condition B learns the same functions solely via input-output tables. "
            "To test overall mastery of linear rate-of-change, the post-test contains 10 coordinate-graph items and 0 table or word-problem items. "
            "Why is this post-test unfair?"
        ),
        "choices": [
            ("a", "Coordinate graphs cannot display negative slopes without specialized tools.", False, "Coordinate graphs show negative slopes naturally; testing exclusively in Condition A's practiced format is the bias."),
            ("b", "Ten post-test items are too many to complete after a 30-minute algebra lesson.", False, "Ten items are standard; omitting tables and neutral word problems creates format bias."),
            ("c", "Testing only Condition A's format conflates format familiarity with mastery.", True, "Correct. A fair common post-test balances graphs, tables, and neutral word problems so neither arm wins on surface familiarity alone (KC 19.2)."),
            ("d", "Each condition should take a separate post-test matching only its own format.", False, "Giving different post-tests across arms destroys outcome comparability."),
        ],
        "explanation": "When arms use distinct representations to teach a shared concept, a fair post-test includes balanced and neutral transfer formats (KC 19.2).",
    },
    {
        "activityId": "AB-Q09B",
        "formId": "Form_B",
        "kcId": "KC2",
        "title": "Avoiding Off-Target Ceiling Assessments",
        "stem": (
            "Graduate data-science students are randomized to two 30-minute causal-inference lessons. "
            "However, the team reuses a basic middle-school mean/median quiz as the post-test, and both conditions average 99%. "
            "Why can this post-test not evaluate which lesson taught causal inference better?"
        ),
        "choices": [
            ("a", "Graduate students never learn from structured 30-minute online modules.", False, "Graduate learners benefit when assessments align with the taught causal-inference skills."),
            ("b", "High scores prove both modules achieved complete causal-inference mastery.", False, "Scoring 99% on basic arithmetic says nothing about mastery of causal-inference concepts."),
            ("c", "Mean and median problems require essay rubrics to separate advanced learners.", False, "Re-grading middle-school arithmetic still fails to measure causal inference."),
            ("d", "An off-target, trivial quiz misses the taught skills and hits a 99% ceiling.", True, "Correct. The post-test fails both construct alignment (arithmetic vs. causal inference) and sensitivity due to ceiling compression (KC 19.2)."),
        ],
        "explanation": "Valid transfer tests must align directly with target objectives at an appropriate difficulty free from trivial ceiling effects (KC 19.2).",
    },
    {
        "activityId": "AB-Q10B",
        "formId": "Form_B",
        "kcId": "KC2",
        "title": "Individual Mastery vs. Collaborative Post-Testing",
        "stem": (
            "After 30 minutes of randomized Individual vs. Small-Group chemistry practice on identical problems, Individual learners take the final post-test alone while Small-Group learners submit one shared group post-test per table. "
            "What flaw invalidates comparing those post-test scores?"
        ),
        "choices": [
            ("a", "Group post-tests reflect strongest-member help rather than individual transfer.", True, "Correct. Submitting a shared test allows one strong peer to answer for the table, masking what each learner can do unaided (KC 19.2)."),
            ("b", "Chemistry stoichiometry problems have multiple valid rounding conventions.", False, "Standard rounding rules apply equally to everyone; unequal group vs. individual test administration is the flaw."),
            ("c", "Small-group tables talk loudly and distract students in separate rooms.", False, "Even in isolated rooms, a shared group test fails to measure individual unassisted competence."),
            ("d", "Thirty minutes of chemistry practice is too long for randomized group work.", False, "Thirty minutes is standard; testing one arm in groups and the other individually invalidates the outcome."),
        ],
        "explanation": "Even when training involves peer collaboration, transfer learning must be assessed individually and unaided across all arms (KC 19.2).",
    },
]
