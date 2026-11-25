-- Incremental runtime grants for migrations 008 + 009 native CTA delivery and telemetry on HCII MariaDB.
-- Executed by MariaDB root on learnlab_research right after migrate.cjs applies 008 and 009.
GRANT SELECT,INSERT,UPDATE ON learnlab_research.course_page_views TO 'learnlab_app'@'localhost';
GRANT SELECT,INSERT,UPDATE ON learnlab_research.course_quiz_attempts TO 'learnlab_app'@'localhost';
GRANT SELECT,INSERT ON learnlab_research.course_item_interactions TO 'learnlab_app'@'localhost';
GRANT SELECT,INSERT ON learnlab_research.course_events TO 'learnlab_app'@'localhost';
GRANT SELECT,INSERT ON learnlab_research.datashop_anon_map TO 'learnlab_app'@'localhost';
GRANT SELECT ON learnlab_research.research_course_page_views TO 'learnlab_app'@'localhost';
GRANT SELECT ON learnlab_research.research_course_quiz_attempts TO 'learnlab_app'@'localhost';
GRANT SELECT ON learnlab_research.research_course_item_interactions TO 'learnlab_app'@'localhost';
GRANT SELECT ON learnlab_research.research_course_events TO 'learnlab_app'@'localhost';
FLUSH PRIVILEGES;
