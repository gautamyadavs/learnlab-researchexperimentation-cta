-- Migration 014: Optional homepage research course mailing list (isolated from student/participant research records) + encrypted launch announcement outbox.
CREATE TABLE course_mailing_list_subscribers (
 id varchar(36) PRIMARY KEY,
 email_sha256 char(64) NOT NULL UNIQUE,
 email_encrypted text NULL,
 unsubscribe_token_sha256 char(64) NOT NULL UNIQUE,
 unsubscribe_token_encrypted text NULL,
 status enum('subscribed','unsubscribed') NOT NULL DEFAULT 'subscribed',
 subscribed_at datetime(6) NOT NULL,
 unsubscribed_at datetime(6) NULL,
 unsubscribe_source enum('link','researcher_manual') NULL,
 INDEX idx_cmls_status_subscribed (status, subscribed_at)
) ENGINE=InnoDB
-- migrate:split
CREATE TABLE course_mailing_list_broadcasts (
 id varchar(36) PRIMARY KEY,
 study_id varchar(36) NOT NULL,
 triggered_by_user_id varchar(36) NOT NULL,
 subject varchar(255) NOT NULL,
 body_snapshot mediumtext NOT NULL,
 queued_count int NOT NULL DEFAULT 0,
 created_at datetime(6) NOT NULL,
 FOREIGN KEY (study_id) REFERENCES studies(id),
 INDEX idx_cmlb_study_created (study_id, created_at)
) ENGINE=InnoDB
-- migrate:split
CREATE TRIGGER course_mailing_list_broadcasts_no_delete BEFORE DELETE ON course_mailing_list_broadcasts FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Mailing list broadcast audit records cannot be deleted';
-- migrate:split
CREATE TRIGGER course_mailing_list_broadcasts_no_update BEFORE UPDATE ON course_mailing_list_broadcasts FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Mailing list broadcast audit records are append-only';
-- migrate:split
CREATE TABLE course_mailing_list_outbox (
 id varchar(36) PRIMARY KEY,
 broadcast_id varchar(36) NOT NULL,
 subscriber_id varchar(36) NOT NULL,
 payload longtext NULL,
 message_key char(64) NOT NULL UNIQUE,
 attempts int NOT NULL DEFAULT 0,
 created_at datetime(6) NOT NULL,
 available_at datetime(6) NOT NULL,
 sent_at datetime(6) NULL,
 canceled_at datetime(6) NULL,
 FOREIGN KEY (broadcast_id) REFERENCES course_mailing_list_broadcasts(id),
 FOREIGN KEY (subscriber_id) REFERENCES course_mailing_list_subscribers(id),
 UNIQUE KEY uq_cmlo_broadcast_subscriber (broadcast_id, subscriber_id),
 INDEX idx_cmlo_pending (sent_at, canceled_at, available_at)
) ENGINE=InnoDB;
