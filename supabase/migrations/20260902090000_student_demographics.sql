alter table public.student_profiles
  drop column if exists education_level,
  drop column if exists field_of_study,
  drop column if exists prior_experience,
  drop column if exists interests,
  drop column if exists domain_experience,
  drop column if exists language_needs,
  drop column if exists device_access,
  drop column if exists availability,
  add column if not exists birth_month smallint,
  add column if not exists birth_year smallint,
  add column if not exists current_education_stage text,
  add column if not exists highest_education_level text;

alter table public.student_profiles
  drop constraint if exists student_profiles_birth_month_check,
  drop constraint if exists student_profiles_birth_year_check,
  drop constraint if exists student_profiles_current_education_stage_check,
  drop constraint if exists student_profiles_highest_education_level_check;

alter table public.student_profiles
  add constraint student_profiles_birth_month_check
    check (birth_month is null or birth_month between 1 and 12),
  add constraint student_profiles_birth_year_check
    check (birth_year is null or birth_year between 1900 and 2100),
  add constraint student_profiles_current_education_stage_check
    check (current_education_stage is null or current_education_stage in (
      'high_school', 'vocational', 'undergraduate', 'graduate', 'professional',
      'not_enrolled', 'other', 'prefer_not_to_say'
    )),
  add constraint student_profiles_highest_education_level_check
    check (highest_education_level is null or highest_education_level in (
      'less_than_high_school', 'high_school', 'vocational_certificate', 'associate',
      'bachelors', 'masters', 'professional_degree', 'doctorate', 'other',
      'prefer_not_to_say'
    ));

alter table public.demographic_responses
  drop column if exists age_range,
  drop column if exists gender,
  drop column if exists education_level,
  drop column if exists field_of_study,
  drop column if exists prior_experience,
  add column if not exists age_at_enrollment smallint,
  add column if not exists current_education_stage text,
  add column if not exists highest_education_level text;

alter table public.demographic_responses
  drop constraint if exists demographic_responses_age_at_enrollment_check,
  drop constraint if exists demographic_responses_current_education_stage_check,
  drop constraint if exists demographic_responses_highest_education_level_check;

alter table public.demographic_responses
  add constraint demographic_responses_age_at_enrollment_check
    check (age_at_enrollment is null or age_at_enrollment between 18 and 120),
  add constraint demographic_responses_current_education_stage_check
    check (current_education_stage is null or current_education_stage in (
      'high_school', 'vocational', 'undergraduate', 'graduate', 'professional',
      'not_enrolled', 'other', 'prefer_not_to_say'
    )),
  add constraint demographic_responses_highest_education_level_check
    check (highest_education_level is null or highest_education_level in (
      'less_than_high_school', 'high_school', 'vocational_certificate', 'associate',
      'bachelors', 'masters', 'professional_degree', 'doctorate', 'other',
      'prefer_not_to_say'
    ));

alter table public.screening_attempts
  drop constraint if exists screening_attempts_outcome_check;
alter table public.screening_attempts
  add constraint screening_attempts_outcome_check
  check (outcome in (
    'passed', 'screened_out', 'profile_required', 'account_details_required', 'closed', 'full'
  ));

create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  account_type text := coalesce(new.raw_user_meta_data ->> 'account_type', 'student');
  display_name text := coalesce(new.raw_user_meta_data ->> 'full_name', '');
  birth_month_text text := new.raw_user_meta_data ->> 'birth_month';
  birth_year_text text := new.raw_user_meta_data ->> 'birth_year';
  education_stage text := new.raw_user_meta_data ->> 'current_education_stage';
  education_level text := new.raw_user_meta_data ->> 'highest_education_level';
  birth_month_value int;
  birth_year_value int;
  age_value int;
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

    if birth_month_text ~ '^[0-9]{1,2}$' and birth_year_text ~ '^[0-9]{4}$' then
      birth_month_value := birth_month_text::int;
      birth_year_value := birth_year_text::int;
      if birth_month_value between 1 and 12 and birth_year_value between 1900 and 2100 then
        age_value := extract(year from age(
          current_date,
          make_date(birth_year_value, birth_month_value, 1)
        ))::int;
      end if;
    end if;

    if age_value between 18 and 120
      and education_stage in (
        'high_school', 'vocational', 'undergraduate', 'graduate', 'professional',
        'not_enrolled', 'other', 'prefer_not_to_say'
      )
      and education_level in (
        'less_than_high_school', 'high_school', 'vocational_certificate', 'associate',
        'bachelors', 'masters', 'professional_degree', 'doctorate', 'other',
        'prefer_not_to_say'
      )
    then
      insert into public.student_profiles (
        id,
        email,
        birth_month,
        birth_year,
        current_education_stage,
        highest_education_level
      ) values (
        new.id,
        lower(new.email),
        birth_month_value,
        birth_year_value,
        education_stage,
        education_level
      )
      on conflict (id) do update set
        email = excluded.email,
        birth_month = excluded.birth_month,
        birth_year = excluded.birth_year,
        current_education_stage = excluded.current_education_stage,
        highest_education_level = excluded.highest_education_level;
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.handle_new_auth_user() from public, anon, authenticated;
revoke insert, update, delete on public.student_profiles from authenticated;

create or replace function public.enroll_student(
  p_study_id uuid,
  p_student_auth_id uuid,
  p_email text,
  p_consent_version int
)
returns table (
  participant_id uuid,
  condition_id uuid,
  already_enrolled boolean,
  reason text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_study public.studies%rowtype;
  v_existing public.participants%rowtype;
  v_demographics public.student_profiles%rowtype;
  v_condition_id uuid;
  v_participant_id uuid;
  v_age int;
begin
  select * into v_study
  from public.studies
  where id = p_study_id
  for update;

  if not found then
    return query select null::uuid, null::uuid, false, 'not_found';
    return;
  end if;

  if v_study.status <> 'active' then
    return query select null::uuid, null::uuid, false, 'closed';
    return;
  end if;

  if v_study.enrollment_opens_at is not null and now() < v_study.enrollment_opens_at then
    return query select null::uuid, null::uuid, false, 'opens_soon';
    return;
  end if;

  if v_study.enrollment_closes_at is not null and now() > v_study.enrollment_closes_at then
    return query select null::uuid, null::uuid, false, 'closed';
    return;
  end if;

  if p_consent_version <> v_study.consent_version then
    return query select null::uuid, null::uuid, false, 'consent_version_mismatch';
    return;
  end if;

  select * into v_existing
  from public.participants
  where study_id = p_study_id
    and (student_auth_id = p_student_auth_id or lower(email) = lower(trim(p_email)))
  limit 1;

  if found then
    return query select v_existing.id, v_existing.condition_id, true, 'already_enrolled';
    return;
  end if;

  select * into v_demographics
  from public.student_profiles
  where id = p_student_auth_id;

  if not found
    or v_demographics.birth_month is null
    or v_demographics.birth_year is null
    or v_demographics.current_education_stage is null
    or v_demographics.highest_education_level is null
  then
    return query select null::uuid, null::uuid, false, 'account_details_required';
    return;
  end if;

  v_age := extract(year from age(
    current_date,
    make_date(v_demographics.birth_year, v_demographics.birth_month, 1)
  ))::int;

  if v_age < 18 or v_age > 120 then
    return query select null::uuid, null::uuid, false, 'account_details_required';
    return;
  end if;

  if (v_study.eligibility_rules ->> 'min_age') ~ '^[0-9]+$'
    and v_age < (v_study.eligibility_rules ->> 'min_age')::int
  then
    return query select null::uuid, null::uuid, false, 'ineligible';
    return;
  end if;

  if (v_study.eligibility_rules ->> 'max_age') ~ '^[0-9]+$'
    and v_age > (v_study.eligibility_rules ->> 'max_age')::int
  then
    return query select null::uuid, null::uuid, false, 'ineligible';
    return;
  end if;

  if jsonb_typeof(v_study.eligibility_rules -> 'current_education_stages') = 'array'
    and jsonb_array_length(v_study.eligibility_rules -> 'current_education_stages') > 0
    and not ((v_study.eligibility_rules -> 'current_education_stages') ? v_demographics.current_education_stage)
  then
    return query select null::uuid, null::uuid, false, 'ineligible';
    return;
  end if;

  if jsonb_typeof(v_study.eligibility_rules -> 'highest_education_levels') = 'array'
    and jsonb_array_length(v_study.eligibility_rules -> 'highest_education_levels') > 0
    and not ((v_study.eligibility_rules -> 'highest_education_levels') ? v_demographics.highest_education_level)
  then
    return query select null::uuid, null::uuid, false, 'ineligible';
    return;
  end if;

  select c.id into v_condition_id
  from public.conditions c
  left join public.participants p on p.condition_id = c.id
  where c.study_id = p_study_id
  group by c.id, c.max_enrollments, c.display_order
  having c.max_enrollments is null or count(p.id) < c.max_enrollments
  order by count(p.id) asc, c.display_order asc, random()
  limit 1;

  if v_condition_id is null then
    return query select null::uuid, null::uuid, false, 'full';
    return;
  end if;

  insert into public.participants (
    study_id,
    condition_id,
    student_auth_id,
    email,
    consent_given_at,
    consent_version
  ) values (
    p_study_id,
    v_condition_id,
    p_student_auth_id,
    lower(trim(p_email)),
    now(),
    p_consent_version
  )
  returning id into v_participant_id;

  insert into public.demographic_responses (
    participant_id,
    age_at_enrollment,
    current_education_stage,
    highest_education_level
  ) values (
    v_participant_id,
    v_age,
    v_demographics.current_education_stage,
    v_demographics.highest_education_level
  );

  return query select v_participant_id, v_condition_id, false, 'enrolled';
exception
  when unique_violation then
    select * into v_existing
    from public.participants
    where study_id = p_study_id
      and (student_auth_id = p_student_auth_id or lower(email) = lower(trim(p_email)))
    limit 1;

    return query select v_existing.id, v_existing.condition_id, true, 'already_enrolled';
end;
$$;

revoke all on function public.enroll_student(uuid, uuid, text, int) from public, anon, authenticated;
grant execute on function public.enroll_student(uuid, uuid, text, int) to service_role;
