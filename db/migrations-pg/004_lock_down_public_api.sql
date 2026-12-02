-- 004_lock_down_public_api (PostgreSQL only): Supabase exposes the "public" schema through its REST API.
-- The app connects as the table owner (bypasses RLS), so enabling RLS with no policies keeps every table
-- (admins, sessions, tokens…) unreadable for the anon/authenticated API roles. Safe on plain Postgres too.

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['schema_migrations', 'technologies', 'categories', 'themes', 'theme_features', 'theme_screenshots',
                           'theme_files', 'admins', 'admin_sessions', 'login_attempts', 'download_tokens', 'download_events',
                           'ad_settings', 'ad_sessions'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
      EXECUTE format('REVOKE ALL ON TABLE %I FROM anon', t);
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
      EXECUTE format('REVOKE ALL ON TABLE %I FROM authenticated', t);
    END IF;
  END LOOP;
END;
$$;
