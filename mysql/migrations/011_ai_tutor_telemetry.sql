-- Migration 010: Server-authoritative timed AI practice clocks (course_practice_timers)
-- and append-only zero-PII Gemini tutor turn telemetry (course_ai_tutor_turns) for AI 01 & AI 02.
CREATE TABLE course_practice_timers (
 id varchar(36) PRIMARY KEY,
 study_id varchar(36) NOT NULL,
 participant_id varchar(36) NOT NULL,
 condition_id varchar(36) NOT NULL,
 page_slug varchar(64) NOT NULL,
 duration_limit_ms bigint NOT NULL,
 elapsed_active_ms bigint NOT NULL DEFAULT 0,
 current_scenario_index int NOT NULL DEFAULT 0,
 completed_scenario_ids_json json NOT NULL,
 status varchar(20) NOT NULL DEFAULT 'active',
 completed_reason varchar(32) NULL,
 started_at datetime(6) NOT NULL,
 last_synced_at datetime(6) NOT NULL,
 completed_at datetime(6) NULL,
 FOREIGN KEY (study_id) REFERENCES studies(id),
 FOREIGN KEY (participant_id) REFERENCES participants(id),
 FOREIGN KEY (condition_id) REFERENCES conditions(id),
 UNIQUE KEY uq_cpt_participant_page (participant_id, page_slug),
 CONSTRAINT cpt_duration_check CHECK (duration_limit_ms > 0),
 CONSTRAINT cpt_elapsed_check CHECK (elapsed_active_ms >= 0),
 CONSTRAINT cpt_status_check CHECK (status IN ('active','completed')),
 INDEX idx_cpt_study_started (study_id, started_at)
) ENGINE=InnoDB
-- migrate:split
CREATE TABLE course_ai_tutor_turns (
 id varchar(36) PRIMARY KEY,
 study_id varchar(36) NOT NULL,
 participant_id varchar(36) NOT NULL,
 condition_id varchar(36) NOT NULL,
 page_view_id varchar(36) NULL,
 page_slug varchar(64) NOT NULL,
 container_label varchar(120) NOT NULL,
 page_label varchar(255) NOT NULL,
 activity_id varchar(64) NOT NULL,
 tutor_mode varchar(32) NOT NULL,
 context_message_id varchar(64) NOT NULL,
 transaction_id varchar(64) NOT NULL,
 turn_number int NOT NULL,
 learner_diagnosis_text text NOT NULL,
 learner_redesign_text text NOT NULL,
 learner_input_combined text NOT NULL,
 all_criteria_met boolean NOT NULL DEFAULT false,
 error_label varchar(80) NOT NULL,
 missing_kc_codes_json json NOT NULL,
 kc_labels_json json NOT NULL,
 tutor_message_text text NOT NULL,
 worked_solution_shown boolean NOT NULL DEFAULT false,
 scenario_resolved boolean NOT NULL DEFAULT false,
 model_id varchar(64) NOT NULL,
 prompt_version varchar(32) NOT NULL,
 latency_ms int NOT NULL DEFAULT 0,
 input_tokens int NULL,
 output_tokens int NULL,
 fallback_used boolean NOT NULL DEFAULT false,
 active_clock_elapsed_ms bigint NOT NULL DEFAULT 0,
 occurred_at datetime(6) NOT NULL,
 FOREIGN KEY (study_id) REFERENCES studies(id),
 FOREIGN KEY (participant_id) REFERENCES participants(id),
 FOREIGN KEY (condition_id) REFERENCES conditions(id),
 CONSTRAINT catt_turn_num_check CHECK (turn_number >= 1),
 CONSTRAINT catt_latency_check CHECK (latency_ms >= 0),
 INDEX idx_catt_study_occurred (study_id, occurred_at),
 INDEX idx_catt_participant_activity (participant_id, activity_id, turn_number)
) ENGINE=InnoDB
-- migrate:split
CREATE TRIGGER course_ai_tutor_turns_no_delete BEFORE DELETE ON course_ai_tutor_turns FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='AI tutor interaction history cannot be deleted';
-- migrate:split
CREATE TRIGGER course_ai_tutor_turns_no_update BEFORE UPDATE ON course_ai_tutor_turns FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='AI tutor interaction history is append-only';
-- migrate:split
CREATE OR REPLACE VIEW research_course_practice_timers AS
 SELECT t.*
 FROM course_practice_timers t
 JOIN participants p ON p.id = t.participant_id
 WHERE t.started_at >= p.created_at
   AND (p.withdrawn_at IS NULL OR t.started_at < p.withdrawn_at)
   AND (p.access_expires_at IS NULL OR t.started_at < p.access_expires_at);
-- migrate:split
CREATE OR REPLACE VIEW research_course_ai_tutor_turns AS
 SELECT a.*
 FROM course_ai_tutor_turns a
 JOIN participants p ON p.id = a.participant_id
 WHERE a.occurred_at >= p.created_at
   AND (p.withdrawn_at IS NULL OR a.occurred_at < p.withdrawn_at)
   AND (p.access_expires_at IS NULL OR a.occurred_at < p.access_expires_at);
