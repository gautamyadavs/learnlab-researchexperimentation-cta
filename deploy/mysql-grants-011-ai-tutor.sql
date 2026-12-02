-- Incremental runtime grants for migration 011 AI tutor turns and practice timers on HCII MariaDB.
GRANT SELECT,INSERT,UPDATE ON learnlab_research.course_practice_timers TO 'learnlab_app'@'localhost';
GRANT SELECT,INSERT ON learnlab_research.course_ai_tutor_turns TO 'learnlab_app'@'localhost';
GRANT SELECT ON learnlab_research.research_course_practice_timers TO 'learnlab_app'@'localhost';
GRANT SELECT ON learnlab_research.research_course_ai_tutor_turns TO 'learnlab_app'@'localhost';
FLUSH PRIVILEGES;
