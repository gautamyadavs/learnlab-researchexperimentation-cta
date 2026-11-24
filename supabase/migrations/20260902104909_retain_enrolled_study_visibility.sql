drop policy if exists studies_authenticated_read on public.studies;

create policy studies_authenticated_read on public.studies
  for select to authenticated
  using (
    status = 'active'
    or (select private.is_approved_study_researcher(id))
    or exists (
      select 1
      from public.participants p
      where p.study_id = studies.id
        and (
          p.student_auth_id = (select auth.uid())
          or lower(p.email) = lower(coalesce((select auth.jwt()) ->> 'email', ''))
        )
    )
  );
