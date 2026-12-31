-- MediaPopuli : MySQL/MariaDB (InnoDB, utf8mb4). Importer uniquement dans la base dédiée.
SET NAMES utf8mb4;
CREATE TABLE IF NOT EXISTS mp_install (
 name VARCHAR(64) PRIMARY KEY, installed_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO mp_install(name) VALUES ('schema-v1');
CREATE TABLE IF NOT EXISTS mp_staff (
 user_id CHAR(36) PRIMARY KEY, display_name VARCHAR(120) NOT NULL, email VARCHAR(254) NOT NULL UNIQUE,
 role ENUM('owner','admin','editor','reviewer','recruiter','commercial','data_manager','technician','reader') NOT NULL,
 active BOOLEAN NOT NULL DEFAULT FALSE, password_hash VARCHAR(255) NULL,
 created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS mp_sessions (
 token_hash CHAR(64) PRIMARY KEY, user_id CHAR(36) NOT NULL, expires_at DATETIME(3) NOT NULL,
 created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
 FOREIGN KEY(user_id) REFERENCES mp_staff(user_id) ON DELETE CASCADE, INDEX(expires_at), INDEX(user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS mp_invites (
 token_hash CHAR(64) PRIMARY KEY, user_id CHAR(36) NOT NULL UNIQUE, expires_at DATETIME(3) NOT NULL,
 FOREIGN KEY(user_id) REFERENCES mp_staff(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS mp_content (
 id CHAR(36) PRIMARY KEY, kind ENUM('reports','jobs','regions','campaigns','social','tweets','radio','rates','settings','translations','seo') NOT NULL,
 slug VARCHAR(100) NOT NULL, payload JSON NOT NULL,
 status ENUM('draft','review','published','archived') NOT NULL DEFAULT 'draft', owner_id CHAR(36) NULL,
 position INT UNSIGNED NOT NULL DEFAULT 0, version INT UNSIGNED NOT NULL DEFAULT 1,
 created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
 UNIQUE KEY(kind,slug), FOREIGN KEY(owner_id) REFERENCES mp_staff(user_id), INDEX(kind,status,updated_at), INDEX(owner_id),
 CHECK(position<=100000), CHECK(JSON_VALID(payload))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS mp_public_content (
 content_id CHAR(36) PRIMARY KEY, kind VARCHAR(24) NOT NULL, slug VARCHAR(100) NOT NULL, payload JSON NOT NULL,
 position INT UNSIGNED NOT NULL DEFAULT 0, published_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
 UNIQUE KEY(kind,slug), FOREIGN KEY(content_id) REFERENCES mp_content(id) ON DELETE CASCADE, INDEX(kind,position)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS mp_revisions (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, content_id CHAR(36) NOT NULL, version INT UNSIGNED NOT NULL,
 payload JSON NOT NULL, status VARCHAR(16) NOT NULL, actor CHAR(36) NULL, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
 UNIQUE KEY(content_id,version), FOREIGN KEY(content_id) REFERENCES mp_content(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS mp_inbox (
 id CHAR(36) PRIMARY KEY, kind ENUM('application','production','advertising','radio_question','download','donation') NOT NULL,
 subject VARCHAR(300) NOT NULL, email VARCHAR(254) NULL, payload JSON NOT NULL,
 status ENUM('new','in_progress','processed','closed') NOT NULL DEFAULT 'new', cv_path VARCHAR(100) NULL, cv_name VARCHAR(100) NULL,
 created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
 INDEX(kind,status,created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- Le CV n'est jamais stocké sous public/ ni accessible par une URL statique.
CREATE TABLE IF NOT EXISTS mp_cv (
 inbox_id CHAR(36) PRIMARY KEY, filename VARCHAR(100) NOT NULL, mime VARCHAR(100) NOT NULL, bytes MEDIUMBLOB NOT NULL,
 FOREIGN KEY(inbox_id) REFERENCES mp_inbox(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS mp_audit (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, actor CHAR(36) NULL, entity VARCHAR(32) NOT NULL, entity_id VARCHAR(100) NOT NULL,
 action VARCHAR(32) NOT NULL, details JSON NOT NULL, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), INDEX(created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS mp_limits (
 key_hash CHAR(64) NOT NULL, bucket BIGINT UNSIGNED NOT NULL, attempts INT UNSIGNED NOT NULL DEFAULT 1, PRIMARY KEY(key_hash,bucket), INDEX(bucket)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
