-- Migration 009: Append-only course interaction timestamp ledger (course_events),
-- multi-visit interaction-bounded page dwell & granular video watch coverage on course_page_views,
-- and 1,000-seat default capacity (500 per arm) for draft Theoretical CTA studies.
ALTER TABLE course_page_views
 ADD COLUMN last_interaction_at datetime(6) NULL,
 ADD COLUMN exit_button_clicked_at datetime(6) NULL,
 ADD COLUMN exit_trigger varchar(48) NULL,
 ADD COLUMN video_duration_s decimal(8,2) NULL,
 ADD COLUMN video_watch_ms bigint NOT NULL DEFAULT 0,
 ADD COLUMN video_unique_seconds int NOT NULL DEFAULT 0,
 ADD COLUMN video_coverage_pct decimal(5,2) NOT NULL DEFAULT 0.00,
 ADD COLUMN video_max_position_s decimal(8,2) NOT NULL DEFAULT 0.00,
 ADD COLUMN video_watched_ranges_json json NULL,
 ADD COLUMN video_play_count int NOT NULL DEFAULT 0,
 ADD COLUMN video_pause_count int NOT NULL DEFAULT 0,
 ADD COLUMN video_seek_count int NOT NULL DEFAULT 0,
 ADD COLUMN video_completed boolean NOT NULL DEFAULT false,
 ADD CONSTRAINT cpv_video_watch_ms_check CHECK (video_watch_ms >= 0),
 ADD CONSTRAINT cpv_video_unique_sec_check CHECK (video_unique_seconds >= 0)
-- migrate:split
CREATE TABLE course_events (
 id varchar(36) PRIMARY KEY,
 study_id varchar(36) NOT NULL,
 participant_id varchar(36) NOT NULL,
 condition_id varchar(36) NOT NULL,
 session_key varchar(64) NOT NULL,
 page_view_id varchar(36) NULL,
 page_slug varchar(64) NOT NULL,
 event_type varchar(48) NOT NULL,
 activity_id varchar(64) NULL,
 quiz_attempt_id varchar(36) NULL,
 media_position_s decimal(8,2) NULL,
 metadata_json json NULL,
 occurred_at datetime(6) NOT NULL,
 FOREIGN KEY (study_id) REFERENCES studies(id),
 FOREIGN KEY (participant_id) REFERENCES participants(id),
 FOREIGN KEY (condition_id) REFERENCES conditions(id),
 INDEX idx_ce_study_occurred (study_id, occurred_at),
 INDEX idx_ce_participant_pageview (participant_id, page_view_id, occurred_at),
 INDEX idx_ce_study_page_event (study_id, page_slug, event_type)
) ENGINE=InnoDB
-- migrate:split
CREATE TRIGGER course_events_no_delete BEFORE DELETE ON course_events FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Course event timestamp log cannot be deleted';
-- migrate:split
CREATE TRIGGER course_events_no_update BEFORE UPDATE ON course_events FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Course event timestamp log is append-only';
-- migrate:split
CREATE OR REPLACE VIEW research_course_page_views AS
 SELECT v.*
 FROM course_page_views v
 JOIN participants p ON p.id = v.participant_id
 WHERE v.entered_at >= p.created_at
   AND (p.withdrawn_at IS NULL OR v.entered_at < p.withdrawn_at)
   AND (p.access_expires_at IS NULL OR v.entered_at < p.access_expires_at);
-- migrate:split
CREATE OR REPLACE VIEW research_course_events AS
 SELECT e.*
 FROM course_events e
 JOIN participants p ON p.id = e.participant_id
 WHERE e.occurred_at >= p.created_at
   AND (p.withdrawn_at IS NULL OR e.occurred_at < p.withdrawn_at)
   AND (p.access_expires_at IS NULL OR e.occurred_at < p.access_expires_at);
-- migrate:split
UPDATE studies s
SET s.target_per_condition = 500
WHERE s.status = 'draft'
  AND s.target_per_condition < 500
  AND EXISTS (
    SELECT 1 FROM conditions c
    WHERE c.study_id = s.id
      AND c.delivery_mode = 'native_course'
      AND c.course_package_id = 'theoretical_cta_v1'
  );
-- migrate:split
UPDATE conditions c
JOIN studies s ON s.id = c.study_id
SET c.max_enrollments = 500
WHERE s.status = 'draft'
  AND c.delivery_mode = 'native_course'
  AND c.course_package_id = 'theoretical_cta_v1'
  AND (c.max_enrollments IS NULL OR c.max_enrollments < 500);
