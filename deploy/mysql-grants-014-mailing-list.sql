-- Incremental runtime & mail-worker grants for migration 014 (isolated research course mailing list) on HCII MariaDB.
GRANT SELECT,INSERT,UPDATE ON learnlab_research.course_mailing_list_subscribers TO 'learnlab_app'@'localhost';
GRANT SELECT,INSERT ON learnlab_research.course_mailing_list_broadcasts TO 'learnlab_app'@'localhost';
GRANT SELECT,INSERT,UPDATE ON learnlab_research.course_mailing_list_outbox TO 'learnlab_app'@'localhost';

GRANT SELECT ON learnlab_research.course_mailing_list_subscribers TO 'learnlab_mail'@'localhost';
GRANT SELECT,UPDATE ON learnlab_research.course_mailing_list_outbox TO 'learnlab_mail'@'localhost';
FLUSH PRIVILEGES;
