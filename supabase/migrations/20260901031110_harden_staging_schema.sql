create schema if not exists private;

revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

alter default privileges for role postgres in schema public
  revoke select, insert, update, delete on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke execute on functions from public, anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke usage, select on sequences from anon, authenticated, service_role;

drop trigger if exists studies_updated_at on public.studies;
drop trigger if exists student_profiles_updated_at on public.student_profiles;
drop trigger if exists on_auth_user_created on auth.users;

create or replace function private.update_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  account_type text := coalesce(new.raw_user_meta_data ->> 'account_type', 'student');
  display_name text := coalesce(new.raw_user_meta_data ->> 'full_name', '');
begin
  if account_type = 'researcher' then
    insert into public.researchers (id, email, full_name, approval_status)
    values (new.id, lower(new.email), display_name, 'pending')
    on conflict (id) do update set
      email = excluded.email,
      full_name = excluded.full_name;
  else
    insert into public.students (id, email, full_name)
    values (new.id, lower(new.email), display_name)
    on conflict (id) do update set
      email = excluded.email,
      full_name = excluded.full_name;
  end if;
  return new;
end;
$$;

create trigger studies_updated_at
  before update on public.studies
  for each row execute function private.update_updated_at();

create trigger student_profiles_updated_at
  before update on public.student_profiles
  for each row execute function private.update_updated_at();

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_auth_user();

revoke all on function private.update_updated_at() from public, anon, authenticated;
revoke all on function private.handle_new_auth_user() from public, anon, authenticated;

drop function if exists public.update_updated_at();
drop function if exists public.handle_new_auth_user();

create or replace function private.is_approved_study_researcher(p_study_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null and exists (
    select 1
    from public.study_researchers sr
    join public.researchers r on r.id = sr.researcher_id
    where sr.study_id = p_study_id
      and sr.researcher_id = (select auth.uid())
      and r.approval_status = 'approved'
  );
$$;

create or replace function private.is_app_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null and exists (
    select 1
    from public.app_admins
    where user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_approved_study_researcher(uuid) from public, anon, authenticated;
revoke all on function private.is_app_admin() from public, anon, authenticated;
grant execute on function private.is_approved_study_researcher(uuid) to authenticated, service_role;
grant execute on function private.is_app_admin() to authenticated, service_role;

drop policy if exists researchers_self_read on public.researchers;
drop policy if exists researchers_admin_read on public.researchers;
drop policy if exists app_admins_self_read on public.app_admins;
drop policy if exists approval_events_admin_read on public.researcher_approval_events;
drop policy if exists students_self_read on public.students;
drop policy if exists students_self_update on public.students;
drop policy if exists studies_public_read on public.studies;
drop policy if exists studies_researcher_manage on public.studies;
drop policy if exists study_researchers_member_read on public.study_researchers;
drop policy if exists conditions_researcher_manage on public.conditions;
drop policy if exists survey_questions_researcher_manage on public.survey_questions;
drop policy if exists screener_questions_researcher_manage on public.background_check_questions;
drop policy if exists participants_researcher_read on public.participants;
drop policy if exists participants_student_read on public.participants;
drop policy if exists demographics_researcher_read on public.demographic_responses;
drop policy if exists demographics_student_read on public.demographic_responses;
drop policy if exists survey_responses_researcher_read on public.survey_responses;
drop policy if exists survey_responses_student_read on public.survey_responses;
drop policy if exists screener_responses_researcher_read on public.background_check_responses;
drop policy if exists screener_responses_student_read on public.background_check_responses;
drop policy if exists disqualifications_researcher_read on public.study_disqualifications;
drop policy if exists disqualifications_student_read on public.study_disqualifications;
drop policy if exists student_profiles_self on public.student_profiles;
drop policy if exists screening_attempts_researcher_read on public.screening_attempts;
drop policy if exists screening_attempts_student_read on public.screening_attempts;

create policy researchers_read on public.researchers
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_app_admin()));

create policy app_admins_self_read on public.app_admins
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy approval_events_admin_read on public.researcher_approval_events
  for select to authenticated
  using ((select private.is_app_admin()));

create policy students_self_read on public.students
  for select to authenticated
  using (id = (select auth.uid()));

create policy students_self_update on public.students
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy studies_anon_read on public.studies
  for select to anon
  using (status = 'active');

create policy studies_authenticated_read on public.studies
  for select to authenticated
  using (status = 'active' or (select private.is_approved_study_researcher(id)));

create policy studies_researcher_update on public.studies
  for update to authenticated
  using ((select private.is_approved_study_researcher(id)))
  with check ((select private.is_approved_study_researcher(id)));

create policy studies_researcher_delete on public.studies
  for delete to authenticated
  using ((select private.is_approved_study_researcher(id)));

create policy study_researchers_member_read on public.study_researchers
  for select to authenticated
  using (
    researcher_id = (select auth.uid())
    and exists (
      select 1
      from public.researchers r
      where r.id = (select auth.uid())
        and r.approval_status = 'approved'
    )
  );

create policy conditions_researcher_manage on public.conditions
  for all to authenticated
  using ((select private.is_approved_study_researcher(study_id)))
  with check ((select private.is_approved_study_researcher(study_id)));

create policy survey_questions_researcher_manage on public.survey_questions
  for all to authenticated
  using (
    exists (
      select 1
      from public.conditions c
      where c.id = condition_id
        and (select private.is_approved_study_researcher(c.study_id))
    )
  )
  with check (
    exists (
      select 1
      from public.conditions c
      where c.id = condition_id
        and (select private.is_approved_study_researcher(c.study_id))
    )
  );

create policy screener_questions_researcher_manage on public.background_check_questions
  for all to authenticated
  using ((select private.is_approved_study_researcher(study_id)))
  with check ((select private.is_approved_study_researcher(study_id)));

create policy participants_read on public.participants
  for select to authenticated
  using (
    (select private.is_approved_study_researcher(study_id))
    or student_auth_id = (select auth.uid())
    or lower(email) = lower(coalesce((select auth.jwt()) ->> 'email', ''))
  );

create policy demographics_read on public.demographic_responses
  for select to authenticated
  using (
    exists (
      select 1
      from public.participants p
      where p.id = participant_id
        and (
          (select private.is_approved_study_researcher(p.study_id))
          or p.student_auth_id = (select auth.uid())
        )
    )
  );

create policy survey_responses_read on public.survey_responses
  for select to authenticated
  using (
    exists (
      select 1
      from public.participants p
      where p.id = participant_id
        and (
          (select private.is_approved_study_researcher(p.study_id))
          or p.student_auth_id = (select auth.uid())
        )
    )
  );

create policy screener_responses_read on public.background_check_responses
  for select to authenticated
  using (
    exists (
      select 1
      from public.participants p
      where p.id = participant_id
        and (
          (select private.is_approved_study_researcher(p.study_id))
          or p.student_auth_id = (select auth.uid())
        )
    )
  );

create policy disqualifications_read on public.study_disqualifications
  for select to authenticated
  using (
    (select private.is_approved_study_researcher(study_id))
    or student_id = (select auth.uid())
    or lower(student_email) = lower(coalesce((select auth.jwt()) ->> 'email', ''))
  );

create policy student_profiles_self on public.student_profiles
  for all to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy screening_attempts_read on public.screening_attempts
  for select to authenticated
  using (
    (select private.is_approved_study_researcher(study_id))
    or student_id = (select auth.uid())
    or lower(student_email) = lower(coalesce((select auth.jwt()) ->> 'email', ''))
  );

drop function if exists public.is_approved_study_researcher(uuid);
drop function if exists public.is_app_admin();

alter table public.api_rate_limits set schema private;

create or replace function public.take_api_rate_limit(
  p_bucket_key text,
  p_limit int,
  p_window_seconds int
)
returns table (
  allowed boolean,
  request_count int,
  reset_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_request_count int;
  v_window_ends_at timestamptz;
begin
  if length(trim(p_bucket_key)) = 0 or p_limit < 1 or p_window_seconds < 1 then
    raise exception 'Invalid rate-limit configuration';
  end if;

  insert into private.api_rate_limits (
    bucket_key,
    request_count,
    window_ends_at,
    updated_at
  ) values (
    p_bucket_key,
    1,
    v_now + make_interval(secs => p_window_seconds),
    v_now
  )
  on conflict (bucket_key) do update set
    request_count = case
      when private.api_rate_limits.window_ends_at <= v_now then 1
      else private.api_rate_limits.request_count + 1
    end,
    window_ends_at = case
      when private.api_rate_limits.window_ends_at <= v_now
        then v_now + make_interval(secs => p_window_seconds)
      else private.api_rate_limits.window_ends_at
    end,
    updated_at = v_now
  returning private.api_rate_limits.request_count, private.api_rate_limits.window_ends_at
  into v_request_count, v_window_ends_at;

  return query
    select v_request_count <= p_limit, v_request_count, v_window_ends_at;
end;
$$;

revoke all on table private.api_rate_limits from public, anon, authenticated;
revoke all on function public.take_api_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function public.take_api_rate_limit(text, int, int) to service_role;

create index app_admins_created_by_idx
  on public.app_admins (created_by);
create index background_check_questions_study_id_idx
  on public.background_check_questions (study_id);
create index background_check_responses_question_id_idx
  on public.background_check_responses (question_id);
create index conditions_study_id_idx
  on public.conditions (study_id);
create index participants_student_auth_id_idx
  on public.participants (student_auth_id);
create index researcher_approval_events_changed_by_idx
  on public.researcher_approval_events (changed_by);
create index researcher_approval_events_researcher_id_idx
  on public.researcher_approval_events (researcher_id);
create index researchers_approved_by_idx
  on public.researchers (approved_by);
create index screening_attempts_participant_id_idx
  on public.screening_attempts (participant_id);
create index study_disqualifications_student_id_idx
  on public.study_disqualifications (student_id);
create index study_researchers_researcher_id_idx
  on public.study_researchers (researcher_id);
create index survey_questions_condition_id_idx
  on public.survey_questions (condition_id);
create index survey_responses_question_id_idx
  on public.survey_responses (question_id);
