"""
12 isomorphic two-flaw A/B experimental design & debugging scenarios (P01..P12) for Study AI 01
(05-823 Module 19 + 05-738 Module 11).

Enforces the Global KLI Fixed-Time KC Scope & Zero-Breadth-Confound Law:
- Targets EXACTLY 2 pure, homogeneous Knowledge Components (KC1 and KC2) for the 20:00 arena.
- 100% of assessed KCs ({KC1, KC2}) are practiced starting in Scenario 1 (P01).
- Scenarios P02..P12 introduce ZERO new KCs; every scenario embeds 1 KC1 flaw (variable isolation /
  study-exposure control) + 1 KC2 flaw (unassisted, fair transfer measurement) across varied domains,
  so learners who invest deeper Socratic deliberation per KC are never disadvantaged against learners
  who complete more scenarios.
"""

OBJECTIVES = {
    "OBJ_ROOT": {
        "id": "OBJ_ROOT",
        "code": "M19",
        "title": "M19: Design and debug controlled online A/B learning experiments",
        "parentId": None,
    },
    "KC1": {
        "id": "KC1",
        "code": "19.1",
        "title": "19.1: Isolate a single manipulated variable and equate study exposure",
        "parentId": "OBJ_ROOT",
    },
    "KC2": {
        "id": "KC2",
        "code": "19.2",
        "title": "19.2: Measure unassisted learning transfer on fair unseen tasks",
        "parentId": "OBJ_ROOT",
    },
}

SCENARIOS = [
    {
        "activityId": "P01",
        "title": "Scenario 1: Fraction Worked Examples Trial",
        "domainBadge": "K-12 Math Tutor",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "An edtech team wants to test whether adding step-by-step worked examples improves fraction division learning. "
            "200 learners are randomly assigned to two conditions. Condition A completes silent text-based fraction problem sets for 25 minutes. "
            "Condition B studies narrated animated worked examples paired with problem sets for 45 minutes. "
            "Immediately afterward, both groups rate on a 1 to 5 scale how clearly they understood fraction division, and Condition B scores higher."
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Bundled modality and study-time confound",
                "requiredConcept": "Condition B changes audio narration, animation, and total study time (45 vs 25 minutes) alongside worked examples, confounding the manipulation.",
                "detectionKeywords": ["time", "45", "25", "minute", "narrat", "animat", "audio", "confound", "multiple variable", "more than one", "bundle"],
                "socraticQuestion": "Compare Condition A and Condition B side by side: besides worked examples, what other features or time differences changed at the same time?",
                "conciseDiagnosis": "Condition B bundles audio narration, animation, and 20 extra minutes of study time (45 vs. 25 min) with worked examples, confounding the manipulation.",
            },
            {
                "kcId": "KC2",
                "flawName": "Perceived fluency survey instead of unaided transfer test",
                "requiredConcept": "A 1-5 self-reported clarity rating measures perceived understanding (feeling of learning), not actual unaided fraction-division transfer.",
                "detectionKeywords": ["survey", "self-report", "clarity", "rating", "feeling", "perceiv", "actual learning", "post-test", "posttest", "solve", "transfer", "unaided"],
                "socraticQuestion": "Look at how the outcome was measured at the end: does a 1-to-5 clarity rating prove learners can actually solve new fraction-division problems unaided?",
                "conciseDiagnosis": "A 1-to-5 clarity rating captures subjective feeling of learning rather than objective skill; both arms need the same unaided fraction-division post-test.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Experimental Redesign (Scenario 1)",
            "flaw1Fix": "Isolate Worked Examples (KC 19.1): Keep silent text presentation and a fixed 30-minute time budget identical in both conditions, varying only problem-only practice vs. alternating worked examples and problems.",
            "flaw2Fix": "Measure Unassisted Transfer (KC 19.2): Replace the 1-to-5 clarity survey as the primary endpoint with a common, closed-book post-test of unseen fraction-division problems.",
            "cleanDesignProtocol": "Randomly assign 200 learners to 30 minutes of silent text problem sets vs. 30 minutes of silent text worked-example/problem pairs, then score both groups individually on the same unseen fraction-division post-test.",
        },
    },
    {
        "activityId": "P02",
        "title": "Scenario 2: Peer Dialogue vs. Solo Language Practice",
        "domainBadge": "Adult Language App",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A team tests whether peer dialogue improves Spanish subjunctive mastery compared to solo practice across 180 randomized learners. "
            "Solo learners practice for 20 minutes without reference notes, while Paired Dialogue learners practice for 40 minutes and also receive an instructor-annotated grammar cheat sheet. "
            "At the end of the session, Solo learners take the final grammar test individually, whereas Paired learners complete the final grammar test together with their partner."
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Unequal study duration and bundled grammar cheat sheet",
                "requiredConcept": "Paired learners receive double the practice time (40 vs 20 minutes) plus an annotated grammar cheat sheet that Solo learners do not get.",
                "detectionKeywords": ["40", "20", "minute", "time", "cheat sheet", "cheatsheet", "note", "extra", "bundle", "confound"],
                "socraticQuestion": "Compare the resources and study duration given to Solo vs. Paired learners during training: what changed besides working solo vs. in pairs?",
                "conciseDiagnosis": "Paired learners received twice the study time (40 vs. 20 min) and an extra grammar cheat sheet, confounding peer dialogue with time and reference support.",
            },
            {
                "kcId": "KC2",
                "flawName": "Collaborative vs. individual post-test administration",
                "requiredConcept": "Testing Paired learners together with their partner measures assisted joint performance rather than what each individual learned unaided.",
                "detectionKeywords": ["individual", "alone", "partner", "together", "pair", "same test", "collaborat", "unaided", "independent"],
                "socraticQuestion": "Look at how the final grammar test is taken: if Paired learners answer together while Solo learners answer alone, does that measure individual unaided mastery fairly?",
                "conciseDiagnosis": "Allowing partners to take the post-test together conflates partner help with individual learning; every learner must take the unseen post-test alone.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Experimental Redesign (Scenario 2)",
            "flaw1Fix": "Equate Time & Materials (KC 19.1): Give both Solo and Paired conditions the exact same 30-minute time cap and identical prompt materials (with or without the cheat sheet in both).",
            "flaw2Fix": "Standardized Individual Post-Test (KC 19.2): Administer the same unseen Spanish subjunctive post-test to every participant working independently without partner assistance.",
            "cleanDesignProtocol": "Randomly assign learners to 30 minutes of Solo vs. Paired practice on identical materials, then test every learner individually and closed-book on unseen subjunctive items.",
        },
    },
    {
        "activityId": "P03",
        "title": "Scenario 3: Clinical ECG Interpretation Tutor",
        "domainBadge": "Medical Training",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A medical school compares its Legacy ECG Tutor against a Redesigned ECG Tutor with 120 nursing students randomly assigned 1:1. "
            "The Redesigned Tutor introduces a zoomable high-contrast waveform viewer AND adds expert diagnostic error explanations after every practice strip. "
            "Logs show students in the Redesigned Tutor click 40% fewer buttons per strip and rate interface usability 4.7/5 vs. 3.2/5, so the school concludes it improved diagnostic learning."
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "UI viewer redesign bundled with diagnostic error explanations",
                "requiredConcept": "Changing both the zoomable waveform viewer and adding diagnostic error explanations prevents isolating whether UI display or pedagogical feedback caused any effect.",
                "detectionKeywords": ["zoom", "ui", "interface", "viewer", "diagnostic", "explanation", "feedback", "both", "two", "confound", "bundle"],
                "socraticQuestion": "What two distinct changes were bundled together inside the Redesigned Tutor compared to the Legacy Tutor?",
                "conciseDiagnosis": "The redesign simultaneously upgrades the waveform viewer UI and adds diagnostic error explanations, confounding visual interface changes with instructional feedback.",
            },
            {
                "kcId": "KC2",
                "flawName": "Button-click efficiency and usability rating used instead of diagnostic transfer",
                "requiredConcept": "Fewer UI clicks and higher 1-5 usability ratings measure interface convenience, not whether students can accurately diagnose unseen ECG strips unaided.",
                "detectionKeywords": ["click", "usability", "ux", "learnability", "4.7", "satisfaction", "diagnos", "accuracy", "post-test", "unseen", "transfer"],
                "socraticQuestion": "Do fewer button clicks and a 4.7/5 usability score prove that students learned to diagnose novel ECG arrhythmias accurately on their own?",
                "conciseDiagnosis": "Click counts and usability ratings measure UX convenience rather than clinical mastery; both groups must be tested unaided on unseen ECG arrhythmia strips.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Experimental Redesign (Scenario 3)",
            "flaw1Fix": "Isolate Diagnostic Explanations (KC 19.1): Use the exact same zoomable waveform viewer and session time in both arms, varying only correctness-only vs. diagnostic error explanations.",
            "flaw2Fix": "Measure Unseen Diagnostic Accuracy (KC 19.2): Score both arms on a closed-book post-test of novel ECG strips with all tutor feedback turned off.",
            "cleanDesignProtocol": "Randomly assign students to identical zoomable ECG viewers with vs. without diagnostic error explanations, then measure unaided diagnostic accuracy on unseen ECG cases.",
        },
    },
    {
        "activityId": "P04",
        "title": "Scenario 4: AI Hint Sidebar in SQL Query Practice",
        "domainBadge": "CS Database Course",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A database course randomly assigns 240 beginners to Control (compiler error messages only) or Treatment (an on-demand AI Hint sidebar PLUS 6 worked SQL schema templates). "
            "During practice, Treatment students can click the AI Hint sidebar to reveal the exact SQL query solution, achieving 95% practice completion accuracy vs. 68% in Control. "
            "Based on that 95% vs. 68% practice-phase gap, the team concludes the AI Hint sidebar built superior SQL mastery."
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Six worked SQL schema templates bundled only into Treatment",
                "requiredConcept": "Providing 6 worked SQL schema templates only in Treatment confounds the AI Hint sidebar with extra static worked examples.",
                "detectionKeywords": ["template", "schema", "6", "six", "worked", "extra", "plus", "bundle", "confound", "both"],
                "socraticQuestion": "Look at what Treatment received besides the AI Hint sidebar: could those 6 worked SQL schema templates explain differences between the groups?",
                "conciseDiagnosis": "Bundling 6 worked SQL schema templates exclusively into Treatment confounds AI hints with extra static reference examples.",
            },
            {
                "kcId": "KC2",
                "flawName": "Measuring hint-assisted practice accuracy instead of unaided transfer",
                "requiredConcept": "95% accuracy while bottom-out solution hints are active measures assisted copying/performance, not whether learners can write new SQL queries unaided.",
                "detectionKeywords": ["practice", "95%", "assisted", "hint", "reveal", "exact", "while", "unaided", "post-test", "without", "transfer"],
                "socraticQuestion": "Why does 95% accuracy while learners can click to reveal the exact SQL solution fail to prove they learned to write SQL queries on their own?",
                "conciseDiagnosis": "Practice accuracy while solution-revealing hints are active measures assisted performance rather than learning; both arms need an unassisted SQL post-test.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Experimental Redesign (Scenario 4)",
            "flaw1Fix": "Hold Base Templates Constant (KC 19.1): Give both Control and Treatment the exact same SQL schema reference materials and practice duration so only the AI Hint sidebar varies.",
            "flaw2Fix": "Administer an Unassisted SQL Post-Test (KC 19.2): Evaluate both groups on unseen SQL join/aggregation problems with all AI hints and templates disabled.",
            "cleanDesignProtocol": "Randomly assign learners to matched base materials and fixed practice time with vs. without the AI Hint sidebar, then score unaided query accuracy on unseen database problems.",
        },
    },
    {
        "activityId": "P05",
        "title": "Scenario 5: Contrasting Cases in Physics Free-Body Diagrams",
        "domainBadge": "Introductory Physics",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A physics team tests Standard Worked Examples (Condition A) against Side-by-Side Contrasting Cases (Condition B) across 160 randomized undergraduates. "
            "Condition A studies solo for 25 minutes, whereas Condition B studies for 25 minutes with a live graduate TA answering questions in chat and coins the custom term 'Force-Pair Traps.' "
            "On the final post-test, half the items ask students to 'identify the Force-Pair Trap in the diagram,' and Condition B scores higher."
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Live graduate TA chat bundled only into Condition B",
                "requiredConcept": "Adding live TA Q&A support only to Condition B confounds contrasting cases with human tutoring.",
                "detectionKeywords": ["ta", "graduate", "chat", "live", "human", "question", "bundle", "confound", "only", "solo"],
                "socraticQuestion": "Check the human support available during the 25-minute lesson: what resource did Condition B get that Condition A did not?",
                "conciseDiagnosis": "Giving Condition B a live graduate TA in chat confounds contrasting-case design with human tutoring support.",
            },
            {
                "kcId": "KC2",
                "flawName": "Condition-specific coined jargon ('Force-Pair Trap') biasing the post-test",
                "requiredConcept": "Using proprietary terminology taught only in Condition B ('Force-Pair Trap') penalizes Condition A learners even if they understand the underlying physics.",
                "detectionKeywords": ["jargon", "term", "force-pair trap", "coined", "vocab", "wording", "neutral", "unfair", "bias", "only in condition b"],
                "socraticQuestion": "Look at the phrasing on the post-test: how does asking for a 'Force-Pair Trap' disadvantage Condition A students who never saw that coined label?",
                "conciseDiagnosis": "Using Condition B's proprietary label ('Force-Pair Trap') on the post-test introduces jargon bias; post-test stems must use neutral physics language fair to both arms.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Experimental Redesign (Scenario 5)",
            "flaw1Fix": "Remove Unshared TA Support (KC 19.1): Run both conditions as self-paced 25-minute lessons without live TA chat so only Standard vs. Contrasting example structure varies.",
            "flaw2Fix": "Neutral Unseen Physics Transfer Items (KC 19.2): Phrase all post-test items in standard physics terminology (net force and Newton's third law) unseen by either group.",
            "cleanDesignProtocol": "Randomly assign students to 25-minute solo Standard Examples vs. Contrasting Cases, then test both arms on neutral, unseen free-body diagram transfer problems.",
        },
    },
    {
        "activityId": "P06",
        "title": "Scenario 6: Vocabulary Flashcards vs. Context Stories",
        "domainBadge": "Academic English",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "Researchers randomly assign 200 ESL learners to Context-Story Reading (Condition A, 15 minutes, 1 exposure per word) or Digital Flashcard Drill (Condition B, 35 minutes, 4 exposures per word). "
            "During practice, Condition B drills the exact 20 multiple-choice stems and distractors that later appear verbatim on the final vocabulary post-test, whereas Condition A reads narrative paragraphs."
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Unequal study time (35 vs. 15 min) and word exposure count (4x vs. 1x)",
                "requiredConcept": "Condition B receives more than double the study duration (35 vs 15 minutes) and quadruple the repetitions alongside the flashcard format.",
                "detectionKeywords": ["35", "15", "minute", "time", "4 exposure", "1 exposure", "repetit", "more", "confound", "equat"],
                "socraticQuestion": "Compare study duration and repetitions in Condition A vs. Condition B: did only the instructional format change, or did dosage change too?",
                "conciseDiagnosis": "Condition B confounds flashcard format with 35 vs. 15 minutes of study time and 4x vs. 1x word exposures.",
            },
            {
                "kcId": "KC2",
                "flawName": "Verbatim post-test item leakage into Condition B practice",
                "requiredConcept": "Practicing the exact post-test stems and distractors lets Condition B score high via rote item memorization rather than transferable word comprehension.",
                "detectionKeywords": ["exact", "verbatim", "memoriz", "rote", "leak", "teach to the test", "same item", "novel", "unseen", "new"],
                "socraticQuestion": "If Condition B practiced the exact multiple-choice questions that appear verbatim on the post-test, does a higher score reflect vocabulary transfer or item memorization?",
                "conciseDiagnosis": "Reusing Condition B's verbatim flashcards as the post-test measures rote item recall rather than vocabulary mastery; the post-test must use brand-new contexts.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Experimental Redesign (Scenario 6)",
            "flaw1Fix": "Equate Time & Exposures (KC 19.1): Match both Context-Story and Flashcard arms to a fixed 25-minute session with an equal number of encounters per target word.",
            "flaw2Fix": "Unseen Transfer Assessment (KC 19.2): Evaluate both arms on novel sentence-completion and inference items that neither arm saw during training.",
            "cleanDesignProtocol": "Randomly assign learners to 25-minute exposure-matched Story vs. Flashcard practice, then test both arms closed-book on novel vocabulary transfer items.",
        },
    },
    {
        "activityId": "P07",
        "title": "Scenario 7: Gamified Phishing Detection Training",
        "domainBadge": "Workplace Security",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "An enterprise security team tests whether adding a points leaderboard improves employees' ability to spot spear-phishing emails across 400 randomized staff. "
            "Standard Training reviews 10 sample emails solo in 15 minutes, while Gamified Training includes a leaderboard, live peer Slack discussion, and 25 sample emails over 35 minutes. "
            "At the end, both groups answer a 5-item survey asking 'How confident do you feel about spotting suspicious emails this quarter?'"
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Leaderboard bundled with peer Slack chat, 2.5x emails, and extra time",
                "requiredConcept": "Gamified Training adds peer chat, 25 vs 10 practice emails, and 35 vs 15 minutes alongside the leaderboard, confounding the manipulation.",
                "detectionKeywords": ["25", "10", "35", "15", "slack", "peer", "chat", "more email", "time", "bundle", "confound"],
                "socraticQuestion": "If Gamified Training wins, how could you tell whether the leaderboard, the Slack chat, or practicing 25 vs. 10 emails over 35 minutes caused the difference?",
                "conciseDiagnosis": "Gamified Training bundles the leaderboard with peer Slack chat, 2.5x more emails (25 vs. 10), and 20 extra minutes, confounding the leaderboard effect.",
            },
            {
                "kcId": "KC2",
                "flawName": "Self-reported confidence survey instead of phishing classification test",
                "requiredConcept": "Self-reported confidence measures perceived readiness rather than actual accuracy discriminating unseen phishing vs. legitimate emails.",
                "detectionKeywords": ["confiden", "survey", "feel", "self-report", "detect", "spot", "classify", "accuracy", "unseen", "actual", "post-test"],
                "socraticQuestion": "Does feeling 'confident' on a survey prove an employee can accurately distinguish a deceptive spear-phishing email from a legitimate work email?",
                "conciseDiagnosis": "A confidence survey captures subjective perception rather than detection skill; both groups need an unaided classification test on unseen phishing and legitimate emails.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Experimental Redesign (Scenario 7)",
            "flaw1Fix": "Isolate the Leaderboard (KC 19.1): Keep solo workflow, 20-minute duration, and the exact same 15 practice emails in both arms, varying only leaderboard presence.",
            "flaw2Fix": "Objective Email Classification Test (KC 19.2): Measure hit rate and false-alarm rate on an unseen set of 12 legitimate and spear-phishing emails without hints.",
            "cleanDesignProtocol": "Randomly assign staff to 15 identical solo training emails (20 min) with vs. without a leaderboard, then test unaided classification accuracy on unseen emails.",
        },
    },
    {
        "activityId": "P08",
        "title": "Scenario 8: Recursion Debugging Guidance Study",
        "domainBadge": "CS2 Programming",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "To compare Direct Explanations (Condition A) vs. Socratic Prompts (Condition B) in recursion across 150 randomized CS students, Condition A practices on simple 4-line factorial functions while Condition B practices on complex 28-line mutual-recursion tree traversals. "
            "After 30 minutes, both groups rate 'How enjoyable and smooth was your tutoring session?' from 1 to 7, and Condition A scores much higher."
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Guidance style confounded with unequal practice-problem complexity",
                "requiredConcept": "Giving 4-line factorial tasks to Condition A and 28-line mutual-recursion trees to Condition B confounds tutoring style with task difficulty.",
                "detectionKeywords": ["4-line", "28-line", "complex", "difficult", "harder", "easier", "different problem", "same problem", "factorial", "tree", "confound"],
                "socraticQuestion": "Compare the recursion problems assigned to Condition A vs. Condition B: were both tutoring styles tested on equally complex tasks?",
                "conciseDiagnosis": "Assigning easy 4-line functions to Condition A and hard 28-line tree traversals to Condition B confounds guidance style with problem complexity.",
            },
            {
                "kcId": "KC2",
                "flawName": "Session enjoyment/smoothness rating instead of recursion transfer test",
                "requiredConcept": "Enjoyment and perceived smoothness reflect affective comfort (especially on easier tasks) rather than unaided recursion debugging mastery.",
                "detectionKeywords": ["enjoy", "smooth", "rating", "1 to 7", "survey", "feel", "satisfaction", "post-test", "debug", "transfer", "unaided"],
                "socraticQuestion": "Why is a 1-to-7 'enjoyable and smooth' rating a misleading measure of which tutoring style taught recursion debugging better?",
                "conciseDiagnosis": "Enjoyment and smoothness ratings capture affective comfort rather than skill; both arms must complete the same unaided recursion debugging post-test.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Experimental Redesign (Scenario 8)",
            "flaw1Fix": "Match Practice Tasks & Time (KC 19.1): Give both Direct Explanation and Socratic arms the exact same sequence of recursion functions and a 30-minute cap.",
            "flaw2Fix": "Unseen Recursion Debugging Post-Test (KC 19.2): Evaluate both arms unaided on novel buggy recursive functions, treating enjoyment ratings only as secondary UX data.",
            "cleanDesignProtocol": "Randomly assign students to identical recursion problems for 30 minutes under Direct vs. Socratic guidance, then score unaided bug fixes on unseen recursive code.",
        },
    },
    {
        "activityId": "P09",
        "title": "Scenario 9: Pre-Training Glossary in Cellular Biology",
        "domainBadge": "Introductory Biology",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "Researchers test Mayer's pre-training principle across 180 randomized biology students. "
            "Condition A watches a 20-minute cellular respiration animation once (20 minutes total). "
            "Condition B completes a 15-minute interactive organelle glossary PLUS watches the 20-minute animation PLUS keeps the glossary open during the final post-test (while Condition A takes the post-test closed-book)."
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "35 minutes vs. 20 minutes unequal total instructional time",
                "requiredConcept": "Adding a 15-minute glossary on top of the 20-minute animation gives Condition B 75% more total study time (35 vs 20 min), confounding pre-training sequence with study duration.",
                "detectionKeywords": ["35", "20", "15", "minute", "total time", "longer", "more time", "duration", "exposure", "equat", "confound"],
                "socraticQuestion": "Compare total instructional minutes in Condition A (20 min) vs. Condition B (35 min): could sheer extra study time explain a higher score?",
                "conciseDiagnosis": "Condition B receives 35 total study minutes vs. 20 minutes in Condition A, confounding pre-training structure with 75% extra time-on-task.",
            },
            {
                "kcId": "KC2",
                "flawName": "Unequal open-glossary aid allowed during Condition B's post-test",
                "requiredConcept": "Allowing Condition B to keep the glossary open during the post-test while testing Condition A closed-book measures aided lookup vs. unaided memory/transfer.",
                "detectionKeywords": ["open", "during the final", "closed-book", "glossary", "aid", "unequal", "unassisted", "unaided", "lookup", "post-test"],
                "socraticQuestion": "Check the rules during the final post-test itself: is it fair if Condition B keeps the glossary open while Condition A tests closed-book?",
                "conciseDiagnosis": "Leaving the glossary open during the post-test for only Condition B confounds internalized learning with test-time lookup; both arms must test closed-book.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Experimental Redesign (Scenario 9)",
            "flaw1Fix": "Equate Total Study Time (KC 19.1): Give both arms 30 minutes total (e.g., 10-min glossary BEFORE 20-min animation vs. 20-min animation followed by 10-min review of the same terms).",
            "flaw2Fix": "Identical Closed-Book Transfer Test (KC 19.2): Close all glossaries and notes for both arms and administer the same unseen cellular-respiration mechanism problems.",
            "cleanDesignProtocol": "Randomly assign learners to 30-minute time-equated Pre-Training vs. Post-Review conditions, then test both arms closed-book on novel respiration transfer questions.",
        },
    },
    {
        "activityId": "P10",
        "title": "Scenario 10: AI Fact-Checking Literacy Module",
        "domainBadge": "Higher-Ed Media Literacy",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "A university randomizes 220 students to Passive Slide Reading (Arm A, 20 minutes) or Interactive Claim-Checking Practice with an expert-curated source-evaluation checklist and 35 minutes of study time (Arm B). "
            "On the final test, both arms write a short opinion paragraph on whether AI is good for society, graded solely on spelling, punctuation, and essay length."
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Active practice confounded with expert checklist and 35 vs. 20 min study time",
                "requiredConcept": "Arm B changes three things at once: interactive practice, an expert checklist absent from Arm A, and 15 extra minutes of study time (35 vs 20 min).",
                "detectionKeywords": ["35", "20", "minute", "time", "checklist", "curated", "extra", "bundle", "three", "confound"],
                "socraticQuestion": "Look at Arm B vs. Arm A: besides interactive practice vs. passive reading, what extra tool and time difference were bundled into Arm B?",
                "conciseDiagnosis": "Arm B bundles interactive practice with an unshared expert checklist and 15 extra minutes of study time (35 vs. 20 min), confounding the contrast.",
            },
            {
                "kcId": "KC2",
                "flawName": "Post-test grades spelling and length on an opinion prompt instead of claim verification",
                "requiredConcept": "Grading an opinion essay on spelling and length fails to measure the taught skill of verifying AI claims against primary sources.",
                "detectionKeywords": ["spelling", "punctuation", "length", "opinion", "align", "verify", "fact", "source", "claim", "target skill", "construct"],
                "socraticQuestion": "Does grading an opinion paragraph on spelling and word count measure whether students learned to verify AI claims against primary sources?",
                "conciseDiagnosis": "Grading an opinion prompt on spelling and length misses the target verification skill; the post-test must score accuracy verifying unseen AI claims against source tables.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Experimental Redesign (Scenario 10)",
            "flaw1Fix": "Equate Time & Checklist Content (KC 19.1): Include the exact same source-evaluation criteria and a 25-minute cap in both Passive Reading and Interactive Practice arms.",
            "flaw2Fix": "Aligned Source-Verification Post-Test (KC 19.2): Test both arms blind and unaided on unseen AI-generated passages paired with primary source tables.",
            "cleanDesignProtocol": "Randomly assign students to 25-minute content-matched Passive vs. Interactive lessons, then score accuracy detecting unsupported claims on unseen passages.",
        },
    },
    {
        "activityId": "P11",
        "title": "Scenario 11: Interactive Simulation in Stoichiometry",
        "domainBadge": "College Chemistry",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "Chemists compare Static Textbook Diagrams (Condition A) against an Interactive Molecule Simulation (Condition B) across 160 randomized students for 30 minutes. "
            "Condition B's simulation also pops up step-by-step limiting-reagent hints whenever a student hesitates, while Condition A gets zero hints. "
            "Because Condition B finishes the training worksheet faster (14 min vs. 26 min) while hints auto-highlight the limiting reagent, the team concludes the 3D simulation produced deeper stoichiometry learning."
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Interactive visual simulation bundled with adaptive limiting-reagent hints",
                "requiredConcept": "Adding step-by-step hesitation hints only in Condition B confounds interactive molecule visuals with just-in-time scaffolding.",
                "detectionKeywords": ["hint", "pop up", "hesitat", "limiting-reagent", "zero hint", "no hint", "bundle", "confound", "scaffold"],
                "socraticQuestion": "Look closely at Condition B's software: besides interactive molecule visuals, what instructional support popped up only for Condition B?",
                "conciseDiagnosis": "Condition B bundles interactive visuals with automatic limiting-reagent hints absent from Condition A, confounding visual interactivity with hint scaffolding.",
            },
            {
                "kcId": "KC2",
                "flawName": "Worksheet completion speed under active hints mistaken for durable transfer",
                "requiredConcept": "Finishing a training worksheet faster while hints auto-highlight answers reflects scaffolded task speed, not independent stoichiometry mastery.",
                "detectionKeywords": ["faster", "14 min", "speed", "auto-highlight", "assisted", "worksheet", "while", "unaided", "post-test", "transfer"],
                "socraticQuestion": "Does finishing the training worksheet faster while hints auto-highlight the limiting reagent prove students can solve new stoichiometry problems unaided?",
                "conciseDiagnosis": "Faster worksheet completion while hints auto-highlight answers measures assisted speed rather than learning; both arms need an unaided stoichiometry post-test.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Experimental Redesign (Scenario 11)",
            "flaw1Fix": "Match Hint Policy & Exposure (KC 19.1): Keep hint rules and 30-minute study time identical across both Static Diagram and Interactive Simulation conditions.",
            "flaw2Fix": "Unassisted Stoichiometry Transfer Test (KC 19.2): Administer an unseen, closed-book limiting-reagent calculation post-test with all hints and simulations turned off.",
            "cleanDesignProtocol": "Randomly assign students to 30-minute hint-matched Static Diagrams vs. Interactive Simulation, then score unaided accuracy on unseen stoichiometry word problems.",
        },
    },
    {
        "activityId": "P12",
        "title": "Scenario 12: Error-Analysis Prompts in Financial Accounting",
        "domainBadge": "Business School",
        "objectiveIds": ["KC1", "KC2"],
        "stem": (
            "An accounting team randomizes 190 MBA students to study Correct Balance Sheets Only (Arm A, 20 minutes) or Correct + Flawed Balance Sheets with Error-Explanation Prompts and a downloadable video walkthrough by the course head (Arm B, 40 minutes). "
            "Immediately after the last slide, students are asked to type back the 1-sentence textbook definition of 'retained earnings' shown 10 seconds earlier, and both arms score 94%."
        ),
        "rubricCriteria": [
            {
                "kcId": "KC1",
                "flawName": "Error prompts bundled with downloadable instructor video and double study time",
                "requiredConcept": "Arm B adds a downloadable instructor video walkthrough and doubles study time (40 vs 20 minutes) alongside flawed examples and error prompts.",
                "detectionKeywords": ["video", "walkthrough", "40", "20", "minute", "double", "time", "download", "bundle", "confound"],
                "socraticQuestion": "Check everything that changed between Arm A and Arm B: besides flawed balance sheets with error prompts, what extra media and time did Arm B receive?",
                "conciseDiagnosis": "Arm B bundles error-explanation prompts with an instructor video walkthrough and double the study time (40 vs. 20 min), confounding the manipulation.",
            },
            {
                "kcId": "KC2",
                "flawName": "10-second verbatim definition recall ceiling instead of balance-sheet transfer",
                "requiredConcept": "Recalling a 1-sentence definition 10 seconds after viewing tests short-term echo (creating a 94% ceiling) rather than transferable balance-sheet auditing skill.",
                "detectionKeywords": ["10 second", "definition", "verbatim", "recall", "short-term", "working memory", "94%", "ceiling", "transfer", "novel", "audit", "post-test"],
                "socraticQuestion": "Why does typing back a 1-sentence definition seen 10 seconds ago (where everyone scores 94%) fail to measure transferable balance-sheet auditing skill?",
                "conciseDiagnosis": "Typing a definition 10 seconds later measures working-memory echo at a 94% ceiling rather than transfer; test both arms unaided on unseen balance-sheet cases.",
            },
        ],
        "workedRedesign": {
            "summaryTitle": "Worked Experimental Redesign (Scenario 12)",
            "flaw1Fix": "Equate Time, Case Count & Format (KC 19.1): Give both arms 30 minutes of text-only study on the same total number of balance sheets (all correct vs. half correct / half flawed).",
            "flaw2Fix": "Unseen Balance-Sheet Transfer Test (KC 19.2): Replace the 10-second definition check with a closed-book post-test requiring learners to audit and repair unseen balance sheets.",
            "cleanDesignProtocol": "Randomly assign MBA students to 30-minute text-only Correct-Only vs. Correct+Flawed balance sheets, then score unaided error detection and repair on unseen cases.",
        },
    },
]
