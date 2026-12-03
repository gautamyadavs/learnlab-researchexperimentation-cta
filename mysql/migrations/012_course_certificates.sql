-- Migration 012: Central learner certificate ledger (course_certificates) + de-identified research_course_certificates view.
CREATE TABLE course_certificates (
 id varchar(36) PRIMARY KEY,
 certificate_code varchar(32) NOT NULL UNIQUE,
 student_id varchar(36) NOT NULL,
 study_id varchar(36) NOT NULL,
 condition_id varchar(36) NOT NULL,
 participant_id varchar(36) NOT NULL UNIQUE,
 recipient_name varchar(255) NOT NULL,
 recipient_email varchar(254) COLLATE utf8mb4_bin NOT NULL,
 course_title varchar(255) NOT NULL,
 course_domain varchar(255) NOT NULL,
 learning_topic varchar(255) NOT NULL,
 course_package_id varchar(64) NOT NULL,
 course_package_version varchar(32) NOT NULL,
 route_variant varchar(32) NULL,
 qualifying_quiz_attempt_id varchar(36) NOT NULL,
 qualifying_quiz_form_id varchar(16) NOT NULL,
 qualifying_raw_score decimal(6,2) NOT NULL,
 qualifying_max_score decimal(6,2) NOT NULL,
 qualifying_score_pct decimal(5,2) NOT NULL,
 threshold_score_pct decimal(5,2) NOT NULL DEFAULT 80.00,
 course_completed_at datetime(6) NOT NULL,
 post_survey_completed_at datetime(6) NOT NULL,
 issued_at datetime(6) NOT NULL,
 template_version varchar(16) NOT NULL DEFAULT 'v1',
 FOREIGN KEY (student_id) REFERENCES students(id),
 FOREIGN KEY (study_id) REFERENCES studies(id),
 FOREIGN KEY (condition_id, study_id) REFERENCES conditions(id, study_id),
 FOREIGN KEY (participant_id) REFERENCES participants(id),
 FOREIGN KEY (qualifying_quiz_attempt_id) REFERENCES course_quiz_attempts(id),
 UNIQUE KEY uq_cert_study_student (study_id, student_id),
 CONSTRAINT cert_score_check CHECK (qualifying_score_pct >= threshold_score_pct AND qualifying_score_pct <= 100.00),
 CONSTRAINT cert_raw_score_check CHECK (qualifying_raw_score >= 0 AND qualifying_max_score > 0 AND qualifying_raw_score <= qualifying_max_score),
 INDEX idx_cert_student_issued (student_id, issued_at),
 INDEX idx_cert_recipient_email (recipient_email, issued_at),
 INDEX idx_cert_study_issued (study_id, issued_at),
 INDEX idx_cert_package_issued (course_package_id, issued_at)
) ENGINE=InnoDB
-- migrate:split
CREATE TRIGGER course_certificates_no_delete BEFORE DELETE ON course_certificates FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Earned course certificates cannot be deleted';
-- migrate:split
CREATE TRIGGER course_certificates_no_update BEFORE UPDATE ON course_certificates FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Earned course certificates are append-only';
-- migrate:split
CREATE OR REPLACE VIEW research_course_certificates AS
 SELECT
  cc.id,
  cc.certificate_code,
  cc.study_id,
  cc.condition_id,
  cc.participant_id,
  cc.course_package_id,
  cc.course_package_version,
  cc.route_variant,
  cc.qualifying_quiz_attempt_id,
  cc.qualifying_quiz_form_id,
  cc.qualifying_raw_score,
  cc.qualifying_max_score,
  cc.qualifying_score_pct,
  cc.threshold_score_pct,
  cc.course_completed_at,
  cc.post_survey_completed_at,
  cc.issued_at,
  cc.template_version
 FROM course_certificates cc
 JOIN participants p ON p.id = cc.participant_id
 WHERE cc.issued_at >= p.created_at
   AND (p.withdrawn_at IS NULL OR cc.issued_at < p.withdrawn_at);
