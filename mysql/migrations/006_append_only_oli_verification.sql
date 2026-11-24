-- Record verification evidence as append-only events. The app already has
-- INSERT on linkage_events; no new database permissions or identity updates.
ALTER TABLE linkage_events ADD COLUMN verification_reference text NULL,
  ADD COLUMN source_oli_account_id varchar(255) NULL,
  ADD COLUMN source_email varchar(254) COLLATE utf8mb4_bin NULL;
