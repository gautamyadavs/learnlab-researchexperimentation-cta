-- Migration 012: Cross-study earned course completion certificates (80%+ post-test + completed post-survey).
CREATE TABLE course_certificates (
 id varchar(36) PRIMARY KEY,
 certificate_code varchar(32) NOT NULL UNIQUE,
 study_id varchar(36) NOT NULL,
 participant_id varchar(36) NOT NULL UNIQUE,
 student_auth_id varchar(36) NULL,
 recipient_name varchar(255) NOT NULL,
 recipient_email varchar(255) NOT NULL,
 course_title varchar(255) NOT NULL,
 course_domain varchar(255) NOT NULL,
 learning_topic varchar(255) NOT NULL,
 course_package_id varchar(64) NULL,
 qualifying_quiz_attempt_id varchar(36) NULL,
 qualifying_score_pct decimal(5,2) NOT NULL,
 threshold_score_pct decimal(5,2) NOT NULL DEFAULT 80.00,
 post_survey_completed_at datetime(6) NOT NULL,
 issued_at datetime(6) NOT NULL,
 template_version varchar(16) NOT NULL DEFAULT 'v1',
 FOREIGN KEY (study_id) REFERENCES studies(id),
 FOREIGN KEY (participant_id) REFERENCES participants(id),
 CONSTRAINT cert_score_check CHECK (qualifying_score_pct >= threshold_score_pct AND qualifying_score_pct <= 100.00),
 INDEX idx_cert_student_auth (student_auth_id, issued_at),
 INDEX idx_cert_recipient_email (recipient_email, issued_at),
 INDEX idx_cert_study_issued (study_id, issued_at)
) ENGINE=InnoDB
-- migrate:split
CREATE TRIGGER course_certificates_no_delete BEFORE DELETE ON course_certificates FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Earned course certificates cannot be deleted';
-- migrate:split
CREATE TRIGGER course_certificates_no_update BEFORE UPDATE ON course_certificates FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Earned course certificates are append-only';
