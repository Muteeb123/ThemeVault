-- 003_advertisements: ad settings (single row, id = 1) and server-verified ad sessions.
-- Additive only. No settings row is inserted: the app treats a missing row as "all ads off".

CREATE TABLE ad_settings (
  id TINYINT UNSIGNED NOT NULL,
  ads_enabled TINYINT(1) NOT NULL DEFAULT 0,
  placement_listing TINYINT(1) NOT NULL DEFAULT 0,
  placement_detail TINYINT(1) NOT NULL DEFAULT 0,
  placement_download TINYINT(1) NOT NULL DEFAULT 0,
  require_ad_for_download TINYINT(1) NOT NULL DEFAULT 0,
  provider VARCHAR(40) NOT NULL DEFAULT 'test',
  min_watch_seconds SMALLINT UNSIGNED NOT NULL DEFAULT 15,
  test_mode TINYINT(1) NOT NULL DEFAULT 1,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  updated_by INT UNSIGNED NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_ad_settings_admin FOREIGN KEY (updated_by) REFERENCES admins (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE ad_sessions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id CHAR(32) NOT NULL COMMENT 'Random handle used in URLs',
  secret_hash CHAR(64) NOT NULL COMMENT 'SHA-256 of the httpOnly cookie secret that binds the session to the browser',
  theme_id INT UNSIGNED NOT NULL,
  provider VARCHAR(40) NOT NULL,
  is_test TINYINT(1) NOT NULL DEFAULT 1,
  min_seconds SMALLINT UNSIGNED NOT NULL,
  started_at DATETIME(3) NOT NULL,
  expires_at DATETIME(3) NOT NULL,
  completed_at DATETIME(3) NULL,
  verified_at DATETIME(3) NULL,
  consumed_at DATETIME(3) NULL,
  ip_hash CHAR(64) NULL,
  ua_hash CHAR(64) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_ad_sessions_public (public_id),
  UNIQUE KEY uq_ad_sessions_secret (secret_hash),
  KEY ix_ad_sessions_ip (ip_hash, started_at),
  KEY ix_ad_sessions_started (started_at),
  CONSTRAINT fk_ad_sessions_theme FOREIGN KEY (theme_id) REFERENCES themes (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
