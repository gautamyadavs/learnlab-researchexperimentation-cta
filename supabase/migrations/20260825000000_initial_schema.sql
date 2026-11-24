create extension if not exists "pgcrypto";

create table public.researchers (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  approval_status text not null default 'pending'
    check (approval_status in ('pending', 'approved', 'suspended')),
  approved_at timestamptz,
  approved_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.app_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.researcher_approval_events (
  id uuid primary key default gen_random_uuid(),
  researcher_id uuid not null references public.researchers(id) on delete cascade,
  changed_by uuid not null references auth.users(id) on delete restrict,
  status text not null check (status in ('pending', 'approved', 'suspended')),
  note text,
  created_at timestamptz not null default now()
);

create table public.students (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  created_at timestamptz not null default now()
);

create table public.studies (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  consent_text text not null default '',
  status text not null default 'draft'
    check (status in ('draft', 'active', 'paused', 'closed')),
  target_per_condition int not null default 50 check (target_per_condition > 0),
  has_background_check boolean not null default false,
  course_domain text not null default 'General',
  course_topics text[] not null default '{}',
  difficulty text not null default 'beginner'
    check (difficulty in ('beginner', 'intermediate', 'advanced')),
  estimated_minutes int check (estimated_minutes is null or estimated_minutes > 0),
  format text not null default 'Self-paced',
  prerequisites text not null default '',
  learning_outcomes text[] not null default '{}',
  incentive_summary text not null default 'Free course access',
  enrollment_opens_at timestamptz,
  enrollment_closes_at timestamptz,
  irb_protocol text not null default '',
  consent_version int not null default 1 check (consent_version > 0),
  eligibility_rules jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (enrollment_closes_at is null or enrollment_opens_at is null or enrollment_closes_at > enrollment_opens_at)
);

create table public.study_researchers (
  study_id uuid not null references public.studies(id) on delete cascade,
  researcher_id uuid not null references public.researchers(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'collaborator')),
  created_at timestamptz not null default now(),
  primary key (study_id, researcher_id)
);

create table public.conditions (
  id uuid primary key default gen_random_uuid(),
  study_id uuid not null references public.studies(id) on delete cascade,
  label text not null,
  course_url text not null,
  internal_notes text not null default '',
  max_enrollments int check (max_enrollments is null or max_enrollments > 0),
  display_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.survey_questions (
  id uuid primary key default gen_random_uuid(),
  condition_id uuid not null references public.conditions(id) on delete cascade,
  survey_type text not null check (survey_type in ('pre', 'post')),
  question_text text not null,
  question_type text not null
    check (question_type in ('multiple_choice', 'checkbox', 'likert', 'short_text')),
  options_json jsonb,
  is_required boolean not null default true,
  order_index int not null default 0,
  created_at timestamptz not null default now()
);

create table public.background_check_questions (
  id uuid primary key default gen_random_uuid(),
  study_id uuid not null references public.studies(id) on delete cascade,
  question_text text not null,
  question_type text not null
    check (question_type in ('multiple_choice', 'checkbox', 'likert', 'short_text')),
  options_json jsonb,
  correct_answer text not null default '',
  order_index int not null default 0,
  created_at timestamptz not null default now()
);

create table public.participants (
  id uuid primary key default gen_random_uuid(),
  study_id uuid not null references public.studies(id) on delete cascade,
  condition_id uuid references public.conditions(id) on delete restrict,
  student_auth_id uuid references public.students(id) on delete set null,
  student_id uuid not null default gen_random_uuid(),
  email text not null,
  consent_given_at timestamptz,
  consent_version int not null default 1,
  completed_pre_survey boolean not null default false,
  completed_course boolean not null default false,
  completed_post_survey boolean not null default false,
  created_at timestamptz not null default now(),
  unique (study_id, email)
);

create unique index participants_study_student_auth_unique
  on public.participants (study_id, student_auth_id)
  where student_auth_id is not null;
create index participants_condition_id_idx on public.participants (condition_id);
create index participants_study_id_idx on public.participants (study_id);

create table public.demographic_responses (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null unique references public.participants(id) on delete cascade,
  age_range text,
  gender text,
  education_level text,
  field_of_study text,
  prior_experience int check (prior_experience between 1 and 5),
  created_at timestamptz not null default now()
);

create table public.survey_responses (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  question_id uuid not null references public.survey_questions(id) on delete cascade,
  response_value text,
  created_at timestamptz not null default now(),
  unique (participant_id, question_id)
);

create table public.background_check_responses (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  question_id uuid not null references public.background_check_questions(id) on delete cascade,
  response_value text not null default '',
  created_at timestamptz not null default now(),
  unique (participant_id, question_id)
);

create table public.study_disqualifications (
  id uuid primary key default gen_random_uuid(),
  study_id uuid not null references public.studies(id) on delete cascade,
  student_id uuid references public.students(id) on delete set null,
  student_email text not null,
  disqualified_at timestamptz not null default now(),
  unique (study_id, student_email)
);

create table public.student_profiles (
  id uuid primary key references public.students(id) on delete cascade,
  email text not null unique,
  education_level text,
  field_of_study text,
  prior_experience int check (prior_experience is null or prior_experience between 1 and 5),
  interests text[] not null default '{}',
  domain_experience jsonb not null default '{}'::jsonb,
  language_needs text,
  device_access text,
  availability text,
  updated_at timestamptz not null default now()
);

create table public.screening_attempts (
  id uuid primary key default gen_random_uuid(),
  study_id uuid not null references public.studies(id) on delete cascade,
  student_id uuid references public.students(id) on delete set null,
  student_email text not null,
  participant_id uuid references public.participants(id) on delete set null,
  outcome text not null
    check (outcome in ('passed', 'screened_out', 'profile_required', 'closed', 'full')),
  reason text,
  answers_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index screening_attempts_study_id_idx on public.screening_attempts (study_id);
create index screening_attempts_student_id_idx on public.screening_attempts (student_id);

create table public.api_rate_limits (
  bucket_key text primary key,
  request_count int not null default 0 check (request_count > 0),
  window_ends_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create index api_rate_limits_window_ends_at_idx
  on public.api_rate_limits (window_ends_at);

create or replace function public.update_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger studies_updated_at
  before update on public.studies
  for each row execute function public.update_updated_at();

create trigger student_profiles_updated_at
  before update on public.student_profiles
  for each row execute function public.update_updated_at();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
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
set search_path = public
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_request_count int;
  v_window_ends_at timestamptz;
begin
  if length(trim(p_bucket_key)) = 0 or p_limit < 1 or p_window_seconds < 1 then
    raise exception 'Invalid rate-limit configuration';
  end if;

  insert into public.api_rate_limits (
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
      when public.api_rate_limits.window_ends_at <= v_now then 1
      else public.api_rate_limits.request_count + 1
    end,
    window_ends_at = case
      when public.api_rate_limits.window_ends_at <= v_now
        then v_now + make_interval(secs => p_window_seconds)
      else public.api_rate_limits.window_ends_at
    end,
    updated_at = v_now
  returning public.api_rate_limits.request_count, public.api_rate_limits.window_ends_at
  into v_request_count, v_window_ends_at;

  return query select v_request_count <= p_limit, v_request_count, v_window_ends_at;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

create or replace function public.is_approved_study_researcher(p_study_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.study_researchers sr
    join public.researchers r on r.id = sr.researcher_id
    where sr.study_id = p_study_id
      and sr.researcher_id = auth.uid()
      and r.approval_status = 'approved'
  );
$$;

create or replace function public.is_app_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.app_admins where user_id = auth.uid()
  );
$$;

alter table public.researchers enable row level security;
alter table public.app_admins enable row level security;
alter table public.researcher_approval_events enable row level security;
alter table public.students enable row level security;
alter table public.studies enable row level security;
alter table public.study_researchers enable row level security;
alter table public.conditions enable row level security;
alter table public.survey_questions enable row level security;
alter table public.background_check_questions enable row level security;
alter table public.participants enable row level security;
alter table public.demographic_responses enable row level security;
alter table public.survey_responses enable row level security;
alter table public.background_check_responses enable row level security;
alter table public.study_disqualifications enable row level security;
alter table public.student_profiles enable row level security;
alter table public.screening_attempts enable row level security;
alter table public.api_rate_limits enable row level security;

create policy researchers_self_read on public.researchers
  for select using (id = auth.uid());
create policy researchers_admin_read on public.researchers
  for select using (public.is_app_admin());
create policy app_admins_self_read on public.app_admins
  for select using (user_id = auth.uid());
create policy approval_events_admin_read on public.researcher_approval_events
  for select using (public.is_app_admin());

create policy students_self_read on public.students
  for select using (id = auth.uid());
create policy students_self_update on public.students
  for update using (id = auth.uid()) with check (id = auth.uid());

create policy studies_public_read on public.studies
  for select using (status = 'active');
create policy studies_researcher_manage on public.studies
  for all using (public.is_approved_study_researcher(id))
  with check (public.is_approved_study_researcher(id));

create policy study_researchers_member_read on public.study_researchers
  for select using (
    researcher_id = auth.uid()
    and exists (
      select 1 from public.researchers r
      where r.id = auth.uid() and r.approval_status = 'approved'
    )
  );

create policy conditions_researcher_manage on public.conditions
  for all using (public.is_approved_study_researcher(study_id))
  with check (public.is_approved_study_researcher(study_id));

create policy survey_questions_researcher_manage on public.survey_questions
  for all using (
    exists (
      select 1 from public.conditions c
      where c.id = condition_id and public.is_approved_study_researcher(c.study_id)
    )
  ) with check (
    exists (
      select 1 from public.conditions c
      where c.id = condition_id and public.is_approved_study_researcher(c.study_id)
    )
  );

create policy screener_questions_researcher_manage on public.background_check_questions
  for all using (public.is_approved_study_researcher(study_id))
  with check (public.is_approved_study_researcher(study_id));

create policy participants_researcher_read on public.participants
  for select using (public.is_approved_study_researcher(study_id));
create policy participants_student_read on public.participants
  for select using (
    student_auth_id = auth.uid()
    or lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

create policy demographics_researcher_read on public.demographic_responses
  for select using (
    exists (
      select 1 from public.participants p
      where p.id = participant_id and public.is_approved_study_researcher(p.study_id)
    )
  );
create policy demographics_student_read on public.demographic_responses
  for select using (
    exists (
      select 1 from public.participants p
      where p.id = participant_id and p.student_auth_id = auth.uid()
    )
  );

create policy survey_responses_researcher_read on public.survey_responses
  for select using (
    exists (
      select 1 from public.participants p
      where p.id = participant_id and public.is_approved_study_researcher(p.study_id)
    )
  );
create policy survey_responses_student_read on public.survey_responses
  for select using (
    exists (
      select 1 from public.participants p
      where p.id = participant_id and p.student_auth_id = auth.uid()
    )
  );

create policy screener_responses_researcher_read on public.background_check_responses
  for select using (
    exists (
      select 1 from public.participants p
      where p.id = participant_id and public.is_approved_study_researcher(p.study_id)
    )
  );
create policy screener_responses_student_read on public.background_check_responses
  for select using (
    exists (
      select 1 from public.participants p
      where p.id = participant_id and p.student_auth_id = auth.uid()
    )
  );

create policy disqualifications_researcher_read on public.study_disqualifications
  for select using (public.is_approved_study_researcher(study_id));
create policy disqualifications_student_read on public.study_disqualifications
  for select using (
    student_id = auth.uid()
    or lower(student_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

create policy student_profiles_self on public.student_profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

create policy screening_attempts_researcher_read on public.screening_attempts
  for select using (public.is_approved_study_researcher(study_id));
create policy screening_attempts_student_read on public.screening_attempts
  for select using (
    student_id = auth.uid()
    or lower(student_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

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
set search_path = public
as $$
declare
  v_study public.studies%rowtype;
  v_existing public.participants%rowtype;
  v_condition_id uuid;
  v_participant_id uuid;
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

revoke all on function public.take_api_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function public.take_api_rate_limit(text, int, int) to service_role;

revoke all on all tables in schema public from anon, authenticated;
grant select on public.studies to anon, authenticated;
grant select on all tables in schema public to authenticated;
grant update on public.students, public.student_profiles to authenticated;
grant insert on public.student_profiles to authenticated;
grant all on all tables in schema public to service_role;

revoke all on function public.is_approved_study_researcher(uuid) from public;
revoke all on function public.is_app_admin() from public;
grant execute on function public.is_approved_study_researcher(uuid) to authenticated, service_role;
grant execute on function public.is_app_admin() to authenticated, service_role;
