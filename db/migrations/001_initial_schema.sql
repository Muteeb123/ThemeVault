-- 001_initial_schema: catalog, private theme files and admin authentication.
-- Applied by `npm run db:migrate`; never edit an applied migration — add a new file instead.

CREATE TABLE technologies (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(80) NOT NULL,
  name VARCHAR(80) NOT NULL,
  icon VARCHAR(40) NOT NULL DEFAULT 'code',
  summary VARCHAR(255) NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  file_format VARCHAR(120) NOT NULL DEFAULT 'ZIP',
  related_slugs JSON NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_technologies_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE categories (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(80) NOT NULL,
  name VARCHAR(80) NOT NULL,
  icon VARCHAR(40) NOT NULL DEFAULT 'folder',
  summary VARCHAR(255) NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  related_slugs JSON NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE themes (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id VARCHAR(20) NOT NULL,
  slug VARCHAR(100) NOT NULL,
  status ENUM('draft', 'published') NOT NULL DEFAULT 'draft',
  title VARCHAR(120) NOT NULL,
  short_description VARCHAR(255) NOT NULL,
  description JSON NOT NULL,
  technology_id INT UNSIGNED NOT NULL,
  category_id INT UNSIGNED NOT NULL,
  version VARCHAR(20) NOT NULL DEFAULT '1.0.0',
  included_files JSON NOT NULL,
  installation JSON NOT NULL,
  license_status ENUM('free', 'open-source') NOT NULL DEFAULT 'free',
  license_name VARCHAR(120) NOT NULL,
  license_summary VARCHAR(255) NOT NULL DEFAULT '',
  license_redistribution TEXT NOT NULL,
  file_format VARCHAR(40) NOT NULL DEFAULT 'ZIP',
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  is_trending TINYINT(1) NOT NULL DEFAULT 0,
  sample_downloads INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Sample/demo data only',
  popularity_score INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Sample/demo data only',
  thumbnail_src VARCHAR(255) NULL,
  thumbnail_alt VARCHAR(255) NULL,
  thumbnail_width INT UNSIGNED NULL,
  thumbnail_height INT UNSIGNED NULL,
  file_available TINYINT(1) NOT NULL DEFAULT 0,
  published_on DATE NOT NULL,
  content_updated_on DATE NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_themes_slug (slug),
  UNIQUE KEY uq_themes_public_id (public_id),
  KEY ix_themes_status (status),
  KEY ix_themes_technology (technology_id),
  KEY ix_themes_category (category_id),
  CONSTRAINT fk_themes_technology FOREIGN KEY (technology_id) REFERENCES technologies (id) ON DELETE RESTRICT,
  CONSTRAINT fk_themes_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE theme_features (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  theme_id INT UNSIGNED NOT NULL,
  position SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  text VARCHAR(255) NOT NULL,
  PRIMARY KEY (id),
  KEY ix_theme_features_theme (theme_id, position),
  CONSTRAINT fk_theme_features_theme FOREIGN KEY (theme_id) REFERENCES themes (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE theme_screenshots (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  theme_id INT UNSIGNED NOT NULL,
  position SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  src VARCHAR(255) NOT NULL,
  alt VARCHAR(255) NOT NULL,
  width INT UNSIGNED NOT NULL,
  height INT UNSIGNED NOT NULL,
  storage_key VARCHAR(120) NULL COMMENT 'Set for admin uploads (storage/media); NULL for bundled images',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_theme_screenshots_theme (theme_id, position),
  CONSTRAINT fk_theme_screenshots_theme FOREIGN KEY (theme_id) REFERENCES themes (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE theme_files (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  theme_id INT UNSIGNED NOT NULL,
  storage_key CHAR(36) NOT NULL COMMENT 'Random file name inside private storage; never exposed',
  original_name VARCHAR(255) NOT NULL,
  size_bytes BIGINT UNSIGNED NOT NULL,
  sha256 CHAR(64) NOT NULL,
  mime VARCHAR(80) NOT NULL,
  is_current TINYINT(1) NOT NULL DEFAULT 1,
  uploaded_by INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_theme_files_storage_key (storage_key),
  KEY ix_theme_files_theme (theme_id, is_current),
  CONSTRAINT fk_theme_files_theme FOREIGN KEY (theme_id) REFERENCES themes (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE admins (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(190) NOT NULL,
  name VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  failed_attempts SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  locked_until DATETIME NULL,
  last_login_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admins_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE admin_sessions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  admin_id INT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL COMMENT 'SHA-256 of the cookie token; the raw token is never stored',
  expires_at DATETIME NOT NULL,
  ip VARCHAR(64) NULL,
  user_agent VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admin_sessions_token (token_hash),
  KEY ix_admin_sessions_admin (admin_id),
  KEY ix_admin_sessions_expires (expires_at),
  CONSTRAINT fk_admin_sessions_admin FOREIGN KEY (admin_id) REFERENCES admins (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE login_attempts (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(190) NOT NULL,
  ip VARCHAR(64) NOT NULL,
  success TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_login_attempts_email (email, created_at),
  KEY ix_login_attempts_ip (ip, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
