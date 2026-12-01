-- Keep draft timing across reloads and persist the provenance of each scored response.
ALTER TABLE course_quiz_attempts ADD COLUMN answer_timing_json json NULL
-- migrate:split
ALTER TABLE course_item_interactions
 ADD COLUMN answer_time_source varchar(24) NULL,
 ADD COLUMN answer_sequence int NULL
-- migrate:split
CREATE OR REPLACE VIEW research_course_item_interactions AS
 SELECT i.*
 FROM course_item_interactions i
 JOIN participants p ON p.id = i.participant_id
 WHERE i.occurred_at >= p.created_at
   AND (p.withdrawn_at IS NULL OR i.occurred_at < p.withdrawn_at)
   AND (p.access_expires_at IS NULL OR i.occurred_at < p.access_expires_at);
