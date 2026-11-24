-- Existing links require source review before inclusion in new OLI exports.
-- No account IDs, source evidence or historical study data are rewritten.
ALTER TABLE oli_linkage ADD COLUMN verification_reference text NULL, ADD COLUMN verified_at datetime(6) NULL;
