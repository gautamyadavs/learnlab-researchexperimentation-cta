create table if not exists public.study_consents (
  id uuid primary key default gen_random_uuid(),
  study_id uuid not null references public.studies(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  student_email text not null,
  consent_version int not null check (consent_version > 0),
  consent_text_snapshot text not null,
  irb_protocol_snapshot text not null default '',
  consented_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  unique (study_id, student_id, consent_version),
  check (withdrawn_at is null or withdrawn_at >= consented_at)
);

create index if not exists study_consents_student_id_idx
  on public.study_consents (student_id);

alter table public.study_consents enable row level security;

drop policy if exists study_consents_read on public.study_consents;

create policy study_consents_read on public.study_consents
  for select to authenticated
  using (
    student_id = (select auth.uid())
    or (select private.is_approved_study_researcher(study_id))
  );

revoke all on table public.study_consents from public, anon, authenticated;
grant select on table public.study_consents to authenticated;
grant all on table public.study_consents to service_role;

alter table public.screening_attempts
  add column if not exists study_consent_id uuid references public.study_consents(id) on delete set null;

create index if not exists screening_attempts_study_consent_id_idx
  on public.screening_attempts (study_consent_id);
