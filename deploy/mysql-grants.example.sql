-- Operator template, not an automatic deployment script. Substitute schema and
-- restricted app-host address; create users with secrets through secure tooling.
-- Default target is the NEW research schema, never the existing WordPress learnlab schema.
-- Use separate migration, runtime and backup identities. Runtime gets no DDL.
GRANT SELECT,INSERT,UPDATE,DELETE ON learnlab_research.auth_user TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT,UPDATE,DELETE ON learnlab_research.auth_account TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT,UPDATE,DELETE ON learnlab_research.auth_session TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT,UPDATE,DELETE ON learnlab_research.auth_verification TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT,UPDATE,DELETE ON learnlab_research.auth_rate_limit TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT,UPDATE ON learnlab_research.auth_mail_outbox TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT,UPDATE ON learnlab_research.students TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT,UPDATE ON learnlab_research.researchers TO 'learnlab_app'@'app-host';
GRANT SELECT ON learnlab_research.app_admins TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT ON learnlab_research.researcher_approval_events TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT,UPDATE ON learnlab_research.studies TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT ON learnlab_research.study_researchers TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT,UPDATE,DELETE ON learnlab_research.conditions TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT,UPDATE,DELETE ON learnlab_research.survey_questions TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT,UPDATE,DELETE ON learnlab_research.background_check_questions TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT,UPDATE ON learnlab_research.participants TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT,UPDATE(withdrawn_at) ON learnlab_research.study_consents TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT ON learnlab_research.study_consent_declines TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT ON learnlab_research.irb_consent_ledger TO 'learnlab_app'@'app-host';
GRANT SELECT,UPDATE(consented_count) ON learnlab_research.protocol_capacity TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT ON learnlab_research.study_disqualifications TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT ON learnlab_research.screening_attempts TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT ON learnlab_research.survey_responses TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT ON learnlab_research.background_check_responses TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT ON learnlab_research.research_progress_events TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT ON learnlab_research.withdrawal_events TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT,UPDATE,DELETE ON learnlab_research.api_rate_limits TO 'learnlab_app'@'app-host';
GRANT SELECT ON learnlab_research.research_survey_responses TO 'learnlab_app'@'app-host';
GRANT SELECT ON learnlab_research.research_background_check_responses TO 'learnlab_app'@'app-host';
GRANT SELECT ON learnlab_research.research_activity TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT ON learnlab_research.oli_linkage TO 'learnlab_app'@'app-host';
GRANT SELECT ON learnlab_research.linkage_access TO 'learnlab_app'@'app-host';
GRANT INSERT ON learnlab_research.linkage_events TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT,UPDATE ON learnlab_research.course_page_views TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT,UPDATE ON learnlab_research.course_quiz_attempts TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT ON learnlab_research.course_item_interactions TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT ON learnlab_research.course_events TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT ON learnlab_research.datashop_anon_map TO 'learnlab_app'@'app-host';
GRANT SELECT ON learnlab_research.research_course_page_views TO 'learnlab_app'@'app-host';
GRANT SELECT ON learnlab_research.research_course_quiz_attempts TO 'learnlab_app'@'app-host';
GRANT SELECT ON learnlab_research.research_course_item_interactions TO 'learnlab_app'@'app-host';
GRANT SELECT ON learnlab_research.research_course_events TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT,UPDATE ON learnlab_research.course_practice_timers TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT ON learnlab_research.course_ai_tutor_turns TO 'learnlab_app'@'app-host';
GRANT SELECT ON learnlab_research.research_course_practice_timers TO 'learnlab_app'@'app-host';
GRANT SELECT ON learnlab_research.research_course_ai_tutor_turns TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT ON learnlab_research.course_certificates TO 'learnlab_app'@'app-host';
GRANT SELECT ON learnlab_research.research_course_certificates TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT,UPDATE ON learnlab_research.course_mailing_list_subscribers TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT ON learnlab_research.course_mailing_list_broadcasts TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT,UPDATE ON learnlab_research.course_mailing_list_outbox TO 'learnlab_app'@'app-host';
GRANT SELECT,INSERT ON learnlab_research.course_manual_grade_reviews TO 'learnlab_app'@'app-host';
GRANT SELECT ON learnlab_research.research_course_manual_grade_reviews TO 'learnlab_app'@'app-host';
-- No runtime access to migration_source_records, schema_migrations, backup keys
-- or the source PostgreSQL snapshot. Use TLS REQUIRE SSL for remote identities.
-- Researchers use the authorized app, never this service identity or phpMyAdmin.
