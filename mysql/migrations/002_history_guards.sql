-- One statement per section; migration runner preserves compound trigger bodies.
CREATE TRIGGER consent_no_delete BEFORE DELETE ON study_consents FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Consent history cannot be deleted';
-- migrate:split
CREATE TRIGGER consent_immutable BEFORE UPDATE ON study_consents FOR EACH ROW
BEGIN
 IF NOT(OLD.id<=>NEW.id) OR NOT(OLD.study_id<=>NEW.study_id) OR NOT(OLD.student_id<=>NEW.student_id) OR NOT(OLD.student_email<=>NEW.student_email)
 OR NOT(OLD.consent_version<=>NEW.consent_version) OR NOT(BINARY OLD.consent_text_snapshot<=>BINARY NEW.consent_text_snapshot)
 OR NOT(BINARY OLD.pre_consent_snapshot<=>BINARY NEW.pre_consent_snapshot) OR NOT(BINARY OLD.irb_protocol_snapshot<=>BINARY NEW.irb_protocol_snapshot)
 OR NOT(OLD.consented_at<=>NEW.consented_at) OR NOT(OLD.affirmations<=>NEW.affirmations)
 OR (OLD.withdrawn_at IS NOT NULL AND NOT(OLD.withdrawn_at<=>NEW.withdrawn_at)) THEN
 SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Consent history is immutable';
 END IF;
END;
-- migrate:split
CREATE TRIGGER assignment_immutable BEFORE UPDATE ON participants FOR EACH ROW
BEGIN
 IF NOT(OLD.study_id<=>NEW.study_id) OR NOT(OLD.condition_id<=>NEW.condition_id) OR NOT(OLD.student_auth_id<=>NEW.student_auth_id)
 OR NOT(OLD.student_id<=>NEW.student_id) OR NOT(OLD.created_at<=>NEW.created_at) OR NOT(OLD.access_expires_at<=>NEW.access_expires_at)
 OR NOT(OLD.consent_given_at<=>NEW.consent_given_at) OR NOT(OLD.consent_version<=>NEW.consent_version)
 OR (OLD.withdrawn_at IS NOT NULL AND NOT(OLD.withdrawn_at<=>NEW.withdrawn_at)) THEN
 SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Assignment, withdrawal and access window are immutable';
 END IF;
END;
-- migrate:split
CREATE TRIGGER ledger_no_delete BEFORE DELETE ON irb_consent_ledger FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Consent capacity ledger is permanent';
-- migrate:split
CREATE TRIGGER ledger_no_update BEFORE UPDATE ON irb_consent_ledger FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Consent capacity ledger is permanent';
-- migrate:split
CREATE VIEW research_survey_responses AS SELECT r.* FROM survey_responses r JOIN participants p ON p.id=r.participant_id WHERE p.withdrawn_at IS NULL OR r.created_at<p.withdrawn_at;
-- migrate:split
CREATE VIEW research_background_check_responses AS SELECT r.* FROM background_check_responses r JOIN participants p ON p.id=r.participant_id WHERE p.withdrawn_at IS NULL OR r.created_at<p.withdrawn_at;
-- migrate:split
CREATE VIEW research_activity AS SELECT e.* FROM research_progress_events e JOIN participants p ON p.id=e.participant_id WHERE p.withdrawn_at IS NULL OR e.created_at<p.withdrawn_at;
