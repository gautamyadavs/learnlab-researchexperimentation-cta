-- Incremental runtime grants for migration 012 cross-study course certificates on HCII MariaDB.
GRANT SELECT,INSERT ON learnlab_research.course_certificates TO 'learnlab_app'@'localhost';
FLUSH PRIVILEGES;
