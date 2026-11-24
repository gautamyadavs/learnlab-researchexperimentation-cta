-- Native LearnLab course delivery, page-view ledger, Pre-Test/Post-Test deterministic forms, Option 2B optional telemetry, and DataShop interactions.
ALTER TABLE conditions
 ADD COLUMN delivery_mode varchar(20) NOT NULL DEFAULT 'oli_external',
 ADD COLUMN course_package_id varchar(64) NULL,
 ADD COLUMN route_variant varchar(32) NULL,
 ADD CONSTRAINT conditions_delivery_mode_check CHECK (delivery_mode IN ('oli_external','native_course'))
-- migrate:split
CREATE TABLE course_page_views (
 id varchar(36) PRIMARY KEY,
 study_id varchar(36) NOT NULL,
 participant_id varchar(36) NOT NULL,
 condition_id varchar(36) NOT NULL,
 session_key varchar(64) NOT NULL,
 page_slug varchar(64) NOT NULL,
 page_title varchar(255) NOT NULL,
 route_kind varchar(32) NOT NULL,
 navigation_from_slug varchar(64) NULL,
 navigation_trigger varchar(40) NOT NULL,
 quiz_attempt_id varchar(36) NULL,
 optional_section_opened boolean NOT NULL DEFAULT false,
 optional_section_opened_at datetime(6) NULL,
 video_played boolean NOT NULL DEFAULT false,
 entered_at datetime(6) NOT NULL,
 last_heartbeat_at datetime(6) NOT NULL,
 exited_at datetime(6) NULL,
 active_visible_ms bigint NOT NULL DEFAULT 0,
 FOREIGN KEY (study_id) REFERENCES studies(id),
 FOREIGN KEY (participant_id) REFERENCES participants(id),
 FOREIGN KEY (condition_id) REFERENCES conditions(id),
 CONSTRAINT cpv_route_kind_check CHECK (route_kind IN ('welcome','pre_test','pretraining','primary_topic','optional_side_route','common_formative','post_quiz','reference_page')),
 CONSTRAINT cpv_visible_ms_check CHECK (active_visible_ms >= 0),
 INDEX idx_cpv_study_participant (study_id, participant_id, entered_at),
 INDEX idx_cpv_study_page (study_id, page_slug)
) ENGINE=InnoDB
-- migrate:split
CREATE TABLE course_quiz_attempts (
 id varchar(36) PRIMARY KEY,
 study_id varchar(36) NOT NULL,
 participant_id varchar(36) NOT NULL,
 condition_id varchar(36) NOT NULL,
 assessment_phase varchar(16) NOT NULL DEFAULT 'post_test',
 attempt_number int NOT NULL,
 form_id varchar(16) NOT NULL,
 item_order_json json NOT NULL,
 status varchar(20) NOT NULL DEFAULT 'in_progress',
 draft_answers_json json NOT NULL,
 raw_score int NULL,
 max_score int NOT NULL DEFAULT 10,
 score_pct decimal(5,2) NULL,
 reference_visited boolean NOT NULL DEFAULT false,
 started_at datetime(6) NOT NULL,
 submitted_at datetime(6) NULL,
 FOREIGN KEY (study_id) REFERENCES studies(id),
 FOREIGN KEY (participant_id) REFERENCES participants(id),
 FOREIGN KEY (condition_id) REFERENCES conditions(id),
 UNIQUE KEY uq_cqa_participant_phase_attempt (participant_id, assessment_phase, attempt_number),
 CONSTRAINT cqa_phase_check CHECK (assessment_phase IN ('pre_test','post_test')),
 CONSTRAINT cqa_attempt_num_check CHECK (attempt_number >= 1),
 CONSTRAINT cqa_status_check CHECK (status IN ('in_progress','evaluated')),
 INDEX idx_cqa_study_submitted (study_id, submitted_at)
) ENGINE=InnoDB
-- migrate:split
CREATE TABLE course_item_interactions (
 id varchar(36) PRIMARY KEY,
 study_id varchar(36) NOT NULL,
 participant_id varchar(36) NOT NULL,
 condition_id varchar(36) NOT NULL,
 page_view_id varchar(36) NULL,
 quiz_attempt_id varchar(36) NULL,
 page_slug varchar(64) NOT NULL,
 container_label varchar(120) NOT NULL,
 page_label varchar(255) NOT NULL,
 activity_id varchar(64) NOT NULL,
 part_id varchar(16) NOT NULL DEFAULT '1',
 activity_subtype varchar(32) NOT NULL,
 tutor_flag varchar(10) NOT NULL,
 context_message_id varchar(64) NOT NULL,
 transaction_id varchar(64) NOT NULL,
 attempt_number_on_item int NOT NULL,
 selected_choice_ids json NOT NULL,
 learner_input_text text NOT NULL,
 is_correct boolean NOT NULL,
 score decimal(5,2) NOT NULL,
 max_score decimal(5,2) NOT NULL DEFAULT 1.00,
 feedback_shown_text text NOT NULL,
 kc_labels_json json NOT NULL,
 occurred_at datetime(6) NOT NULL,
 FOREIGN KEY (study_id) REFERENCES studies(id),
 FOREIGN KEY (participant_id) REFERENCES participants(id),
 FOREIGN KEY (condition_id) REFERENCES conditions(id),
 CONSTRAINT cii_subtype_check CHECK (activity_subtype IN ('oli_multiple_choice','oli_ordering')),
 CONSTRAINT cii_tutor_flag_check CHECK (tutor_flag IN ('tutor','test')),
 CONSTRAINT cii_attempt_num_check CHECK (attempt_number_on_item >= 1),
 INDEX idx_cii_study_occurred (study_id, occurred_at),
 INDEX idx_cii_participant_activity (participant_id, activity_id, occurred_at)
) ENGINE=InnoDB
-- migrate:split
CREATE TABLE datashop_anon_map (
 participant_id varchar(36) PRIMARY KEY,
 anon_student_id varchar(32) NOT NULL UNIQUE,
 created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 FOREIGN KEY (participant_id) REFERENCES participants(id)
) ENGINE=InnoDB
-- migrate:split
CREATE TRIGGER course_item_interactions_no_delete BEFORE DELETE ON course_item_interactions FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Course interaction history cannot be deleted';
-- migrate:split
CREATE TRIGGER course_item_interactions_no_update BEFORE UPDATE ON course_item_interactions FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Course interaction history is append-only';
-- migrate:split
CREATE VIEW research_course_page_views AS
 SELECT v.*
 FROM course_page_views v
 JOIN participants p ON p.id = v.participant_id
 WHERE v.entered_at >= p.created_at
   AND (p.withdrawn_at IS NULL OR v.entered_at < p.withdrawn_at)
   AND (p.access_expires_at IS NULL OR v.entered_at < p.access_expires_at);
-- migrate:split
CREATE VIEW research_course_quiz_attempts AS
 SELECT a.*
 FROM course_quiz_attempts a
 JOIN participants p ON p.id = a.participant_id
 WHERE a.started_at >= p.created_at
   AND (p.withdrawn_at IS NULL OR COALESCE(a.submitted_at, a.started_at) < p.withdrawn_at)
   AND (p.access_expires_at IS NULL OR COALESCE(a.submitted_at, a.started_at) < p.access_expires_at);
-- migrate:split
CREATE VIEW research_course_item_interactions AS
 SELECT i.*
 FROM course_item_interactions i
 JOIN participants p ON p.id = i.participant_id
 WHERE i.occurred_at >= p.created_at
   AND (p.withdrawn_at IS NULL OR i.occurred_at < p.withdrawn_at)
   AND (p.access_expires_at IS NULL OR i.occurred_at < p.access_expires_at);
