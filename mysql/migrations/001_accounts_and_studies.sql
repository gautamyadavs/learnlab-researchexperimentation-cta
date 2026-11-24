-- MySQL 8.0.16+; all times UTC, utf8mb4 preserves exact consent text.
CREATE TABLE auth_user (
 id varchar(36) PRIMARY KEY, name varchar(255) NOT NULL, email varchar(254) COLLATE utf8mb4_bin NOT NULL UNIQUE,
 emailVerified boolean NOT NULL DEFAULT false, image text, accountType varchar(20) NOT NULL DEFAULT 'student',
 createdAt datetime(6) NOT NULL, updatedAt datetime(6) NOT NULL,
 CHECK (accountType IN ('student','researcher'))
) ENGINE=InnoDB;
CREATE TABLE auth_session (
 id varchar(36) PRIMARY KEY, userId varchar(36) NOT NULL, token varchar(255) COLLATE utf8mb4_bin NOT NULL UNIQUE,
 expiresAt datetime(6) NOT NULL, ipAddress text, userAgent text, createdAt datetime(6) NOT NULL, updatedAt datetime(6) NOT NULL,
 FOREIGN KEY (userId) REFERENCES auth_user(id), INDEX (userId), INDEX (expiresAt)
) ENGINE=InnoDB;
CREATE TABLE auth_account (
 id varchar(36) PRIMARY KEY, userId varchar(36) NOT NULL, accountId varchar(255) NOT NULL, providerId varchar(255) NOT NULL,
 accessToken text, refreshToken text, idToken text, accessTokenExpiresAt datetime(6), refreshTokenExpiresAt datetime(6),
 scope text, password text, createdAt datetime(6) NOT NULL, updatedAt datetime(6) NOT NULL,
 FOREIGN KEY (userId) REFERENCES auth_user(id), UNIQUE (providerId,accountId), INDEX(userId)
) ENGINE=InnoDB;
CREATE TABLE auth_verification (
 id varchar(36) PRIMARY KEY, identifier varchar(255) COLLATE utf8mb4_bin NOT NULL, value text NOT NULL,
 expiresAt datetime(6) NOT NULL, createdAt datetime(6) NOT NULL, updatedAt datetime(6) NOT NULL, INDEX(identifier), INDEX(expiresAt)
) ENGINE=InnoDB;
CREATE TABLE auth_rate_limit (id varchar(36) PRIMARY KEY, `key` varchar(255) NOT NULL UNIQUE, count int NOT NULL, lastRequest bigint NOT NULL) ENGINE=InnoDB;
CREATE TABLE students (
 id varchar(36) PRIMARY KEY, email varchar(254) COLLATE utf8mb4_bin NOT NULL UNIQUE, full_name text,
 created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), FOREIGN KEY(id) REFERENCES auth_user(id)
) ENGINE=InnoDB;
CREATE TABLE researchers (
 id varchar(36) PRIMARY KEY, email varchar(254) COLLATE utf8mb4_bin NOT NULL UNIQUE, full_name text,
 approval_status varchar(20) NOT NULL DEFAULT 'pending', protocol_personnel_name varchar(100), approved_at datetime(6), approved_by varchar(36),
 created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), FOREIGN KEY(id) REFERENCES auth_user(id),
 CHECK(approval_status IN ('pending','approved','suspended')),
 CHECK(protocol_personnel_name IS NULL OR protocol_personnel_name IN ('Gautam Yadav','Ken Koedinger','Elizabeth McLaughlin','Yue Wang'))
) ENGINE=InnoDB;
CREATE TABLE app_admins (user_id varchar(36) PRIMARY KEY, created_by varchar(36), created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), FOREIGN KEY(user_id) REFERENCES auth_user(id)) ENGINE=InnoDB;
CREATE TABLE researcher_approval_events (
 id varchar(36) PRIMARY KEY, researcher_id varchar(36) NOT NULL, changed_by varchar(36) NOT NULL, status varchar(20) NOT NULL, note text,
 created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), FOREIGN KEY(researcher_id) REFERENCES researchers(id), FOREIGN KEY(changed_by) REFERENCES auth_user(id), INDEX(researcher_id)
) ENGINE=InnoDB;
CREATE TABLE studies (
 id varchar(36) PRIMARY KEY, title text NOT NULL, description longtext NOT NULL, consent_text longtext NOT NULL,
 status varchar(20) NOT NULL DEFAULT 'draft', target_per_condition int NOT NULL DEFAULT 50, has_background_check boolean NOT NULL DEFAULT true,
 course_domain text NOT NULL, course_topics json NOT NULL, difficulty varchar(20) NOT NULL DEFAULT 'beginner', estimated_minutes int,
 format varchar(255) NOT NULL DEFAULT 'Online', prerequisites text NOT NULL, learning_outcomes json NOT NULL, incentive_summary text NOT NULL,
 enrollment_opens_at datetime(6), enrollment_closes_at datetime(6), irb_protocol varchar(100) NOT NULL, consent_version int NOT NULL,
 eligibility_rules json NOT NULL, learning_topic text, session_count int, access_window varchar(20), variation_ids json NOT NULL, learning_features json NOT NULL,
 materials_locked_at datetime(6), created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), updated_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
 CHECK(status IN ('draft','active','paused','closed')), CHECK(target_per_condition BETWEEN 1 AND 100000), CHECK(consent_version>0),
 CHECK(enrollment_opens_at IS NULL OR enrollment_closes_at IS NULL OR enrollment_closes_at>enrollment_opens_at), INDEX(status)
) ENGINE=InnoDB;
CREATE TABLE study_researchers (
 study_id varchar(36) NOT NULL, researcher_id varchar(36) NOT NULL, role varchar(20) NOT NULL DEFAULT 'owner',
 created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), PRIMARY KEY(study_id,researcher_id),
 FOREIGN KEY(study_id) REFERENCES studies(id), FOREIGN KEY(researcher_id) REFERENCES researchers(id), INDEX(researcher_id)
) ENGINE=InnoDB;
CREATE TABLE conditions (
 id varchar(36) PRIMARY KEY, study_id varchar(36) NOT NULL, label text NOT NULL, course_url text NOT NULL, internal_notes text NOT NULL,
 max_enrollments int, display_order int NOT NULL DEFAULT 0, created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 FOREIGN KEY(study_id) REFERENCES studies(id), UNIQUE(id,study_id), CHECK(max_enrollments IS NULL OR max_enrollments>0), INDEX(study_id)
) ENGINE=InnoDB;
CREATE TABLE survey_questions (
 id varchar(36) PRIMARY KEY, condition_id varchar(36) NOT NULL, survey_type varchar(10) NOT NULL, question_text text NOT NULL,
 question_type varchar(30) NOT NULL, options_json json, is_required boolean NOT NULL DEFAULT true, order_index int NOT NULL DEFAULT 0,
 bank_id int, administration_purpose varchar(40), created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 FOREIGN KEY(condition_id) REFERENCES conditions(id), UNIQUE(condition_id,survey_type,bank_id), CHECK(survey_type IN ('pre','post'))
) ENGINE=InnoDB;
CREATE TABLE background_check_questions (
 id varchar(36) PRIMARY KEY, study_id varchar(36) NOT NULL, question_text text NOT NULL, question_type varchar(30) NOT NULL,
 options_json json, correct_answer text NOT NULL, order_index int NOT NULL DEFAULT 0, bank_id int, administration_purpose varchar(40),
 created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), FOREIGN KEY(study_id) REFERENCES studies(id), UNIQUE(study_id,bank_id)
) ENGINE=InnoDB;
CREATE TABLE study_consents (
 id varchar(36) PRIMARY KEY, study_id varchar(36) NOT NULL, student_id varchar(36) NOT NULL, student_email varchar(254) COLLATE utf8mb4_bin NOT NULL,
 consent_version int NOT NULL, consent_text_snapshot longtext NOT NULL, irb_protocol_snapshot text NOT NULL,
 consented_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), withdrawn_at datetime(6), affirmations json, pre_consent_snapshot longtext,
 FOREIGN KEY(study_id) REFERENCES studies(id), FOREIGN KEY(student_id) REFERENCES students(id), UNIQUE(study_id,student_id,consent_version), INDEX(student_id),
 CHECK(withdrawn_at IS NULL OR withdrawn_at>=consented_at)
) ENGINE=InnoDB;
CREATE TABLE study_consent_declines (
 id varchar(36) PRIMARY KEY, study_id varchar(36) NOT NULL, student_id varchar(36) NOT NULL, consent_version int NOT NULL,
 affirmations json NOT NULL, pre_consent_snapshot longtext NOT NULL, consent_text_snapshot longtext NOT NULL,
 decided_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), decision_key char(64) UNIQUE,
 FOREIGN KEY(study_id) REFERENCES studies(id), FOREIGN KEY(student_id) REFERENCES students(id)
) ENGINE=InnoDB;
CREATE TABLE irb_consent_ledger (
 study_id varchar(36) NOT NULL, student_id varchar(36) NOT NULL, first_consented_at datetime(6) NOT NULL, PRIMARY KEY(study_id,student_id)
) ENGINE=InnoDB;
CREATE TABLE protocol_capacity (id int PRIMARY KEY, consented_count int NOT NULL DEFAULT 0, CHECK(id=1), CHECK(consented_count BETWEEN 0 AND 100000)) ENGINE=InnoDB;
INSERT INTO protocol_capacity VALUES(1,0);
CREATE TABLE participants (
 id varchar(36) PRIMARY KEY, study_id varchar(36) NOT NULL, condition_id varchar(36), student_auth_id varchar(36), student_id varchar(36) NOT NULL,
 email varchar(254) COLLATE utf8mb4_bin NOT NULL, consent_given_at datetime(6), consent_version int NOT NULL DEFAULT 1,
 completed_pre_survey boolean NOT NULL DEFAULT false, completed_course boolean NOT NULL DEFAULT false, completed_post_survey boolean NOT NULL DEFAULT false,
 created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), access_expires_at datetime(6), withdrawn_at datetime(6),
 FOREIGN KEY(study_id) REFERENCES studies(id), FOREIGN KEY(condition_id,study_id) REFERENCES conditions(id,study_id), FOREIGN KEY(student_auth_id) REFERENCES students(id),
 UNIQUE(study_id,email), UNIQUE(study_id,student_auth_id), INDEX(condition_id), INDEX(student_auth_id)
) ENGINE=InnoDB;
CREATE TABLE survey_responses (
 id varchar(36) PRIMARY KEY, participant_id varchar(36) NOT NULL, question_id varchar(36) NOT NULL, response_value text,
 created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), FOREIGN KEY(participant_id) REFERENCES participants(id), FOREIGN KEY(question_id) REFERENCES survey_questions(id), UNIQUE(participant_id,question_id)
) ENGINE=InnoDB;
CREATE TABLE background_check_responses (
 id varchar(36) PRIMARY KEY, participant_id varchar(36) NOT NULL, question_id varchar(36) NOT NULL, response_value text NOT NULL,
 created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), FOREIGN KEY(participant_id) REFERENCES participants(id), FOREIGN KEY(question_id) REFERENCES background_check_questions(id), UNIQUE(participant_id,question_id)
) ENGINE=InnoDB;
CREATE TABLE study_disqualifications (
 id varchar(36) PRIMARY KEY, study_id varchar(36) NOT NULL, student_id varchar(36), student_email varchar(254) COLLATE utf8mb4_bin NOT NULL,
 disqualified_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), FOREIGN KEY(study_id) REFERENCES studies(id), FOREIGN KEY(student_id) REFERENCES students(id), UNIQUE(study_id,student_email), INDEX(student_id)
) ENGINE=InnoDB;
CREATE TABLE screening_attempts (
 id varchar(36) PRIMARY KEY, study_id varchar(36) NOT NULL, student_id varchar(36), student_email varchar(254) COLLATE utf8mb4_bin NOT NULL,
 participant_id varchar(36), study_consent_id varchar(36), outcome varchar(40) NOT NULL, reason text, answers_json json NOT NULL,
 created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), FOREIGN KEY(study_id) REFERENCES studies(id), FOREIGN KEY(student_id) REFERENCES students(id),
 FOREIGN KEY(participant_id) REFERENCES participants(id), FOREIGN KEY(study_consent_id) REFERENCES study_consents(id), INDEX(study_id), INDEX(student_id), INDEX(study_consent_id)
) ENGINE=InnoDB;
CREATE TABLE api_rate_limits (
 bucket_key char(64) PRIMARY KEY, request_count int NOT NULL, window_ends_at datetime(6) NOT NULL, updated_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX(window_ends_at)
) ENGINE=InnoDB;
CREATE TABLE withdrawal_events (
 id varchar(36) PRIMARY KEY, study_id varchar(36) NOT NULL, student_id varchar(36) NOT NULL, actor_id varchar(36) NOT NULL, withdrawn_at datetime(6) NOT NULL,
 UNIQUE(study_id,student_id), FOREIGN KEY(study_id) REFERENCES studies(id), FOREIGN KEY(student_id) REFERENCES students(id), FOREIGN KEY(actor_id) REFERENCES auth_user(id)
) ENGINE=InnoDB;
CREATE TABLE research_progress_events (
 id varchar(36) PRIMARY KEY, participant_id varchar(36) NOT NULL, action varchar(30) NOT NULL, created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 FOREIGN KEY(participant_id) REFERENCES participants(id), UNIQUE(participant_id,action)
) ENGINE=InnoDB;
-- Separately permissioned linkage: excluded from ordinary research exports and browser queries.
CREATE TABLE oli_linkage (
 participant_id varchar(36) PRIMARY KEY, matching_email varchar(254) COLLATE utf8mb4_bin NOT NULL, oli_account_id varchar(255) NOT NULL,
 linked_by varchar(36) NOT NULL, linked_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 FOREIGN KEY(participant_id) REFERENCES participants(id), FOREIGN KEY(linked_by) REFERENCES auth_user(id)
) ENGINE=InnoDB;
CREATE TABLE linkage_access (user_id varchar(36) PRIMARY KEY, FOREIGN KEY(user_id) REFERENCES researchers(id)) ENGINE=InnoDB;
CREATE TABLE linkage_events (id varchar(36) PRIMARY KEY, participant_id varchar(36) NOT NULL, actor_id varchar(36) NOT NULL, action varchar(20) NOT NULL, created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)) ENGINE=InnoDB;
-- Lossless archive includes superseded demographics, unknown columns, original timestamps and private ledgers.
CREATE TABLE migration_source_records (
 source_table varchar(100) NOT NULL, source_key char(64) NOT NULL, record_json json NOT NULL, sha256 char(64) NOT NULL,
 PRIMARY KEY(source_table,source_key)
) ENGINE=InnoDB;
