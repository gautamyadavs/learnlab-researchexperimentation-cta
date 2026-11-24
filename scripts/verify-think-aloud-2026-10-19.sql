do $$
declare sid uuid:='74be4e52-c1de-4bcd-87ca-cfa560449336';
begin
 if (select status from public.studies where id=sid)<>'closed' then raise exception 'Test study must be closed'; end if;
 if (select count(*) from public.participants where study_id=sid)<>4 then raise exception 'Expected four enrollments'; end if;
 if exists(select c.id from public.conditions c left join public.participants p on p.condition_id=c.id where c.study_id=sid group by c.id having count(p.id)<>2) then raise exception 'Expected balanced 2-2 assignment'; end if;
 if (select count(*) from public.study_consents where study_id=sid)<>5 then raise exception 'Expected five affirmative consents including screen-out'; end if;
 if exists(select 1 from public.study_consents c join public.studies s on s.id=c.study_id cross join private.irb_configuration cfg where c.study_id=sid and (c.affirmations<>'["Yes","Yes","Yes"]'::jsonb or c.consent_version<>11 or c.consent_text_snapshot<>(cfg.document->>'consentText') or c.pre_consent_snapshot<>private.irb_pre_consent(s))) then raise exception 'Consent snapshot or affirmation mismatch'; end if;
 if (select count(*) from public.study_consent_declines where study_id=sid and affirmations='["No","",""]'::jsonb)<>1 then raise exception 'Decline mismatch'; end if;
 if exists(select 1 from public.participants p join public.study_consents c on c.study_id=p.study_id and c.student_id=p.student_auth_id where p.study_id=sid and (p.consent_given_at<>c.consented_at or p.created_at<c.consented_at or p.access_expires_at<>p.created_at+interval '21 days' or not(p.completed_pre_survey and p.completed_course and p.completed_post_survey))) then raise exception 'Consent ordering, access date, or completion mismatch'; end if;
 if (select count(*) from public.screening_attempts where study_id=sid and outcome='passed')<>4 or (select count(*) from public.screening_attempts where study_id=sid and outcome='screened_out')<>1 then raise exception 'Screening audit count mismatch'; end if;
 if exists(select 1 from public.screening_attempts a join public.study_consents c on c.id=a.study_consent_id where a.study_id=sid and (a.student_id<>c.student_id or a.created_at<c.consented_at)) then raise exception 'Invalid consent-to-screening linkage'; end if;
 if exists(select 1 from public.participants where study_id=sid and (email like '%walkthrough-screenout@%' or email like '%walkthrough-decline@%')) then raise exception 'Negative branch enrolled'; end if;
 if (select count(*) from public.background_check_responses r join public.participants p on p.id=r.participant_id join public.background_check_questions q on q.id=r.question_id where p.study_id=sid and q.bank_id=2 and r.response_value='Yes')<>4 then raise exception 'Eligibility response count mismatch'; end if;
 if (select count(*) from public.survey_responses r join public.participants p on p.id=r.participant_id where p.study_id=sid)<>14 then raise exception 'Survey response count mismatch'; end if;
 if exists(
   with expected(suffix,bank,value) as (values
     ('learner-a',4,'Slightly familiar'),('learner-a',11,'Agree'),('learner-a',33,'No'),
     ('learner-b',4,'Very familiar'),('learner-b',11,'Disagree'),('learner-b',33,'Yes'),('learner-b',34,E'SYNTHETIC B: "slow", then recovered.\nSecond line retained.'),
     ('learner-c',4,'Not at all familiar'),('learner-c',11,'Strongly agree'),('learner-c',33,'No'),
     ('learner-d',4,'Extremely familiar'),('learner-d',11,'Strongly disagree'),('learner-d',33,'Yes'),('learner-d',34,E'SYNTHETIC D: comma, "quoted" response.\nSecond line.'))
   select 1 from expected e left join public.participants p on p.study_id=sid and p.email='20261019-walkthrough-'||e.suffix||'@learnlab-test.invalid'
   left join public.survey_questions q on q.condition_id=p.condition_id and q.bank_id=e.bank
   left join public.survey_responses r on r.participant_id=p.id and r.question_id=q.id where r.response_value is distinct from e.value
 ) then raise exception 'Saved bank answer differs from the browser input'; end if;
 if exists(select 1 from public.survey_responses r join public.survey_questions q on q.id=r.question_id join public.participants p on p.id=r.participant_id where p.study_id=sid and (q.condition_id<>p.condition_id or (q.bank_id=34 and p.email in ('20261019-walkthrough-learner-a@learnlab-test.invalid','20261019-walkthrough-learner-c@learnlab-test.invalid')))) then raise exception 'Cross-condition or hidden follow-up answer saved'; end if;
 if exists(select 1 from public.participants p join public.background_check_responses r on r.participant_id=p.id join public.screening_attempts a on a.participant_id=p.id where p.study_id=sid and p.email in ('20261019-walkthrough-learner-c@learnlab-test.invalid','20261019-walkthrough-learner-d@learnlab-test.invalid') and (p.created_at<>r.created_at or p.created_at<>a.created_at)) then raise exception 'New enrollment writes were not atomic'; end if;
 if exists(select 1 from public.demographic_responses d join public.participants p on p.id=d.participant_id where p.study_id=sid) then raise exception 'Unexpected demographic collection'; end if;
end$$;
select jsonb_build_object('verified',true,'study_id',s.id,'status',s.status,'participants',4,'consents',5,'declines',1,'screened_out',1,'survey_responses',14,'balance',(select jsonb_object_agg(c.label,n) from (select c.id,c.label,count(p.id) n from public.conditions c left join public.participants p on p.condition_id=c.id where c.study_id=s.id group by c.id) c)) as result from public.studies s where s.id='74be4e52-c1de-4bcd-87ca-cfa560449336';
