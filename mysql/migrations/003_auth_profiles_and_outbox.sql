CREATE TRIGGER auth_profile AFTER INSERT ON auth_user FOR EACH ROW
BEGIN
 IF NEW.accountType='researcher' THEN
 INSERT INTO researchers(id,email,full_name) VALUES(NEW.id,LOWER(NEW.email),NEW.name);
 ELSE
 INSERT INTO students(id,email,full_name) VALUES(NEW.id,LOWER(NEW.email),NEW.name);
 END IF;
END;
-- migrate:split
CREATE TABLE auth_mail_outbox (
 id varchar(36) PRIMARY KEY, payload longtext, message_key char(64) NOT NULL UNIQUE,
 attempts int NOT NULL DEFAULT 0, created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 available_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), sent_at datetime(6), INDEX(sent_at,available_at)
) ENGINE=InnoDB;
