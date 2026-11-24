# Learner Control, Choice Architecture, and Active vs. Passive Emphasis: Literature Review & Study Design Synthesis

> [!IMPORTANT]
> **Core Theoretical Positioning of Your Study:** Classic "Doer Effect" experiments typically compare *mandatory* practice against *mandatory* passive study, or analyze correlational choices in open courses. Classic learner-control experiments typically compare *program control* against *unguided learner control* over how much practice to do. Your **Active Emphasis vs. Passive Emphasis** design occupies a high-leverage intersection: **informational equivalence** (every learner has access to all 3 topic videos and all 3 topic activity sets—"as many as six things") paired with **asymmetric default navigation and visual salience** (choice architecture).

---

## 1. Taxonomy & Meta-Analytic Consensus on Learner Control

In [E-Learning_Chapter_15_Who’s_in_Control.pdf](https://drive.google.com/file/d/1KxUSHA2XSiXBmeSDSOaAxHItrP5Y9CIU/view?usp=drivesdk), **Clark & Mayer (2016)** classify learner control into three distinct dimensions—**content sequencing** (topic/screen order), **pacing** (rate of progression via `Next`/`Previous` and video pause/replay), and **access to learning support** (choosing or bypassing examples, explanations, or practice exercises)—and warn that treating "learner control" as a single undifferentiated construct obscures opposite effects across dimensions.

Across four decades of empirical research and six major meta-analyses, unguided learner control over instructional activities yields **near-zero or slightly negative average effects** on achievement compared with structured program control:

| Review / Meta-Analysis | Scope | Overall Achievement Effect | Critical Moderator Findings |
| :--- | :--- | :--- | :--- |
| **Niemiec, Sikorski, & Walberg (1996)** (*J. Ed. Computing Research*) | $k = 24$ CAI studies | Moderate **negative** effect | Learners frequently terminated practice prematurely or skipped core instructional events. |
| **Kraiger & Jerden (2007)** (*Wherefore Art Thou, Learner Control?*) | $k = 30$ adult studies ($N = 2,655$) | $d = 0.19$ overall | **Pace control** helped ($d = 0.34$), whereas **content/pedagogical control** was null-to-negative ($d = -0.03$). |
| **Scheiter & Gerjets (2007)** (*Ed. Psych. Review*); **Scheiter (2014)** (*Cambridge Handbook*) | Hypermedia & multimedia reviews | Null / negative for novices | **Prior knowledge** and **self-regulatory capacity** strongly moderate control; hypertext jumping increases extraneous cognitive load. |
| **Karich, Burns, & Maki (2014)** (*Review of Educational Research*, 84(3), 392–410) | $k = 18$ ed-tech experiments (29 effects) | **$g = 0.05$** (essentially zero) | Near-zero effects on academic outcomes across components; small behavioral effects outperform academic ones. |
| **Carolan, Hutchins, Wickens, & Cumming (2014)** (*Human Factors*, 56(5), 999–1014) | Adult skill & transfer meta-analysis | **$g = 0.02$** overall | Control over **surface features** (pacing) helped skill learning; learner discretion to bypass **deep pedagogical features** (practice/feedback) **harmed** learning. |
| **Brown, Howardson, & Fisher (2016)** (*Annu. Rev. Organ. Psychol.*); **Landers & Reddock (2017)** (*J. Bus. Psychol.*) | 9-dimension objective learner-control meta-analysis | Weighted mean $\approx 0.02$ | Most prior studies confounded multiple control types; researchers should **hold pacing and total content constant** while isolating a single structural control feature. |

> [!TIP]
> **Methodological Implication for Your CTA Study:** Following **Landers & Reddock (2017)** and **Clark & Mayer Principle 4**, both of your conditions should hold **pacing control** (linear `Previous`/`Next` + video scrubber) and **topic sequence** (`Topic 1 → Topic 2 → Topic 3`) constant, isolating **default pedagogical emphasis** (*Active-first + Optional Video* vs. *Video-first + Optional Practice*).

---

## 2. Why Learners Under-Select Active Practice When Given Choice

If doing practice produces $>6\times$ the learning gain per standard deviation of watching videos or reading text (**Koedinger, Kim, Jia, McLaughlin, & Bier, 2015**; **Koedinger, McLaughlin, Jia, & Bier, 2016**), why don't learners in a Passive Emphasis course spontaneously complete all optional practice—and why might learners in an Active Emphasis course feel tempted to fall back on passive videos? Three converging mechanisms explain this:

1. **Poor Metacognitive Calibration & Overconfidence (Clark & Mayer Ch. 15, pp. 8–10):**
   - Learners routinely overestimate their comprehension of fluent explanations (**Glenberg, Sanocki, Epstein, & Morris, 1987**, calibration $r \approx 0$; **Eva et al., 2004**; **Stone, 2000**).
   - **Dunlosky & Rawson (2012)** demonstrated that overconfident learners terminate practice prematurely and score dramatically worse on delayed tests ($\sim 30\%$ vs. $\ge 80\%$ for well-calibrated learners). Crucially, **Walczyk & Hall (1989)** showed that **answering embedded questions** is what repairs calibration—meaning learners in a video-first path suffer an "illusion of competence" precisely *before* deciding whether to click optional practice.
   - **Moos & Azevedo (2008)** showed via think-alouds that low-prior-knowledge learners lack the spare working-memory capacity to plan and monitor study choices while simultaneously learning novel concepts.
2. **Feeling of Learning vs. Actual Learning (**Deslauriers, McCarty, Miller, Callaghan, & Kestin, 2019, *PNAS***):**
   - In a randomized experiment with identical physics content, students in the active-learning condition scored significantly higher on actual learning tests, yet rated their **"feeling of learning" significantly lower** than peers watching fluent passive lectures. Processing fluency during video viewing is misread as mastery.
3. **The Misinterpreted-Effort Hypothesis (**Kirk-Johnson, Galla, & Fraundorf, 2019, *Cognitive Psychology***):**
   - Learners do not merely avoid active practice out of pure laziness (*effort avoidance*). Mediation analyses show that learners **interpret the mental effort experienced during active retrieval/practice as evidence that the strategy is not working**, which lowers perceived learning and drives them to choose passive restudy (**Karpicke, 2009**; **Kornell & Bjork, 2007**).
4. **Liking $\neq$ Learning & Preference Mismatch:**
   - **Sitzmann et al. (2008)** ($N \approx 11,000$) found a correlation of only $r = .12$ between learner course ratings and actual learning (**Pedra, Mayer, & Albertin, 2015**).
   - **Schnackenberg, Sullivan, Leader, & Jones (1998)** measured learners' baseline preference for *high* vs. *low* practice and randomly matched or mismatched them: **regardless of stated preference**, learners assigned to the high-practice program scored significantly higher on the post-test than those assigned to less practice.

---

## 3. Choice Architecture, Default Navigation, and UI Salience (Ken's & Your Layout Insight)

The exact screenshot/diagram Ken recalled from **Clark & Mayer Chapter 15** is **Figure 15.4 (p. 12)** under **Principle 2: Make Important Instructional Events the Default**, summarizing **Schnackenberg & Sullivan (2000)** (*Educational Technology Research & Development*, 48(2), 19–35; building on *Full-Minus* vs. *Lean-Plus* learner control in **Hicken, Sullivan, & Klein, 1992**):

![Figure 15.4 from Clark & Mayer (2016) illustrating Schnackenberg & Sullivan (2000)](/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/855c432d-9e1f-4bad-92e7-87dffbde5c09/clark_mayer_fig15_4_defaults.png)

### Key Behavioral Findings on UI Positioning & Friction
- **Default Button Capture (**Hicken et al., 1992; Schnackenberg & Sullivan, 2000**):** Both versions gave learners full freedom to view or skip practice, but in **Version 1 (*Lean-Plus*)** clicking `Continue` advanced to the `Next Topic` (requiring an explicit opt-in click to practice), whereas in **Version 2 (*Full-Minus*)** clicking `Continue` led directly into `Practice` (requiring an explicit bypass click to skip). Version 2 learners completed **68% of screens vs. 35%** in Version 1 and achieved significantly higher post-test scores—for both lower- and higher-ability students.
- **Underuse of Non-Embedded Support Buttons (**Clarebout & Elen, 2006; Clarebout et al., 2013**):** Reviewing 22 studies of optional non-embedded tools (such as side buttons like `"Did I get this?"` or `"Watch optional video"`), Clarebout & Elen found that novices systematically ignore peripheral buttons unless prompted or guided, because clicking away feels like an interruption to forward progress (**Niederhauser et al., 2000**; Clark & Mayer Principle 5: *"By definition, links signal to the user that the information is adjunct or peripheral"*).
- **Educational Nudges, Positional Salience & Scroll Friction (**Damgaard & Nielsen, 2018, *Economics of Education Review***):** Default assignments, visual ordering (above vs. below the primary `Continue` CTA), and micro-frictions (0-click inline visibility vs. 1-click disclosure) strongly shift participation rates without restricting learner autonomy.

### How This Resolves Ken's Scroll-Balance Point & Your Carousel Redesign

```mermaid
flowchart TD
  subgraph Passive["Passive Emphasis Topic Page (Video-First Default)"]
    PV["1. Narrated Topic Video (No Redundant Slide Stack)"]
    PNext["2. Primary CTA: Continue to Next Topic →"]
    POpt["3. Below Primary CTA — Optional Practice (1-at-a-Time MCQ Carousel: Prev / Next)"]
    PV --> PNext --> POpt
  end

  subgraph Active["Active Emphasis Topic Page (Practice-First Default)"]
    AQ["1. Guided Practice Deck (1-at-a-Time Activity Carousel: Prev / Next)"]
    ANext["2. Primary CTA: Continue to Next Topic →"]
    AOpt["3. Below Primary CTA — Optional Review (Watch Topic Video Explanation)"]
    AQ --> ANext --> AOpt
  end
```

1. **Why Dropping Static Slide Images Is Backed by Cognitive Load Theory:** In Clark & Mayer's **Redundancy Principle**, displaying a 17-slide static deck *plus* a narrated video of those exact same slides adds visual clutter and scroll fatigue without adding new information. Keeping only the captioned video cleanly isolates the passive explanation modality.
2. **Why Your 1-at-a-Time Activity Carousel Solves Ken's Scroll Asymmetry:**
   - Ken noted a subtle confound: if Active Emphasis stacks 7–8 long questions vertically on a single scrolling page while Passive Emphasis has one compact video player, scroll distance and visual weight differ sharply between conditions—and if Passive Emphasis stacks 7 optional questions *inline*, learners might get pulled into them simply because they dominate the viewport.
   - Presenting topic activities **one card at a time (`Activity 1 of N` with `Previous / Next` card controls)** in **both** Active Emphasis (above the primary `Continue to Topic X →` button) and Passive Emphasis's `Optional Practice` section (below the primary `Continue to Topic X →` button) **equalizes viewport height** (~1 screen tall in both conditions!) while keeping Passive's optional practice visually subordinate.
   - **Research-Impact Trade-Off Between `Option 2A` (Inline Open Carousel Below `Continue`) and `Option 2B` (1-Click Disclosure Toggle Below `Continue`):**
     - **Option 2A (0-Click Inline Carousel Open Below `Continue`):** Tests *pure positional ordering* (above vs. below the primary `Continue` CTA) with zero interaction cost to read Item 1. *Advantage:* Higher cross-over rate if you want to study voluntary hybrid study. *Risk:* Weakens treatment differentiation (Ken's concern that Passive learners scrolling down see an open question card and answer it out of habit/salience thinking it is part of the page) and **blurs behavioral telemetry** (because optional items are already rendered on the same Topic page, scrolling to the bottom looks identical to intentionally seeking optional practice unless the learner clicks an answer).
     - **Option 2B (1-Click Symmetric Disclosure Below `Continue`, e.g., `"Optional Practice: Check if you got this"` / `"Optional Review: Watch video explanation"`):** Mirrors **Schnackenberg & Sullivan's (2000)** *Lean-Plus* vs. *Full-Minus* 1-click opt-in symmetry and Ken's `"Did I get this?"` button insight. *Advantage:* Protects internal validity (prevents accidental/obligatory-feeling completion in Passive Emphasis) AND creates an **unambiguous, symmetric behavioral-intent event** (`optional_section_opened`) in both conditions before any question or video interaction occurs.

---

## 4. Literature on Your Four Additional Design Proposals

### A. Short Pretraining Page at Start (`What is Cognitive Task Analysis?`)
- **Empirical Basis — The Pretraining Principle (**Mayer, Mathias, & Wetzell, 2002**, *J. Exp. Psychol.: Applied*; **Clark & Mayer, 2016, Ch. 10**):** Across three experiments, learners who received a brief pre-lesson introduction to the **names and definitions of key components** before multimedia instruction achieved significantly higher transfer scores than learners who received the exact same definitions embedded inside the main lesson (*two-stage theory of mental model construction*).
- **Why It Is Especially Critical for Active Emphasis & Pure Question-Based Learning (**Gavel, Jemstedt, Bälter, & Bosk, 2024**):** Recent studies inspired by Koedinger's Doer Effect on *Pure Question-Based Learning* show that students can learn just as well or better from questions + constructive feedback without reading/lectures first—**provided** questions don't fail due to unfamiliar technical vocabulary. Placing `Welcome → Pre-Test (Form_A, no feedback) → What is Cognitive Task Analysis?` (60–90s pretraining defining *CTA*, *Theoretical vs. Empirical CTA*, *Task State*, *Subgoal & Unpacking*, and *IF–THEN Rule*) measures uncontaminated baseline prior knowledge first, then equips Active Emphasis learners with core vocabulary right before Topic 1.

### B. End-of-Question Feedback (EQF) vs. End-of-Assignment Feedback (EAF): Analyzing Lu, Wang, Motz, Ye, & Heffernan (2023)
- **The Exact Paper Ken & Ashish Referenced — [Lu, Wang, Motz, Ye, & Heffernan (2023)](https://www.sciencedirect.com/science/article/pii/S2666557323000265) (*Computers and Education Open*, 5, 100148):**
  - **Theoretical Problem:** Prior literature inconsistently defined "immediate feedback" to mean either feedback right after *each item* or feedback right after *submitting an online quiz* (as opposed to days later). Using **ASSISTments** ($N = 81$ recruited across two universities, $N = 69$ completed all phases), Lu et al. randomized students across three conditions:
    1. **Condition 0 (`No Feedback`):** Control quiz with no explanatory feedback.
    2. **Condition 1 (`End-of-Question Feedback` [EQF] with retries):** Explanatory text-based demonstrations delivered *immediately after each question*, allowing students to retry before advancing—matching OLI *Learn by Doing* / ASSISTments tutor mode.
    3. **Condition 2 (`End-of-Assignment Feedback` [EAF]):** Identical explanatory text-based feedback delivered *immediately upon completing the entire quiz assignment* (batched summative review, without item-by-item retry in between)—matching OLI / LMS *Quiz* mode.
  - **Key Empirical Findings:**
    1. In a planned-contrast ANCOVA controlling for **Pretest**, **EQF significantly outperformed EAF on Posttest scores**.
    2. Students with **lower pretest scores made significantly more retry attempts** during EQF practice, enabling immediate error repair on KCs that reappeared in subsequent items—whereas EAF learners practiced remaining items with uncorrected misconceptions and processed batched end-of-quiz feedback less deeply (**Dihoff et al., 2004**; **Corbett & Anderson, 1994**; contrast **Attali & van der Kleij, 2017** and **Butler, Karpicke, & Roediger, 2007** where single-try factual verbal items or mandatory re-review sometimes favored EAF/delayed feedback, and **Fyfe et al., 2021, *ManyClasses 1*** where multi-day/end-of-quiz contrasts averaged $d = 0.002$ across 38 classes).
    3. Crucially, Lu et al. explicitly highlight a **structural design nuance** in real platforms: ecological EQF (*Learn by Doing*) bundles **per-item timing + immediate retry**, whereas ecological EAF (*Quiz mode*) withholds feedback until end-of-set submission.
- **Implications for Your CTA Study Architecture:**
  - Notice that your redesigned course already uses **both** paradigms in their strongest ecological roles: **Topic 1–3 Practice (`T01..T12`)** uses **EQF** (immediate explanatory feedback as learners acquire brand-new CTA skills—critical in Active Emphasis where learners have *not* watched a lecture first!), while **Post-Test (`Form_B..Form_F`)** uses **EAF + whole-form varied retries** (submit 10-item quiz $\rightarrow$ review batched item-by-item feedback $\rightarrow$ take a fresh 10-item isomorphic form).
  - **Research Design Trade-Off for `/grill-me`:** Crossing `Emphasis (Active vs. Passive)` $\times$ `Topic Feedback Timing (EQF vs. EAF)` in a single $2 \times 2$ study splits sample size across 4 cells AND suffers from **partial compliance in Passive Emphasis** (where many learners skip optional practice, diluting the EQF vs. EAF contrast in half the sample). Conversely, holding Topic Practice constant as **EQF** in Study 1 (cleanly testing Active vs. Passive Emphasis) while building `practiceFeedbackMode: 'end_of_question' | 'end_of_topic'` into LearnLab lets you run a high-powered **EQF vs. EAF** replication inside Active Emphasis (or a 3-arm `Passive-EQF` vs. `Active-EQF` vs. `Active-EAF` design if sample size permits).

### C. Replacing Mid-Course Formative Check (`F01..F07`) with a Matched `Pre-Test`
- **Empirical Basis — Pretesting & Prior-Knowledge Moderation (**Richland, Kornell, & Kao, 2009; Little & Bjork, 2016; Pan & Sana, 2021**):**
  1. **Statistical Power & ATI Testing:** Adding a psychometrically matched Pre-Test (`Form_A`) before `What is CTA?` enables ANCOVA (`PostTest_Attempt1 ~ Condition + PreTest`)—mirroring **Lu et al.'s (2023)** planned-contrast ANCOVA—cutting required sample size by $30\text{–}50\%$ and testing **Clark & Mayer Principle 1** (`Condition × Prior Knowledge`).
  2. **Metacognitive Calibration:** Attempting 10 domain scenarios before instruction exposes knowledge gaps (**Pan & Sana, 2021**), counteracting initial overconfidence.
  3. **Crucial Experimental Guardrail (No Item Feedback on Pre-Test):** Withholding item-by-item correctness and explanations on `Pre-Test` keeps Passive Emphasis uncontaminated by active corrective feedback prior to Topic 1.

### D. Unlimited Parallel Post-Test Attempts (`Form_B..Form_F`) + Mandatory/Guided Feedback Review Before Retry
- **Empirical Basis — Varied Practice Testing, Successive Relearning, & EAF Review:**
  - **Carvalho, McLaughlin, & Koedinger (2022, *J. Ed. Psych.*)** showed that **varied practice testing** across *new surface-varied isomorphic items* targeting the same KCs predicts stronger learning outcomes.
  - **Rawson & Dunlosky (2022)** (*Successive Relearning*) and **Tennyson (1980)** / **Bell & Kozlowski (2002)** (*Adaptive Guidance*) support encouraging $>1$ attempt even for high Attempt-1 scorers.
  - **Connecting Lu et al. (2023) & Attali & van der Kleij (2017) to Post-Test Retries:** Why did EAF underperform EQF in Lu et al. (2023), whereas Attali & van der Kleij (2017) noted EAF can work *when learners actually review feedback before subsequent practice*? Because when "Retry Quiz" sits right at the top of a score banner, learners impulsively click Retry or Finish **without reading the batched EAF explanations below**! Designing the Post-Test results view so learners **review their 10 item-by-item feedback explanations before deciding on Attempt $k+1$** directly solves the #1 failure mode of EAF.

> [!NOTE]
> **6-Form Matched Assessment Blueprint (`Form_A` through `Form_F`, 60 Items Total):**
> Every form (`Form_A..Form_F`) shares the **exact same 10-slot KC/LO sequence, Bloom cognitive level, word-count band, and balanced `A/B/C` key distribution**:
> `Slot 1: Q01 (LO1/KC01) → Slot 2: Q02 (LO1/KC02) → Slot 3: Q12 (LO1/KC02) → Slot 4: Q03 (LO1/KC03) → Slot 5: Q05 (LO2/KC04) → Slot 6: Q10 (LO2/KC04) → Slot 7: Q11 (LO2/KC04) → Slot 8: Q04 (LO3/KC05) → Slot 9: Q09 (LO3/KC05) → Slot 10: Q08 (LO4/KC06)`.
> - **`Pre-Test` (Fixed for all students):** `Form_A` (10 items, no correctness/explanations shown).
> - **`Post-Test Attempts 1–5` (Fixed deterministic sequence for all students):** `Form_B → Form_C → Form_D → Form_E → Form_F` (50 unseen matched items across 5 full post-test attempts; cycling `B..F` on Attempt 6+).

---

## 5. References

- Attali, Y., & van der Kleij, F. (2017). Effects of feedback elaboration and feedback timing during computer-based practice in mathematics problem solving. *Computers & Education*, 110, 154–169.
- Bell, B. S., & Kozlowski, S. W. J. (2002). Adaptive guidance: Enhancing self-regulation, knowledge, and performance in technology-based training. *Personnel Psychology*, 55(2), 267–306.
- Brown, K. G., Howardson, G. N., & Fisher, S. L. (2016). Learner control and e-learning: Taking stock and moving forward. *Annual Review of Organizational Psychology and Organizational Behavior*, 3, 267–291.
- Butler, A. C., Karpicke, J. D., & Roediger, H. L., III (2007). The effect of type and timing of feedback on learning from multiple-choice tests. *Journal of Experimental Psychology: Applied*, 13(4), 273–281.
- Carolan, T. F., Hutchins, S. D., Wickens, C. D., & Cumming, J. M. (2014). Costs and benefits of more learner freedom: Meta-analyses of exploratory and learner control training methods. *Human Factors*, 56(5), 999–1014.
- Carvalho, P. F., McLaughlin, E. A., & Koedinger, K. R. (2022). Varied practice testing is associated with better learning outcomes in self-regulated online learning. *Journal of Educational Psychology*, 114(8), 1723–1742.
- Clarebout, G., & Elen, J. (2006). Tool use in computer-based learning environments: Towards a research framework. *Computers in Human Behavior*, 22(3), 389–411.
- Clark, R. C., & Mayer, R. E. (2016). Chapter 15: Who’s in control? Guidelines for e-learning navigation. In *e-Learning and the Science of Instruction* (4th ed.). Wiley.
- Corbett, A. T., & Anderson, J. R. (1994). Locus of feedback control in computer-based tutoring: Impact on learning rate, achievement and attitudes. *Proceedings of ACM CHI ’94*, 245–252.
- Damgaard, M. T., & Nielsen, H. S. (2018). Nudging in education. *Economics of Education Review*, 64, 313–342.
- Deslauriers, L., McCarty, L. S., Miller, K., Callaghan, K., & Kestin, G. (2019). Measuring actual learning versus feeling of learning in response to being actively engaged in the classroom. *PNAS*, 116(39), 19251–19257.
- Dihoff, R. E., Brosvic, G. M., Epstein, M. L., & Cook, M. J. (2004). Provision of feedback during preparation for academic testing: Learning is enhanced by immediate iterative testing. *The Psychological Record*, 54(2), 207–231.
- Dunlosky, J., & Rawson, K. A. (2012). Overconfidence produces underachievement: Inaccurate self-evaluations undermine students’ learning and retention. *Learning and Instruction*, 22(4), 271–280.
- Fyfe, E. R., de Leeuw, J. R., Carvalho, P. F., Goldstone, R. L., Motz, B. A., et al. (2021). ManyClasses 1: Assessing the generalizable effect of immediate feedback versus delayed feedback across many college classes. *Advances in Methods and Practices in Psychological Science*, 4(3), 1–24.
- Gavel, A., Jemstedt, A., Bälter, O., & Bosk, D. (2024). Faster to produce and faster to consume: The advantage of pure question-based learning. *Interactive Learning Environments*.
- Hicken, S., Sullivan, H., & Klein, J. D. (1992). Learner control modes and incentive variations in computer-delivered instruction. *Educational Technology Research and Development*, 40(4), 15–26.
- Karich, A. C., Burns, M. K., & Maki, K. E. (2014). Updated meta-analysis of learner control within educational technology. *Review of Educational Research*, 84(3), 392–410.
- Kirk-Johnson, A., Galla, B. M., & Fraundorf, S. H. (2019). Perceiving effort as poor learning: The misinterpreted-effort hypothesis of how experienced effort and perceived learning relate to study strategy choice. *Cognitive Psychology*, 115, 101237.
- Koedinger, K. R., Kim, J., Jia, J. Z., McLaughlin, E. A., & Bier, N. L. (2015). Learning is not a spectator sport: Doing is better than watching for learning from a MOOC. *Proceedings of ACM Learning @ Scale*, 111–120.
- Koedinger, K. R., McLaughlin, E. A., Jia, J. Z., & Bier, N. L. (2016). Is the doer effect a causal relationship? How can we tell and why it’s important. *Proceedings of LAK ’16*, 388–397.
- Landers, R. N., & Reddock, C. M. (2017). A meta-analytic investigation of objective learner control in web-based instruction. *Journal of Business and Psychology*, 32(4), 455–478.
- Lu, X., Wang, W., Motz, B. A., Ye, W., & Heffernan, N. T. (2023). Immediate text-based feedback timing on foreign language online assignments: How immediate should immediate feedback be? *Computers and Education Open*, 5, 100148. https://doi.org/10.1016/j.caeo.2023.100148
- Mayer, R. E., Mathias, A., & Wetzell, K. (2002). Fostering understanding of multimedia messages through pre-training: Evidence for a two-stage theory of mental model construction. *Journal of Experimental Psychology: Applied*, 8(3), 147–154.
- Moos, D. C., & Azevedo, R. (2008). Self-regulated learning with hypermedia: The role of prior domain knowledge. *Contemporary Educational Psychology*, 33(2), 270–298.
- Pan, S. C., & Sana, F. (2021). Pretesting versus posttesting: Comparing the pedagogical benefits of errorful generation and retrieval practice. *Journal of Experimental Psychology: Applied*, 27(2), 237–257.
- Rawson, K. A., & Dunlosky, J. (2022). Successive relearning: An underexplored but potent technique for obtaining and maintaining knowledge. *Current Directions in Psychological Science*, 31(4), 362–368.
- Scheiter, K., & Gerjets, P. (2007). Learner control in hypermedia environments. *Educational Psychology Review*, 19(3), 285–307.
- Schnackenberg, H. L., & Sullivan, H. J. (2000). Learner control over full and lean computer-based instruction under differing ability levels. *Educational Technology Research and Development*, 48(2), 19–35.
- Schnackenberg, H. L., Sullivan, H. J., Leader, L. F., & Jones, E. E. K. (1998). Learner preferences and achievement under differing amounts of learner practice. *Educational Technology Research and Development*, 46(2), 5–16.
- Tennyson, R. D. (1980). Instructional control strategies and content structure as design variables in concept acquisition using computer-based instruction. *Journal of Educational Psychology*, 72(4), 525–532.
