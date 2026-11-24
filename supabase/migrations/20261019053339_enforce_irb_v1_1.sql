-- IRB v1.1: additive migration. Legacy rows are preserved, never silently relabeled.
-- Review legacy studies/questions/consents before applying. New writes fail closed.
begin;
create schema if not exists private;
create table private.irb_configuration (id boolean primary key default true check (id), document jsonb not null);
revoke all on private.irb_configuration from public, anon, authenticated;
insert into private.irb_configuration(document) values ($irb${"protocol": "STUDY2026_00000371", "version": "1.1", "date": "October 18, 2026", "consentText": "Informed Consent Form for Participation in Research\n \n\nStudy Title: LearnLab Family of Digital Learning Experiments\n \n\nStudy Number: STUDY2026_00000371\n \n\nPrincipal Investigator: Gautam Yadav, Principal Investigator\n \n\nHuman-Computer Interaction Institute, Carnegie Mellon University\n \n\n5000 Forbes Avenue, Pittsburgh, PA 15213\n \n\nPhone: 412-608-8018\n \n\nEmail: gyadav@andrew.cmu.edu\n Throughout this document, “you” and “your” refer to the person who may be participating in the research. This research is being conducted by Carnegie Mellon University (CMU).\n\nConcise Summary of the Research\n You are invited to join a Carnegie Mellon University digital learning research study through the LearnLab Research Experimentation platform. The study-information screen shown immediately before this consent identifies the selected course and learning topic, expected active study time, number of sessions, and length of access to learning materials. That screen and this document together make up your informed consent information. Participation is voluntary. If you agree, you will answer any applicable eligibility questions and then complete online learning activities and questions or tasks that measure what you learn. Some studies also involve background or experience surveys. You will receive one of the instructional versions being compared or, in some studies, encounter multiple versions in a study-controlled sequence. The preceding study-information screen states how many sessions you will complete and the expected total active time for this particular study. It also tells you how long you can access its learning materials. Possible risks include temporary frustration, boredom, fatigue, inconvenience, eye strain, disappointment if you are not eligible for a study, and a risk of breach of confidentiality because identifiable information such as your name and email address is collected. No direct benefit to you is expected or guaranteed from participation. The research may help researchers understand how alternative designs of digital learning experiences affect learning outcomes and learner interaction and may inform the design of future digital learning experiences. Your alternative is not to participate in the research. If you think you may want to participate, please read the rest of this document. It provides more information to help you decide.\n\nWhat is the purpose of this study?\n The purpose of this research is to study how variations in the design of online instruction affect learning outcomes, transfer, and learner interaction. The learning content will come from specified topics within four CMU Master of Science in Learning Engineering courses or Learnvia Calculus I and II, adapted for the LearnLab Research Experimentation platform. Researchers compare versions of the same selected learning topic that differ in instructional design. Across this family of studies, up to 100,000 participants may be enrolled.\n\nWhat will happen if I agree to participate?\n If you agree to participate:\n1. After consent, you will complete any applicable eligibility questions. These may include your ability to understand English study instructions, self-reported country or jurisdiction where needed for enrollment administration or compliance, and non-sensitive questions about prior knowledge or experience.\n2. You will answer learning-related questions or complete tasks that measure learning. Some studies include an assessment before instruction or a short non-sensitive background survey.\n3. You will experience one instructional version of the study's learning topic, or multiple versions in a controlled order, depending on the study design. Assignment to instructional versions may be randomized.\n4. You will complete online learning activities related to the topic shown on the preceding study-information screen. They may include explanations, worked examples, practice tasks, self-explanation prompts, feedback, hints, guided or independent work, and, in some study versions, instructional hints or explanations generated using artificial intelligence.\n5. You will complete learning-performance questions or tasks during or after the learning activities. Some studies also ask non-sensitive questions about the learning experience.\n6. You can revisit the learning materials for the access period shown on the preceding study-information screen (up to three months after enrollment). The study-information screen shown immediately before this consent specifies the expected total active study time, number of sessions, and learning-material access period for the study you selected. You can review that information before deciding whether to consent. All study activities are completed remotely through the LearnLab Research Experimentation platform using your own internet-connected device.\n\nHow do I know if I’m eligible to participate?\n To participate, you must:\n- be 18 years of age or older;\n- be able to read and understand the English-language consent and study instructions;\n- be able to participate remotely using an internet-connected device; and\n- meet any applicable non-sensitive study-specific eligibility criteria asked after consent.\n\nIndividuals under age 18, prisoners, and adults unable to provide informed consent are not eligible under this protocol.\n\nAre there any possible risks to participation?\n Possible risks or discomforts include:\n- temporary frustration or boredom from learning or assessment activities;\n- fatigue, inconvenience, or minor eye strain from using a screen;\n- disappointment if you do not meet the eligibility criteria for a particular study; and\n- a risk of breach of confidentiality because the study collects identifiable information such as your name and email address. There is a potential risk of a breach of confidentiality, meaning that someone who is not part of the research team may discover that you are participating in the research and/or access your data. We will do our best to keep information about you private and confidential by using access controls, secure electronic services, and de-identified analytic datasets when feasible, but we cannot reduce the risk to zero. There may be other risks to participation in this research that are not known at this time. If additional risks are identified during your participation and are relevant to your decision about continued participation, you will be informed as required.\n\nWhat are the expected, possible benefits of the research?\n There may be no direct benefit to you because of your participation in the study. The findings may help researchers understand how variations in feedback, practice, examples, instructional sequencing, or support affect learning and contribute to generalizable learning-science knowledge. They may also inform the design of future digital learning experiences. If de-identified data from this study are shared with others for future research, you will not receive a direct benefit from that future research.\n\nWill I receive any compensation if I participate?\n There is no compensation for participation in this study. You will not receive any financial benefit from or ownership in any products or data generated as a result of this research.\n\nWill it cost me anything to participate?\n There is no fee to participate and you will not be required to purchase educational content or software. You are responsible for ordinary costs associated with your own internet connection, device, or data plan. Depending on your service plan, participating online could result in data or internet charges. CMU will not reimburse you for these ordinary costs.\n\nWhat will happen to my research data in the future after the research is over?\n CMU researchers may retain de-identified research data indefinitely for future research, replication, secondary analysis, or scientific publication. De-identified data may also be shared with researchers at CMU or other institutions or placed in public research databases or repositories so that others can use the data for research. We may use and share de-identified data for these research purposes without obtaining additional informed consent from you. Information that directly identifies you, such as your name, email address, account credentials, or direct contact information, will not be included in a public research dataset. If you do not want your de-identified research data to be retained or shared for future research as described above, you should not participate in this study.\n\nHow will my information be kept confidential?\n By participating in the study, you understand and agree that Carnegie Mellon University may be required to disclose your consent information, data, and other personally identifiable information as required by law, regulation, subpoena, or court order. As part of their responsibilities for human-subjects protection oversight and data-security purposes, select CMU staff or consultants may also have access to research data for compliance, auditing, or operations purposes. Data may also be shared with government agencies that have oversight of the research or to whom access is required by law, such as the Office for Human Research Protections. Participant account information and study records are stored in Supabase Cloud, which provides authentication and database services for the LearnLab Research Experimentation platform. The participant-facing web application is deployed using Vercel. Supabase may have access to account information and study records as technically necessary to provide its services. Vercel may process application traffic and technical information such as IP addresses, browser or device information, request logs, and security logs as part of ordinary hosting operations. Supabase and Vercel are not owned by CMU. These companies may have access to research data or identifiable technical information that is shared with or processed by their services. Carnegie Mellon University does not control the companies’ Terms and Conditions or how they use or protect information they collect as part of providing their services. Access to identifiable research information will be limited to the listed CMU study personnel and service providers that need access to operate the systems. Researchers will remove direct identifiers such as name and email address from analytic or shared research datasets when they are no longer needed. Research findings will be reported in aggregate or de-identified form. Identifiable account, consent, study-administration, and research records will be retained as needed to administer the research and for at least three years after final study closure, or longer if required by CMU policy or applicable law. De-identified research data may be retained indefinitely.\n\nWhat are my rights as a research participant?\n Your participation is voluntary. You are free to stop your participation at any point. Refusal to participate, withdrawal of your consent, or discontinued participation will not result in any penalty or loss of benefits or rights to which you might otherwise be entitled. To formally withdraw from the research, contact the research team using the contact information below. If you formally withdraw, you will not be required to complete additional research procedures. The learning content may remain available during the access period specified on the study-information screen that preceded this consent, never longer than three months after enrollment. If you formally withdraw from research, you may still access the material for the remainder of that period. Account and learning-progress records needed for that continued access may remain in the platform and may continue to be generated for operational purposes after withdrawal, but activity after formal withdrawal will not be included in research datasets or analyses. Data collected before withdrawal may still be used in the research. Data that have already been de-identified, combined with other data, or shared with others in a permitted form may not be able to be withdrawn or recalled. The study may use technical or non-sensitive data-quality checks to identify duplicate, automated, or fraudulent participation. The Principal Investigator may remove you from the research if you are found to be ineligible, if the research team confirms duplicate, automated, or fraudulent participation, or if the study is stopped. The research itself may also be terminated at any time.\n\nWhat if I have questions? Who can I contact?\n If you have any questions about this study, you may ask them now or at any time in the future. If you have questions later, want additional information, or wish to stop your participation, contact the Principal Investigator: Gautam Yadav \n\nPhone: 412-608-8018\n \n\nEmail: gyadav@andrew.cmu.edu\n If you have questions pertaining to your rights as a research participant or want to report concerns about this study, contact the Institutional Review Board (IRB) of Carnegie Mellon University: Email: irb-review@andrew.cmu.edu Phone: 412-268-4721\n\nVoluntary Consent\n You should save or print a copy of this consent form and the preceding study-information screen for your records. You are encouraged to ask any questions you have about the research now or in the future.\n\nConsent to Participate in the Research\n Before proceeding, please answer each question. Your decision applies to this consent form and the study-specific information shown on the preceding screen: I am 18 years of age or older.\n[ ] Yes\n[ ] No I have read and understand the information above and have no further questions about my participation at this time.\n[ ] Yes\n[ ] No I agree to participate in this research and continue with the study activities.\n[ ] Yes\n[ ] No If you answer “No” to any of the questions above, you will not proceed to the research activities. The platform will record your consent response, study identifier, consent version, and consent timestamp. A handwritten or electronic signature is not collected because the study team is requesting a waiver of signed written documentation of consent.", "questions": [{"id": 1, "text": "Are you 18 years of age or older?", "kind": "choice", "choices": ["Yes", "No"], "screening": false}, {"id": 2, "text": "Are you able to read and understand the English consent and study instructions?", "kind": "choice", "choices": ["Yes", "No"], "screening": true}, {"id": 3, "text": "What country or jurisdiction are you currently participating from?", "kind": "country", "choices": [], "screening": true}, {"id": 4, "text": "Before today, how familiar were you with the topic covered in this learning activity?", "kind": "choice", "choices": ["Not at all familiar", "Slightly familiar", "Moderately familiar", "Very familiar", "Extremely familiar"], "screening": true}, {"id": 5, "text": "Before today, had you studied or received training on the topic covered in this learning activity?", "kind": "choice", "choices": ["Yes", "No", "Not sure"], "screening": true}, {"id": 6, "text": "Before today, how much experience did you have applying or using the knowledge or skills covered in this learning activity in school, work, self-study, or another setting?", "kind": "choice", "choices": ["None", "A little", "Some", "A lot", "Extensive experience"], "screening": true}, {"id": 7, "text": "Have you previously completed a LearnLab learning activity on this same topic?", "kind": "choice", "choices": ["Yes", "No", "Not sure"], "screening": true}, {"id": 8, "text": "Before this activity, how confident were you that you could use the knowledge or skill taught in this activity?", "kind": "choice", "choices": ["Not at all confident", "Slightly confident", "Moderately confident", "Very confident", "Extremely confident"], "screening": true}, {"id": 9, "text": "How interested are you in learning more about the topic covered in this activity?", "kind": "choice", "choices": ["Not at all interested", "Slightly interested", "Moderately interested", "Very interested", "Extremely interested"], "screening": true}, {"id": 10, "text": "How relevant is the topic covered in this activity to your current goals?", "kind": "choice", "choices": ["Not at all relevant", "Slightly relevant", "Moderately relevant", "Very relevant", "Extremely relevant"], "screening": true}, {"id": 11, "text": "The instructions for the learning activity were clear.", "kind": "choice", "choices": ["Strongly disagree", "Disagree", "Neither agree nor disagree", "Agree", "Strongly agree"], "screening": false}, {"id": 12, "text": "The learning activity kept me engaged.", "kind": "choice", "choices": ["Strongly disagree", "Disagree", "Neither agree nor disagree", "Agree", "Strongly agree"], "screening": false}, {"id": 13, "text": "I was motivated to continue the learning activity.", "kind": "choice", "choices": ["Strongly disagree", "Disagree", "Neither agree nor disagree", "Agree", "Strongly agree"], "screening": false}, {"id": 14, "text": "The learning activity was easy to use.", "kind": "choice", "choices": ["Strongly disagree", "Disagree", "Neither agree nor disagree", "Agree", "Strongly agree"], "screening": false}, {"id": 15, "text": "The difficulty level of the learning activity was appropriate for me.", "kind": "choice", "choices": ["Strongly disagree", "Disagree", "Neither agree nor disagree", "Agree", "Strongly agree"], "screening": false}, {"id": 16, "text": "The amount of information presented was manageable.", "kind": "choice", "choices": ["Strongly disagree", "Disagree", "Neither agree nor disagree", "Agree", "Strongly agree"], "screening": false}, {"id": 17, "text": "The pace of the learning activity was appropriate for me.", "kind": "choice", "choices": ["Strongly disagree", "Disagree", "Neither agree nor disagree", "Agree", "Strongly agree"], "screening": false}, {"id": 18, "text": "The learning activity helped me understand the material.", "kind": "choice", "choices": ["Strongly disagree", "Disagree", "Neither agree nor disagree", "Agree", "Strongly agree"], "screening": false}, {"id": 19, "text": "I feel confident that I understand the material presented in the learning activity.", "kind": "choice", "choices": ["Strongly disagree", "Disagree", "Neither agree nor disagree", "Agree", "Strongly agree"], "screening": false}, {"id": 20, "text": "I could apply what I learned to a new example, problem, or situation.", "kind": "choice", "choices": ["Strongly disagree", "Disagree", "Neither agree nor disagree", "Agree", "Strongly agree"], "screening": false}, {"id": 21, "text": "The feedback I received helped me learn.", "kind": "choice", "choices": ["Strongly disagree", "Disagree", "Neither agree nor disagree", "Agree", "Strongly agree"], "screening": false, "feature": "feedback"}, {"id": 22, "text": "The practice activities helped me learn.", "kind": "choice", "choices": ["Strongly disagree", "Disagree", "Neither agree nor disagree", "Agree", "Strongly agree"], "screening": false, "feature": "practice"}, {"id": 23, "text": "The examples or explanations helped me learn.", "kind": "choice", "choices": ["Strongly disagree", "Disagree", "Neither agree nor disagree", "Agree", "Strongly agree"], "screening": false, "feature": "examples"}, {"id": 24, "text": "Overall, I was satisfied with the learning activity.", "kind": "choice", "choices": ["Strongly disagree", "Disagree", "Neither agree nor disagree", "Agree", "Strongly agree"], "screening": false}, {"id": 25, "text": "How much mental effort did the learning activity require?", "kind": "choice", "choices": ["Very low", "Low", "Moderate", "High", "Very high"], "screening": false}, {"id": 26, "text": "How difficult was the learning activity overall?", "kind": "choice", "choices": ["Very easy", "Easy", "Neither easy nor difficult", "Difficult", "Very difficult"], "screening": false}, {"id": 27, "text": "How confident are you now that you can use the knowledge or skill taught in this activity?", "kind": "choice", "choices": ["Not at all confident", "Slightly confident", "Moderately confident", "Very confident", "Extremely confident"], "screening": false}, {"id": 28, "text": "Would you choose to continue learning about this topic using an activity like this?", "kind": "choice", "choices": ["Definitely not", "Probably not", "Not sure", "Probably yes", "Definitely yes"], "screening": false}, {"id": 29, "text": "Which of the learning experiences you completed did you prefer?", "kind": "choice", "choices": ["No preference"], "screening": false, "multipleVersions": true}, {"id": 30, "text": "Which of the learning experiences you completed best supported your learning?", "kind": "choice", "choices": ["About the same", "Not sure"], "screening": false, "multipleVersions": true}, {"id": 31, "text": "Which of the learning experiences you completed was easiest to use?", "kind": "choice", "choices": ["About the same", "Not sure"], "screening": false, "multipleVersions": true}, {"id": 32, "text": "Please briefly explain your preference or comparison.", "kind": "text", "choices": [], "screening": false, "multipleVersions": true}, {"id": 33, "text": "Did you experience any technical problems while completing the study activities?", "kind": "choice", "choices": ["Yes", "No"], "screening": false}, {"id": 34, "text": "If yes, please briefly describe the technical problem you experienced.", "kind": "text", "choices": [], "screening": false, "parentId": 33}, {"id": 35, "text": "Did you use any outside resources while completing the study activities?", "kind": "choice", "choices": ["Yes", "No"], "screening": false}, {"id": 36, "text": "If yes, what outside resources did you use?", "kind": "text", "choices": [], "screening": false, "parentId": 35}, {"id": 37, "text": "What, if anything, was most helpful for your learning?", "kind": "text", "choices": [], "screening": false}, {"id": 38, "text": "What, if anything, was difficult or confusing?", "kind": "text", "choices": [], "screening": false}, {"id": 39, "text": "What, if anything, would you change about the learning activity?", "kind": "text", "choices": [], "screening": false}, {"id": 40, "text": "In your own words, what is the most important thing you learned from this activity?", "kind": "text", "choices": [], "screening": false}, {"id": 41, "text": "Is there anything else you would like the research team to know about your experience?", "kind": "text", "choices": [], "screening": false}], "variations": [{"id": 1, "text": "Feedback availability and function: No feedback; correctness or answer-specific feedback; explanatory feedback; hints or guidance."}, {"id": 2, "text": "Feedback timing: Immediate after a response; after an item or activity; delayed until later practice or a lesson; provided on learner request."}, {"id": 3, "text": "Feedback source: Instructor-authored/pre-authored feedback; rule- or answer-based automated feedback; generative AI-produced feedback."}, {"id": 4, "text": "Feedback length and specificity: Brief, medium-length, or detailed explanations; general feedback or feedback targeted to a learner's particular response."}, {"id": 5, "text": "AI-supported learning functions: No generative AI; AI-produced hints, explanations, worked-solution guidance, response-specific feedback, or guided dialogue related to the selected learning topic. Unrelated sensitive-topic conversation is not part of the research."}, {"id": 6, "text": "Instruction and practice ordering: Explanations before practice; practice before explanations; interleaved instruction and practice; alternative sequences of otherwise comparable learning activities."}, {"id": 7, "text": "Instructional presentation and activity format: Expository text, slides, diagrams, or demonstrations; worked examples; guided interactive tasks; independent learn-by-doing activities."}, {"id": 8, "text": "Worked-example presence and completion: No worked example; full worked example; partially completed example; progressively faded examples."}, {"id": 9, "text": "Scaffolding and support: No, low, medium, or high support; progressively removed hints, prompts, step labels, model steps, or guided completion. The CTA example uses a representative progression from complete worked solutions to independent performance."}, {"id": 10, "text": "Practice structure and amount: More or fewer practice items within the disclosed active time; repeated or varied examples; blocked, interleaved, or cumulative practice."}, {"id": 11, "text": "Self-explanation and reflection: With or without prompts to explain decisions, compare examples, justify answers, or reflect on instructional implications; prompts before or after feedback."}, {"id": 12, "text": "Personalization and adaptive sequencing: Fixed learning sequence and support for everyone; selection of practice, explanations, hints, or next steps based on learner responses or demonstrated performance."}, {"id": 13, "text": "Learning task response format: Selected-response questions; short-answer or written explanation prompts; classification, ordering, matching, or interactive problem-solving tasks common to digital learning."}, {"id": 14, "text": "Learning material presentation: Equivalent content presented in text, image/diagram, recorded demonstration, or interactive form; differences in visual organization or explanatory detail. No audio or video recording of participants is involved."}, {"id": 15, "text": "Instruction and practice length or pacing: Different amounts of explanatory content or guided activity and different timing or pacing within the approved pre-consent active-time options of 30, 60, 90, or 120 minutes and 1, 2, or 3 sessions."}], "countries": ["Afghanistan", "Albania", "Algeria", "American Samoa", "Andorra", "Angola", "Anguilla", "Antarctica", "Antigua & Barbuda", "Argentina", "Armenia", "Aruba", "Ascension Island", "Australia", "Austria", "Azerbaijan", "Bahamas", "Bahrain", "Bangladesh", "Barbados", "Belarus", "Belgium", "Belize", "Benin", "Bermuda", "Bhutan", "Bolivia", "Bosnia & Herzegovina", "Botswana", "Bouvet Island", "Brazil", "British Indian Ocean Territory", "British Virgin Islands", "Brunei", "Bulgaria", "Burkina Faso", "Burundi", "Cambodia", "Cameroon", "Canada", "Canary Islands", "Cape Verde", "Caribbean Netherlands", "Cayman Islands", "Central African Republic", "Ceuta & Melilla", "Chad", "Chile", "China", "Christmas Island", "Clipperton Island", "Cocos (Keeling) Islands", "Colombia", "Comoros", "Congo - Brazzaville", "Congo - Kinshasa", "Cook Islands", "Costa Rica", "Croatia", "Cuba", "Curaçao", "Cyprus", "Czechia", "Côte d’Ivoire", "Denmark", "Diego Garcia", "Djibouti", "Dominica", "Dominican Republic", "Ecuador", "Egypt", "El Salvador", "Equatorial Guinea", "Eritrea", "Estonia", "Eswatini", "Ethiopia", "Falkland Islands", "Faroe Islands", "Fiji", "Finland", "France", "French Guiana", "French Polynesia", "French Southern Territories", "Gabon", "Gambia", "Georgia", "Germany", "Ghana", "Gibraltar", "Greece", "Greenland", "Grenada", "Guadeloupe", "Guam", "Guatemala", "Guernsey", "Guinea", "Guinea-Bissau", "Guyana", "Haiti", "Heard & McDonald Islands", "Honduras", "Hong Kong SAR China", "Hungary", "Iceland", "India", "Indonesia", "Iran", "Iraq", "Ireland", "Isle of Man", "Israel", "Italy", "Jamaica", "Japan", "Jersey", "Jordan", "Kazakhstan", "Kenya", "Kiribati", "Kosovo", "Kuwait", "Kyrgyzstan", "Laos", "Latvia", "Lebanon", "Lesotho", "Liberia", "Libya", "Liechtenstein", "Lithuania", "Luxembourg", "Macao SAR China", "Madagascar", "Malawi", "Malaysia", "Maldives", "Mali", "Malta", "Marshall Islands", "Martinique", "Mauritania", "Mauritius", "Mayotte", "Mexico", "Micronesia", "Moldova", "Monaco", "Mongolia", "Montenegro", "Montserrat", "Morocco", "Mozambique", "Myanmar (Burma)", "Namibia", "Nauru", "Nepal", "Netherlands", "New Caledonia", "New Zealand", "Nicaragua", "Niger", "Nigeria", "Niue", "Norfolk Island", "North Korea", "North Macedonia", "Northern Mariana Islands", "Norway", "Oman", "Outlying Oceania", "Pakistan", "Palau", "Palestinian Territories", "Panama", "Papua New Guinea", "Paraguay", "Peru", "Philippines", "Pitcairn Islands", "Poland", "Portugal", "Puerto Rico", "Qatar", "Romania", "Russia", "Rwanda", "Réunion", "Samoa", "San Marino", "Sark", "Saudi Arabia", "Senegal", "Serbia", "Seychelles", "Sierra Leone", "Singapore", "Sint Maarten", "Slovakia", "Slovenia", "Solomon Islands", "Somalia", "South Africa", "South Georgia & South Sandwich Islands", "South Korea", "South Sudan", "Spain", "Sri Lanka", "St. Barthélemy", "St. Helena", "St. Kitts & Nevis", "St. Lucia", "St. Martin", "St. Pierre & Miquelon", "St. Vincent & Grenadines", "Sudan", "Suriname", "Svalbard & Jan Mayen", "Sweden", "Switzerland", "Syria", "São Tomé & Príncipe", "Taiwan", "Tajikistan", "Tanzania", "Thailand", "Timor-Leste", "Togo", "Tokelau", "Tonga", "Trinidad & Tobago", "Tristan da Cunha", "Tunisia", "Turkmenistan", "Turks & Caicos Islands", "Tuvalu", "Türkiye", "U.S. Outlying Islands", "U.S. Virgin Islands", "Uganda", "Ukraine", "United Arab Emirates", "United Kingdom", "United States", "Uruguay", "Uzbekistan", "Vanuatu", "Vatican City", "Venezuela", "Vietnam", "Wallis & Futuna", "Western Sahara", "Yemen", "Zambia", "Zimbabwe", "Åland Islands"]}$irb$::jsonb);

alter table public.studies
 add column learning_topic text,
 add column session_count integer,
 add column access_window text,
 add column variation_ids integer[] not null default '{}',
 add column learning_features text[] not null default '{}',
 add column materials_locked_at timestamptz;
alter table public.conditions add column if not exists internal_notes text not null default '';
alter table public.survey_questions add column bank_id integer, add column administration_purpose text;
alter table public.background_check_questions add column bank_id integer, add column administration_purpose text;
alter table public.study_consents
 add column affirmations jsonb,
 add column pre_consent_snapshot text;
alter table public.participants
 add column access_expires_at timestamptz,
 add column withdrawn_at timestamptz;
alter table public.researchers add column protocol_personnel_name text
 check (protocol_personnel_name in ('Gautam Yadav','Ken Koedinger','Elizabeth McLaughlin','Yue Wang'));
-- Preserve the approved PI identity: the protocol email, or the existing named PI administrator.
-- Other accounts require explicit verification in the researcher approval UI.
update public.researchers set protocol_personnel_name = 'Gautam Yadav'
where approval_status = 'approved' and (lower(email) = 'gyadav@andrew.cmu.edu' or
 (full_name = 'Gautam Yadav' and exists(select 1 from public.app_admins a where a.user_id=researchers.id)));

-- A permanent counting ledger prevents deletion/withdrawal from reopening protocol capacity.
create table private.irb_consent_ledger (
 study_id uuid not null, student_id uuid not null, first_consented_at timestamptz not null,
 primary key (study_id, student_id)
);
revoke all on private.irb_consent_ledger from public, anon, authenticated;
insert into private.irb_consent_ledger
 select study_id, student_id, min(consented_at) from public.study_consents group by study_id, student_id;

create table public.study_consent_declines (
 id uuid primary key default gen_random_uuid(),
 study_id uuid not null references public.studies(id), student_id uuid not null references public.students(id),
 consent_version integer not null check(consent_version=11),
 affirmations jsonb not null check(jsonb_typeof(affirmations)='array' and jsonb_array_length(affirmations)=3 and affirmations @> '["No"]'::jsonb and affirmations <@ '["Yes","No",""]'::jsonb),
 pre_consent_snapshot text not null, consent_text_snapshot text not null,
 decided_at timestamptz not null default now()
);
alter table public.study_consent_declines enable row level security;
revoke all on public.study_consent_declines from public,anon,authenticated;
grant select,insert on public.study_consent_declines to service_role;
create policy consent_declines_read on public.study_consent_declines for select to authenticated
 using(student_id=(select auth.uid()) or (select private.is_approved_study_researcher(study_id)));
grant select on public.study_consent_declines to authenticated;

create function private.irb_pre_consent(s public.studies) returns text
language sql immutable set search_path = '' as $$
 select 'LearnLab Learning Study' || E'\nCourse: ' || s.course_domain ||
 E'\nLearning topic: ' || s.learning_topic ||
 E'\nExpected active study time: ' || s.estimated_minutes || ' minutes' ||
 E'\nNumber of sessions: ' || s.session_count ||
 E'\nLearning materials available for: ' || s.access_window || ' after enrollment.' ||
 E'\n\nYou are invited to participate in a Carnegie Mellon University research study involving the learning topic shown above. Participation is voluntary, and there is no compensation.' ||
 E'\n\nPlease read the informed consent information on the next screen before deciding whether to participate.';
$$;

create function private.enforce_irb_study() returns trigger
language plpgsql security definer set search_path = '' as $$
declare config jsonb;
begin
 select document into config from private.irb_configuration;
 if tg_op = 'UPDATE' and old.materials_locked_at is not null then
   if (to_jsonb(new) - array['status','updated_at']) is distinct from
      (to_jsonb(old) - array['status','updated_at']) then
     raise exception 'Study materials are locked after launch. Create a new study for a revised design.';
   end if;
 end if;
 if new.course_domain not in (
   '05-823 E-Learning Design Principles and Methods', '05-738 Evidence-Based Educational Design',
   '05-840 Tools for Online Learning', '05-660 Interaction Design Fundamentals', 'Learnvia Calculus I', 'Learnvia Calculus II'
 ) or new.course_domain is null or new.learning_topic is null or
 length(trim(new.learning_topic)) not between 2 and 160 or (position('[' in new.learning_topic)>0 or position(']' in new.learning_topic)>0 or new.learning_topic ~ E'[<>\n\r]') or
 new.estimated_minutes is null or new.estimated_minutes not in (30,60,90,120) or
 new.session_count is null or new.session_count not in (1,2,3) or
 new.access_window is null or new.access_window not in ('3 weeks','1 month','2 months','3 months') or
 cardinality(new.variation_ids) = 0 or exists(select 1 from unnest(new.variation_ids) v where v not between 1 and 15) or
 not (new.learning_features <@ array['feedback','practice','examples']::text[]) then
   raise exception 'Select only the approved course, topic, time, sessions, access window, and Appendix B parameters.';
 end if;
 new.learning_topic := trim(new.learning_topic);
 new.title := 'LearnLab Learning Study: ' || new.learning_topic;
 new.description := private.irb_pre_consent(new);
 new.consent_text := config->>'consentText';
 new.consent_version := 11;
 new.irb_protocol := 'STUDY2026_00000371';
 new.course_topics := array[new.learning_topic];
 new.format := 'Online'; new.difficulty := 'beginner';
 new.prerequisites := 'Eligibility questions, when applicable, follow informed consent.';
 new.learning_outcomes := '{}';
 new.incentive_summary := 'Voluntary research · No compensation';
 new.eligibility_rules := '{}';
 new.has_background_check := true;
 if new.status = 'active' then
   if (select count(*) from public.conditions where study_id = new.id) < 2 or
      exists(select 1 from public.conditions where study_id = new.id and (trim(internal_notes) = '' or course_url !~ '^https://')) or
      not exists(select 1 from public.background_check_questions where study_id = new.id and bank_id = 2 and correct_answer = 'Yes') or
      exists(select 1 from public.background_check_questions where study_id = new.id and bank_id is null) or
      exists(select 1 from public.survey_questions q join public.conditions c on c.id=q.condition_id where c.study_id=new.id and q.bank_id is null) then
     raise exception 'Launch requires two documented instructional conditions and bank-only eligibility/surveys including English comprehension.';
   end if;
   new.materials_locked_at := coalesce(old.materials_locked_at, now());
 end if;
 return new;
end;
$$;
create trigger enforce_irb_study before insert or update on public.studies for each row execute function private.enforce_irb_study();

create function private.enforce_irb_material() returns trigger
language plpgsql security definer set search_path = '' as $$
declare sid uuid; locked timestamptz; q jsonb; config jsonb; opts jsonb; parent integer; feature text; bid integer;
begin
 if tg_table_name = 'survey_questions' then
   select study_id into sid from public.conditions where id = case when tg_op='DELETE' then old.condition_id else new.condition_id end;
 else
   sid := case when tg_op='DELETE' then old.study_id else new.study_id end;
 end if;
 -- Lock the study row so launch cannot race material edits.
 select materials_locked_at into locked from public.studies where id=sid for update;
 if locked is not null then raise exception 'Study materials are locked after launch.'; end if;
 if tg_table_name='conditions' then
   if tg_op='DELETE' then return old; end if;
   if trim(new.internal_notes)='' or new.course_url !~ '^https://' then raise exception 'Document the approved variations and provide an HTTPS material URL.'; end if;
   return new;
 end if;
 if tg_op='DELETE' then
   if tg_table_name='survey_questions' then
     if old.bank_id in (33,35) and exists(select 1 from public.survey_questions where condition_id=old.condition_id and survey_type=old.survey_type and bank_id=old.bank_id+1) then raise exception 'Remove the conditional follow-up first.'; end if;
   end if;
   if tg_table_name='background_check_questions' and old.bank_id=2 then raise exception 'English comprehension is required.'; end if;
   return old;
 end if;
 select document into config from private.irb_configuration;
 bid := new.bank_id;
 select item into q from jsonb_array_elements(config->'questions') item where (item->>'id')::int=bid;
 if q is null or bid=1 or coalesce((q->>'multipleVersions')::boolean,false) or
   (tg_table_name='background_check_questions' and not (q->>'screening')::boolean) then
   raise exception 'An approved bank item is required for this question use.';
 end if;
 if bid=3 and (new.administration_purpose is null or new.administration_purpose not in ('enrollment_administration','compliance')) then raise exception 'Jurisdiction requires an enrollment administration or compliance purpose.'; end if;
 parent := (q->>'parentId')::integer; feature := q->>'feature';
 if tg_table_name='survey_questions' then
   if parent is not null and not exists(select 1 from public.survey_questions where condition_id=new.condition_id and survey_type=new.survey_type and bank_id=parent) then raise exception 'Add the parent question first.'; end if;
   if feature is not null and not exists(select 1 from public.studies where id=sid and feature=any(learning_features)) then raise exception 'Question requires its learning activity feature.'; end if;
 end if;
 new.question_text := q->>'text';
 new.question_type := case when q->>'kind'='text' then 'short_text' else 'multiple_choice' end;
 opts := case when q->>'kind'='country' then config->'countries' else q->'choices' end;
 new.options_json := case when q->>'kind'='text' then null else jsonb_build_object('choices',opts) end;
 if tg_table_name='background_check_questions' then
   if bid=2 and new.correct_answer<>'Yes' then raise exception 'English comprehension requires Yes.'; end if;
   if new.correct_answer<>'' and exists(select 1 from unnest(string_to_array(new.correct_answer,'||')) a where not (opts ? a)) then raise exception 'Eligibility rules must use exact bank options.'; end if;
 end if;
 return new;
end;
$$;
create trigger enforce_irb_conditions before insert or update or delete on public.conditions for each row execute function private.enforce_irb_material();
create trigger enforce_irb_surveys before insert or update or delete on public.survey_questions for each row execute function private.enforce_irb_material();
create trigger enforce_irb_screeners before insert or update or delete on public.background_check_questions for each row execute function private.enforce_irb_material();

create unique index survey_bank_unique on public.survey_questions(condition_id,survey_type,bank_id) where bank_id is not null;
create unique index screener_bank_unique on public.background_check_questions(study_id,bank_id) where bank_id is not null;

create function private.enforce_irb_consent() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s public.studies%rowtype; config jsonb; already_counted boolean;
begin
 if tg_op='UPDATE' then
   if (to_jsonb(new)-'withdrawn_at') is distinct from (to_jsonb(old)-'withdrawn_at') or
      (old.withdrawn_at is not null and new.withdrawn_at is distinct from old.withdrawn_at) then
     raise exception 'Consent history is immutable; withdrawal cannot be reset.';
   end if;
   return new;
 end if;
 select * into s from public.studies where id=new.study_id for share;
 select document into config from private.irb_configuration;
 if s.status<>'active' or s.materials_locked_at is null or
   (s.enrollment_opens_at is not null and now()<s.enrollment_opens_at) or
   (s.enrollment_closes_at is not null and now()>s.enrollment_closes_at) or
   new.consent_version<>11 or s.consent_version<>11 or
   new.affirmations is distinct from '["Yes","Yes","Yes"]'::jsonb or
   new.consent_text_snapshot is distinct from config->>'consentText' or
   new.pre_consent_snapshot is distinct from private.irb_pre_consent(s) or
   new.irb_protocol_snapshot is distinct from 'STUDY2026_00000371' then
   raise exception 'Current study information and three explicit Yes affirmations are required.';
 end if;
 perform pg_advisory_xact_lock(3712026);
 already_counted := exists(select 1 from private.irb_consent_ledger where study_id=new.study_id and student_id=new.student_id);
 if not already_counted and (select count(*) from private.irb_consent_ledger)>=100000 then raise exception 'The protocol-wide consented-participant limit has been reached.'; end if;
 insert into private.irb_consent_ledger values(new.study_id,new.student_id,now()) on conflict do nothing;
 new.consented_at := now(); new.withdrawn_at := null;
 return new;
end;
$$;
create trigger enforce_irb_consent before insert or update on public.study_consents for each row execute function private.enforce_irb_consent();

create function private.enforce_irb_participant() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s public.studies%rowtype; c public.study_consents%rowtype;
begin
 if tg_op='INSERT' then
   select * into s from public.studies where id=new.study_id;
   select * into c from public.study_consents where study_id=new.study_id and student_id=new.student_auth_id and consent_version=11 and withdrawn_at is null;
   if c.id is null or c.affirmations is distinct from '["Yes","Yes","Yes"]'::jsonb then raise exception 'Current consent is required before enrollment.'; end if;
   new.consent_given_at := c.consented_at; new.consent_version := c.consent_version;
   new.created_at := now();
   new.access_expires_at := new.created_at + case s.access_window when '3 weeks' then interval '21 days' when '1 month' then interval '1 month' when '2 months' then interval '2 months' when '3 months' then interval '3 months' else null end;
   if new.access_expires_at is null then raise exception 'Approved access window is required.'; end if;
 elsif new.access_expires_at is distinct from old.access_expires_at or new.created_at is distinct from old.created_at or new.study_id is distinct from old.study_id or new.condition_id is distinct from old.condition_id or new.student_auth_id is distinct from old.student_auth_id then
   raise exception 'Enrollment assignment and access window are immutable.';
 end if;
 return new;
end;
$$;
create trigger enforce_irb_participant before insert or update on public.participants for each row execute function private.enforce_irb_participant();

create function private.record_irb_withdrawal() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 if new.withdrawn_at is not null then
   update public.participants set withdrawn_at=new.withdrawn_at where study_id=new.study_id and student_auth_id=new.student_id;
 end if;
 return new;
end;
$$;
create trigger record_irb_withdrawal after update of withdrawn_at on public.study_consents for each row execute function private.record_irb_withdrawal();
revoke all on function private.record_irb_withdrawal() from public,anon,authenticated;

-- Remove demographic processing from auth; existing data is retained pending the PI's retention decision.
create or replace function private.handle_new_auth_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 if coalesce(new.raw_user_meta_data->>'account_type','student')='researcher' then
   insert into public.researchers(id,email,full_name,approval_status) values(new.id,lower(new.email),coalesce(new.raw_user_meta_data->>'full_name',''),'pending') on conflict(id) do nothing;
 else
   insert into public.students(id,email,full_name) values(new.id,lower(new.email),coalesce(new.raw_user_meta_data->>'full_name','')) on conflict(id) do nothing;
 end if;
 return new;
end;
$$;

create or replace function private.is_approved_study_researcher(p_study_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
 select (select auth.uid()) is not null and exists(select 1 from public.study_researchers sr join public.researchers r on r.id=sr.researcher_id where sr.study_id=p_study_id and sr.researcher_id=(select auth.uid()) and r.approval_status='approved' and r.protocol_personnel_name in ('Gautam Yadav','Ken Koedinger','Elizabeth McLaughlin','Yue Wang'));
$$;

-- All design changes go through authenticated, bank-validating server APIs.
revoke insert, update, delete on public.studies, public.conditions, public.survey_questions, public.background_check_questions, public.study_researchers from authenticated;
revoke insert, update, delete on public.student_profiles, public.demographic_responses from public, anon, authenticated, service_role;
revoke delete on public.study_consents from service_role;
revoke all on function private.irb_pre_consent(public.studies), private.enforce_irb_study(), private.enforce_irb_material(), private.enforce_irb_consent(), private.enforce_irb_participant() from public, anon, authenticated;

-- Atomic study creation avoids partially created participant-facing designs.
create function public.create_irb_study(p_study jsonb, p_conditions jsonb, p_researcher_id uuid)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare s public.studies%rowtype; c jsonb; config jsonb; q jsonb; idx integer := 0;
begin
 if not exists(select 1 from public.researchers where id=p_researcher_id and approval_status='approved' and protocol_personnel_name is not null) then raise exception 'Named protocol personnel approval is required.'; end if;
 if jsonb_array_length(p_conditions)<2 then raise exception 'At least two conditions are required.'; end if;
 insert into public.studies(course_domain,learning_topic,estimated_minutes,session_count,access_window,variation_ids,learning_features,target_per_condition,enrollment_opens_at,enrollment_closes_at,title,description,consent_text,status)
 values(p_study->>'course_domain',p_study->>'learning_topic',(p_study->>'estimated_minutes')::int,(p_study->>'session_count')::int,p_study->>'access_window',array(select jsonb_array_elements_text(p_study->'variation_ids')::int),array(select jsonb_array_elements_text(p_study->'learning_features')),(p_study->>'target_per_condition')::int,(p_study->>'enrollment_opens_at')::timestamptz,(p_study->>'enrollment_closes_at')::timestamptz,'','','','draft') returning * into s;
 insert into public.study_researchers(study_id,researcher_id,role) values(s.id,p_researcher_id,'owner');
 for c in select * from jsonb_array_elements(p_conditions) loop
   insert into public.conditions(study_id,label,course_url,internal_notes,max_enrollments,display_order)
   values(s.id,trim(c->>'label'),trim(c->>'course_url'),trim(c->>'internal_notes'),coalesce((c->>'max_enrollments')::int,s.target_per_condition),idx);
   idx:=idx+1;
 end loop;
 insert into public.background_check_questions(study_id,bank_id,question_text,question_type,correct_answer,order_index)
 values(s.id,2,'','multiple_choice','Yes',0);
 return to_jsonb(s);
end;
$$;
revoke all on function public.create_irb_study(jsonb,jsonb,uuid) from public, anon, authenticated;
grant execute on function public.create_irb_study(jsonb,jsonb,uuid) to service_role;
grant select on private.irb_configuration to service_role;

-- Enrollment independently checks current consent, exact screening responses and seat capacity.
drop function public.enroll_student(uuid,uuid,text,int);
create function public.enroll_student(p_study_id uuid,p_student_auth_id uuid,p_email text,p_consent_version int,p_screener_answers jsonb default '{}')
returns table(participant_id uuid,condition_id uuid,already_enrolled boolean,reason text)
language plpgsql security invoker set search_path = '' as $$
declare s public.studies%rowtype; existing public.participants%rowtype; consent public.study_consents%rowtype;
 cid uuid; pid uuid; q public.background_check_questions%rowtype; response text;
begin
 select * into s from public.studies where id = p_study_id for update;
 if not found then return query select null::uuid,null::uuid,false,'not_found'; return; end if;
 select * into existing from public.participants where study_id=p_study_id and (student_auth_id=p_student_auth_id or lower(email)=lower(trim(p_email))) limit 1;
 if found then return query select existing.id,existing.condition_id,true,'already_enrolled'; return; end if;
 if s.status<>'active' or s.materials_locked_at is null or
   (s.enrollment_opens_at is not null and now()<s.enrollment_opens_at) or
   (s.enrollment_closes_at is not null and now()>s.enrollment_closes_at) then
   return query select null::uuid,null::uuid,false,'closed'; return;
 end if;
 if p_consent_version<>11 or s.consent_version<>p_consent_version then return query select null::uuid,null::uuid,false,'consent_version_mismatch'; return; end if;
 select * into consent from public.study_consents where study_id=p_study_id and student_id=p_student_auth_id and consent_version=p_consent_version and withdrawn_at is null;
 if consent.id is null or consent.affirmations is distinct from '["Yes","Yes","Yes"]'::jsonb then return query select null::uuid,null::uuid,false,'consent_required'; return; end if;
 if exists(select 1 from public.study_disqualifications where study_id=p_study_id and (student_id=p_student_auth_id or lower(student_email)=lower(trim(p_email)))) then return query select null::uuid,null::uuid,false,'ineligible'; return; end if;
 for q in select * from public.background_check_questions where study_id=p_study_id loop
   response:=p_screener_answers->>q.id::text;
   if response is null or response='' or not ((q.options_json->'choices') ? response) or
     (q.correct_answer<>'' and not (response=any(string_to_array(q.correct_answer,'||')))) then
     return query select null::uuid,null::uuid,false,'ineligible'; return;
   end if;
 end loop;
 select c.id into cid from public.conditions c left join public.participants p on p.condition_id=c.id
 where c.study_id=p_study_id group by c.id,c.max_enrollments,c.display_order
 having count(p.id)<coalesce(c.max_enrollments,s.target_per_condition)
 order by count(p.id),random() limit 1;
 if cid is null then return query select null::uuid,null::uuid,false,'full'; return; end if;
 insert into public.participants(study_id,condition_id,student_auth_id,email,consent_given_at,consent_version)
 values(p_study_id,cid,p_student_auth_id,lower(trim(p_email)),consent.consented_at,p_consent_version) returning id into pid;
 return query select pid,cid,false,'enrolled';
end;
$$;
revoke all on function public.enroll_student(uuid,uuid,text,int,jsonb) from public, anon, authenticated;
grant execute on function public.enroll_student(uuid,uuid,text,int,jsonb) to service_role;
commit;
