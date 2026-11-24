begin;

-- A successful enrollment must never omit its eligibility answers or audit event.
create or replace function public.enroll_student(p_study_id uuid,p_student_auth_id uuid,p_email text,p_consent_version int,p_screener_answers jsonb default '{}')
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
     insert into public.study_disqualifications(study_id,student_id,student_email)
       values(p_study_id,p_student_auth_id,lower(trim(p_email))) on conflict(study_id,student_email) do nothing;
     insert into public.screening_attempts(study_id,student_id,student_email,study_consent_id,outcome,reason,answers_json)
       values(p_study_id,p_student_auth_id,lower(trim(p_email)),consent.id,'screened_out','screener_mismatch',p_screener_answers);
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
 -- Commit assignment, eligibility answers, and the linked audit event together.
 insert into public.background_check_responses(participant_id,question_id,response_value)
   select pid,bq.id,p_screener_answers->>bq.id::text from public.background_check_questions bq where bq.study_id=p_study_id;
 insert into public.screening_attempts(study_id,student_id,student_email,study_consent_id,participant_id,outcome,reason,answers_json)
   values(p_study_id,p_student_auth_id,lower(trim(p_email)),consent.id,pid,'passed','enrolled',p_screener_answers);
 return query select pid,cid,false,'enrolled';
end;
$$;

-- Research answers and their completion flag are one transaction. Locking the
-- enrollment also serializes retries and prevents completed responses changing.
create function public.record_student_progress(p_participant_id uuid,p_student_auth_id uuid,p_email text,p_action text,p_responses jsonb default '{}')
returns void language plpgsql security invoker set search_path = '' as $$
declare p public.participants%rowtype; q public.survey_questions%rowtype; phase text;
 response text; parent_response text; applies boolean;
begin
 select * into p from public.participants where id=p_participant_id for update;
 if p.id is null or not (p.student_auth_id=p_student_auth_id or lower(p.email)=lower(trim(p_email))) then raise exception 'Enrollment not found.'; end if;
 if p.withdrawn_at is not null or p.access_expires_at is null or p.access_expires_at<=now() then raise exception 'Research activity is no longer available.'; end if;
 if p_action not in ('pre_survey','course_complete','post_survey') then raise exception 'Invalid progress action.'; end if;
 if p_action in ('course_complete','post_survey') and not p.completed_pre_survey and exists(select 1 from public.survey_questions where condition_id=p.condition_id and survey_type='pre') then raise exception 'Complete the pre-survey first.'; end if;
 if p_action='post_survey' and not p.completed_course then raise exception 'Complete the learning activity first.'; end if;
 if p_action='course_complete' then
   update public.participants set completed_course=true where id=p.id;
   return;
 end if;
 phase:=case when p_action='pre_survey' then 'pre' else 'post' end;
 if jsonb_typeof(p_responses)<>'object' then raise exception 'Invalid survey responses.'; end if;
 if exists(select 1 from jsonb_object_keys(p_responses) k where not exists(select 1 from public.survey_questions where id::text=k and condition_id=p.condition_id and survey_type=phase)) then raise exception 'Invalid survey question.'; end if;
 -- Retries acknowledge the committed survey, without replacing finalized answers.
 if (phase='pre' and p.completed_pre_survey) or (phase='post' and p.completed_post_survey) then return; end if;
 for q in select * from public.survey_questions where condition_id=p.condition_id and survey_type=phase loop
   response:=p_responses->>q.id::text;
   applies:=true;
   if q.bank_id in (34,36) then
     select p_responses->>id::text into parent_response from public.survey_questions where condition_id=p.condition_id and survey_type=phase and bank_id=case when q.bank_id=34 then 33 else 35 end;
     applies:=coalesce(parent_response='Yes',false);
   end if;
   if not applies then continue; end if;
   if q.is_required and coalesce(trim(response),'')='' then raise exception 'Please answer every required question.'; end if;
   if response is not null and response<>'' and ((q.question_type='short_text' and length(response)>10000) or (q.question_type<>'short_text' and not coalesce((q.options_json->'choices') ? response,false))) then raise exception 'Invalid survey response.'; end if;
   if response is not null then
     insert into public.survey_responses(participant_id,question_id,response_value) values(p.id,q.id,response);
   end if;
 end loop;
 if phase='pre' then update public.participants set completed_pre_survey=true where id=p.id;
 else update public.participants set completed_post_survey=true where id=p.id; end if;
end;
$$;
revoke all on function public.record_student_progress(uuid,uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.record_student_progress(uuid,uuid,text,text,jsonb) to service_role;
commit;
