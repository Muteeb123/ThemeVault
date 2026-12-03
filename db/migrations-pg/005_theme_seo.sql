-- 005_theme_seo (PostgreSQL / Supabase): same columns as db/migrations/005_theme_seo.sql. Additive and nullable.
ALTER TABLE themes
  ADD COLUMN IF NOT EXISTS seo_title VARCHAR(120) NULL,
  ADD COLUMN IF NOT EXISTS seo_description VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS seo_keywords JSON NULL,
  ADD COLUMN IF NOT EXISTS seo_article JSON NULL,
  ADD COLUMN IF NOT EXISTS seo_faqs JSON NULL;
