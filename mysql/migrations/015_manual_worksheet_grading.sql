-- Migration 015: Manual worksheet post-test review status, append-only blind-capable researcher grading ledger, and de-identified research view.
ALTER TABLE course_quiz_attempts
 DROP CONSTRAINT cqa_status_check
-- migrate:split
ALTER TABLE course_quiz_attempts
 ADD CONSTRAINT cqa_status_check CHECK (status IN ('in_progress','pending_review','evaluated'))
-- migrate:split
CREATE TABLE course_manual_grade_reviews (
 id varchar(36) PRIMARY KEY,
 study_id varchar(36) NOT NULL,
 participant_id varchar(36) NOT NULL,
 condition_id varchar(36) NOT NULL,
 quiz_attempt_id varchar(36) NOT NULL,
 reviewer_user_id varchar(36) NOT NULL,
 blind_graded boolean NOT NULL DEFAULT true,
 cell_scores_json json NOT NULL,
 cell_feedback_json json NOT NULL,
 overall_feedback_text text NOT NULL,
 raw_score decimal(6,2) NOT NULL,
 max_score decimal(6,2) NOT NULL DEFAULT 16.00,
 score_pct decimal(5,2) NOT NULL,
 notification_queued boolean NOT NULL DEFAULT false,
 graded_at datetime(6) NOT NULL,
 FOREIGN KEY (study_id) REFERENCES studies(id),
 FOREIGN KEY (participant_id) REFERENCES participants(id),
 FOREIGN KEY (condition_id, study_id) REFERENCES conditions(id, study_id),
 FOREIGN KEY (quiz_attempt_id) REFERENCES course_quiz_attempts(id),
 FOREIGN KEY (reviewer_user_id) REFERENCES researchers(id),
 CONSTRAINT cmgr_score_bounds_check CHECK (raw_score >= 0 AND max_score > 0 AND raw_score <= max_score AND score_pct >= 0 AND score_pct <= 100.00),
 UNIQUE KEY uq_cmgr_quiz_attempt (quiz_attempt_id),
 INDEX idx_cmgr_study_graded (study_id, graded_at),
 INDEX idx_cmgr_participant_graded (participant_id, graded_at)
) ENGINE=InnoDB
-- migrate:split
CREATE TRIGGER course_manual_grade_reviews_no_delete BEFORE DELETE ON course_manual_grade_reviews FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Manual grade review records cannot be deleted';
-- migrate:split
CREATE TRIGGER course_manual_grade_reviews_no_update BEFORE UPDATE ON course_manual_grade_reviews FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Manual grade review records are append-only';
-- migrate:split
CREATE OR REPLACE VIEW research_course_manual_grade_reviews AS
 SELECT
  r.id,
  r.study_id,
  r.condition_id,
  r.participant_id,
  r.quiz_attempt_id,
  r.blind_graded,
  r.cell_scores_json,
  r.cell_feedback_json,
  r.overall_feedback_text,
  r.raw_score,
  r.max_score,
  r.score_pct,
  r.notification_queued,
  r.graded_at
 FROM course_manual_grade_reviews r
 JOIN participants p ON p.id = r.participant_id
 WHERE r.graded_at >= p.created_at
   AND (p.withdrawn_at IS NULL OR r.graded_at < p.withdrawn_at)
   AND (p.access_expires_at IS NULL OR r.graded_at < p.access_expires_at);
