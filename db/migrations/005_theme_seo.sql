-- 005_theme_seo: stored, hand-reviewed SEO copy per theme. Additive only; every column is nullable,
-- so existing rows and code keep working. Filled by `npm run seo:apply` from data/seo/themes-seo.json.
ALTER TABLE themes
  ADD COLUMN seo_title VARCHAR(120) NULL,
  ADD COLUMN seo_description VARCHAR(255) NULL,
  ADD COLUMN seo_keywords JSON NULL,
  ADD COLUMN seo_article JSON NULL,
  ADD COLUMN seo_faqs JSON NULL;
