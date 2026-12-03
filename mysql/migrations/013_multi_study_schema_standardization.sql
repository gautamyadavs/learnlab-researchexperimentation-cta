-- Migration 013: Multi-study schema standardization, fractional AI-rubric quiz scores, open-ended evaluation metadata, and composite condition foreign keys.
ALTER TABLE conditions
 ADD CONSTRAINT conditions_native_package_check CHECK (
  (delivery_mode = 'oli_external' AND course_package_id IS NULL AND route_variant IS NULL)
  OR (delivery_mode = 'native_course' AND course_package_id IS NOT NULL AND route_variant IS NOT NULL)
 )
-- migrate:split
ALTER TABLE course_quiz_attempts
 MODIFY COLUMN raw_score decimal(6,2) NULL,
 MODIFY COLUMN max_score decimal(6,2) NOT NULL DEFAULT 10.00,
 ADD CONSTRAINT fk_cqa_condition_study FOREIGN KEY (condition_id, study_id) REFERENCES conditions(id, study_id)
-- migrate:split
ALTER TABLE course_page_views
 DROP CONSTRAINT cpv_route_kind_check
-- migrate:split
ALTER TABLE course_page_views
 ADD CONSTRAINT cpv_route_kind_check CHECK (
  route_kind IN ('welcome','pre_test','pretraining','primary_topic','optional_side_route','common_formative','practice_arena','worked_example','post_quiz','reference_page')
 ),
 ADD CONSTRAINT fk_cpv_condition_study FOREIGN KEY (condition_id, study_id) REFERENCES conditions(id, study_id),
 ADD CONSTRAINT fk_cpv_quiz_attempt FOREIGN KEY (quiz_attempt_id) REFERENCES course_quiz_attempts(id)
-- migrate:split
ALTER TABLE course_item_interactions
 DROP CONSTRAINT cii_subtype_check
-- migrate:split
ALTER TABLE course_item_interactions
 ADD COLUMN evaluation_mode varchar(24) NULL,
 ADD COLUMN grading_metadata_json json NULL,
 ADD CONSTRAINT cii_subtype_check CHECK (
  activity_subtype IN ('oli_multiple_choice','oli_ordering','oli_short_answer','oli_numeric','oli_matching')
 ),
 ADD CONSTRAINT fk_cii_condition_study FOREIGN KEY (condition_id, study_id) REFERENCES conditions(id, study_id),
 ADD CONSTRAINT fk_cii_page_view FOREIGN KEY (page_view_id) REFERENCES course_page_views(id),
 ADD CONSTRAINT fk_cii_quiz_attempt FOREIGN KEY (quiz_attempt_id) REFERENCES course_quiz_attempts(id)
-- migrate:split
ALTER TABLE course_events
 ADD CONSTRAINT fk_ce_condition_study FOREIGN KEY (condition_id, study_id) REFERENCES conditions(id, study_id),
 ADD CONSTRAINT fk_ce_page_view FOREIGN KEY (page_view_id) REFERENCES course_page_views(id),
 ADD CONSTRAINT fk_ce_quiz_attempt FOREIGN KEY (quiz_attempt_id) REFERENCES course_quiz_attempts(id)
-- migrate:split
ALTER TABLE course_practice_timers
 ADD CONSTRAINT fk_cpt_condition_study FOREIGN KEY (condition_id, study_id) REFERENCES conditions(id, study_id)
-- migrate:split
ALTER TABLE course_ai_tutor_turns
 ADD CONSTRAINT fk_catt_condition_study FOREIGN KEY (condition_id, study_id) REFERENCES conditions(id, study_id),
 ADD CONSTRAINT fk_catt_page_view FOREIGN KEY (page_view_id) REFERENCES course_page_views(id)
-- migrate:split
CREATE OR REPLACE VIEW research_course_page_views AS
 SELECT v.*
 FROM course_page_views v
 JOIN participants p ON p.id = v.participant_id
 WHERE v.entered_at >= p.created_at
   AND (p.withdrawn_at IS NULL OR v.entered_at < p.withdrawn_at)
   AND (p.access_expires_at IS NULL OR v.entered_at < p.access_expires_at);
-- migrate:split
CREATE OR REPLACE VIEW research_course_quiz_attempts AS
 SELECT a.*
 FROM course_quiz_attempts a
 JOIN participants p ON p.id = a.participant_id
 WHERE a.started_at >= p.created_at
   AND (p.withdrawn_at IS NULL OR COALESCE(a.submitted_at, a.started_at) < p.withdrawn_at)
   AND (p.access_expires_at IS NULL OR COALESCE(a.submitted_at, a.started_at) < p.access_expires_at);
-- migrate:split
CREATE OR REPLACE VIEW research_course_item_interactions AS
 SELECT i.*
 FROM course_item_interactions i
 JOIN participants p ON p.id = i.participant_id
 WHERE i.occurred_at >= p.created_at
   AND (p.withdrawn_at IS NULL OR i.occurred_at < p.withdrawn_at)
   AND (p.access_expires_at IS NULL OR i.occurred_at < p.access_expires_at);
