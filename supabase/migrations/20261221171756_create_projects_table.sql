/*
# Create projects table for 3D Studio cloud saving

1. New Tables
- `projects`
  - `id` (uuid, primary key, auto-generated)
  - `name` (text, not null) — the project name shown in the studio
  - `data` (jsonb, not null) — the full scene: every object's type, name, transform, material color, and import source
  - `created_at` (timestamp, auto-set on insert)
  - `updated_at` (timestamp, auto-set on insert or update via trigger)

2. Modified Tables
- None. This is a new, standalone table.

3. Security
- Enable Row Level Security (RLS) on `projects`.
- Grant SELECT, INSERT, UPDATE, DELETE to `anon` and `authenticated` roles so the app (which runs without sign-in) can reach the table through the Data API.
- Policies allow full CRUD for `anon` + `authenticated` because this is a single-tenant, intentionally shared studio workspace with no user accounts.

4. Notes
- The `updated_at` column is kept current by a small trigger function so the studio can sort by "last saved".
- No user_id column: the app has no sign-in screen by design.
*/

CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON projects TO anon, authenticated;

DROP POLICY IF EXISTS "projects_select" ON projects;
CREATE POLICY "projects_select" ON projects
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "projects_insert" ON projects;
CREATE POLICY "projects_insert" ON projects
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "projects_update" ON projects;
CREATE POLICY "projects_update" ON projects
FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "projects_delete" ON projects;
CREATE POLICY "projects_delete" ON projects
FOR DELETE TO anon, authenticated USING (true);

CREATE OR REPLACE FUNCTION set_projects_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS projects_set_updated_at ON projects;
CREATE TRIGGER projects_set_updated_at
BEFORE UPDATE ON projects
FOR EACH ROW EXECUTE FUNCTION set_projects_updated_at();
