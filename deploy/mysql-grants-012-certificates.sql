-- Incremental runtime grants for migrations 012–013 cross-study learner certificates & de-identified research view on HCII MariaDB.
GRANT SELECT,INSERT ON learnlab_research.course_certificates TO 'learnlab_app'@'localhost';
GRANT SELECT ON learnlab_research.research_course_certificates TO 'learnlab_app'@'localhost';
FLUSH PRIVILEGES;
