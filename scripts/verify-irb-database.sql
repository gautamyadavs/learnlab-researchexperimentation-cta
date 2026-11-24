-- Read-only verification after applying 20261019053339_enforce_irb_v1_1.sql.
select jsonb_build_object(
  'protocol', document->>'protocol',
  'consent_version', document->>'version',
  'bank_question_count', jsonb_array_length(document->'questions'),
  'consent_text_md5', md5(document->>'consentText'),
  'legacy_studies', (select count(*) from public.studies where consent_version<>11 or learning_topic is null),
  'unmapped_survey_questions', (select count(*) from public.survey_questions where bank_id is null),
  'unmapped_screener_questions', (select count(*) from public.background_check_questions where bank_id is null),
  'consents', (select count(*) from public.study_consents),
  'participants', (select count(*) from public.participants),
  'protocol_counted_enrollments', (select count(*) from private.irb_consent_ledger),
  'legacy_profiles_retained', (select count(*) from public.student_profiles),
  'approved_unmapped_researchers', (select count(*) from public.researchers where approval_status='approved' and protocol_personnel_name is null),
  'researcher_can_write_questions', has_table_privilege('authenticated','public.survey_questions','INSERT'),
  'researcher_can_create_directly', has_function_privilege('authenticated','public.create_irb_study(jsonb,jsonb,uuid)','EXECUTE')
) as irb_verification
from private.irb_configuration;
