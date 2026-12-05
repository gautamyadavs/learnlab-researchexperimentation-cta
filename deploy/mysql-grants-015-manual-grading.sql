-- Incremental runtime grants for migration 015 (manual post-test grading audit ledger & de-identified research view) on HCII MariaDB.
GRANT SELECT,INSERT ON learnlab_research.course_manual_grade_reviews TO 'learnlab_app'@'localhost';
GRANT SELECT ON learnlab_research.research_course_manual_grade_reviews TO 'learnlab_app'@'localhost';
FLUSH PRIVILEGES;
