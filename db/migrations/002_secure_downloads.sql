-- 002_secure_downloads: single-use download tokens, anonymous download events and a real download counter.
-- Additive only (new tables + one new column); no existing data is changed or removed.

CREATE TABLE download_tokens (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  token_hash CHAR(64) NOT NULL COMMENT 'SHA-256 of the token; the raw token is never stored',
  theme_id INT UNSIGNED NOT NULL,
  theme_file_id INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  issued_ip_hash CHAR(64) NULL COMMENT 'Keyed hash, used only for rate limiting',
  issued_ua_hash CHAR(64) NULL,
  redeemed_ip_hash CHAR(64) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_download_tokens_hash (token_hash),
  KEY ix_download_tokens_ip (issued_ip_hash, created_at),
  KEY ix_download_tokens_theme (theme_id, created_at),
  KEY ix_download_tokens_expires (expires_at),
  CONSTRAINT fk_download_tokens_theme FOREIGN KEY (theme_id) REFERENCES themes (id) ON DELETE CASCADE,
  CONSTRAINT fk_download_tokens_file FOREIGN KEY (theme_file_id) REFERENCES theme_files (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE download_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  theme_id INT UNSIGNED NOT NULL,
  theme_file_id INT UNSIGNED NULL,
  file_version VARCHAR(20) NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  KEY ix_download_events_theme (theme_id, created_at),
  CONSTRAINT fk_download_events_theme FOREIGN KEY (theme_id) REFERENCES themes (id) ON DELETE CASCADE,
  CONSTRAINT fk_download_events_file FOREIGN KEY (theme_file_id) REFERENCES theme_files (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE themes ADD COLUMN download_count INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Real completed downloads' AFTER popularity_score;
