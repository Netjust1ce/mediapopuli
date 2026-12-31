// Additive, repeatable schema. Never modifies an existing v1 table.
export const TEAM_SCHEMA=[
 `CREATE TABLE IF NOT EXISTS mp_media (
 id CHAR(36) PRIMARY KEY, uploader CHAR(36) NOT NULL, purpose ENUM('content','avatar') NOT NULL,
 name VARCHAR(180) NOT NULL, mime VARCHAR(32) NOT NULL, size_bytes INT UNSIGNED NOT NULL, bytes MEDIUMBLOB NOT NULL,
 created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), INDEX(purpose,created_at), FOREIGN KEY(uploader) REFERENCES mp_staff(user_id)
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
 `CREATE TABLE IF NOT EXISTS mp_avatars (
 user_id CHAR(36) PRIMARY KEY, media_id CHAR(36) NOT NULL UNIQUE, FOREIGN KEY(user_id) REFERENCES mp_staff(user_id) ON DELETE CASCADE,
 FOREIGN KEY(media_id) REFERENCES mp_media(id)
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
 `CREATE TABLE IF NOT EXISTS mp_messages (
 id CHAR(36) PRIMARY KEY, sender CHAR(36) NOT NULL, recipient CHAR(36) NOT NULL, subject VARCHAR(180) NOT NULL, body TEXT NOT NULL,
 created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), read_at DATETIME(3) NULL,
 FOREIGN KEY(sender) REFERENCES mp_staff(user_id), FOREIGN KEY(recipient) REFERENCES mp_staff(user_id),
 INDEX(sender,created_at), INDEX(recipient,created_at)
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
 `CREATE TABLE IF NOT EXISTS mp_tasks (
 id CHAR(36) PRIMARY KEY, creator CHAR(36) NOT NULL, assignee CHAR(36) NOT NULL, content_id CHAR(36) NULL,
 title VARCHAR(180) NOT NULL, description TEXT NOT NULL, due_date DATE NULL, priority ENUM('normal','high','urgent') NOT NULL DEFAULT 'normal',
 status ENUM('todo','doing','review','done') NOT NULL DEFAULT 'todo', version INT UNSIGNED NOT NULL DEFAULT 1,
 created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
 FOREIGN KEY(creator) REFERENCES mp_staff(user_id), FOREIGN KEY(assignee) REFERENCES mp_staff(user_id),
 FOREIGN KEY(content_id) REFERENCES mp_content(id), INDEX(assignee,status), INDEX(creator,updated_at)
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
 `CREATE TABLE IF NOT EXISTS mp_notices (
 id CHAR(36) PRIMARY KEY, recipient CHAR(36) NOT NULL, kind VARCHAR(24) NOT NULL, entity_id CHAR(36) NOT NULL,
 title VARCHAR(220) NOT NULL, body VARCHAR(400) NOT NULL, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
 FOREIGN KEY(recipient) REFERENCES mp_staff(user_id), INDEX(recipient,created_at)
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
 `CREATE TABLE IF NOT EXISTS mp_notice_reads (
 user_id CHAR(36) NOT NULL, notice_key VARCHAR(48) NOT NULL, read_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
 PRIMARY KEY(user_id,notice_key), FOREIGN KEY(user_id) REFERENCES mp_staff(user_id) ON DELETE CASCADE
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
 "INSERT IGNORE INTO mp_install(name) VALUES ('team-v3')"
]
