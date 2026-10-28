/*
# Add logo support and logo templates

1. Changes
- Add `logo_url` column to `quotes` table (text, nullable) — stores the public URL of an uploaded business logo.
- Create `logo_templates` table — stores saved logo templates so businesses can reuse them across quotes.
  - `id` (uuid, primary key)
  - `name` (text, name for the template, e.g. "My Company Logo")
  - `logo_url` (text, public URL to the logo image in storage)
  - `created_at` (timestamptz, when the template was created)
2. Storage
- Create a public storage bucket `logos` for storing logo image files.
- Allow public read access to the bucket.
- Allow anon + authenticated insert (upload) and delete of objects.
3. Security
- Enable RLS on `logo_templates`.
- Grant CRUD to `anon` + `authenticated` (single-tenant, no sign-in app).
- Policies allow all CRUD for anon + authenticated (intentionally shared/public data).
*/

-- Add logo_url to quotes table
ALTER TABLE quotes ADD COLUMN IF NOT EXISTS logo_url text;

-- Create logo_templates table
CREATE TABLE IF NOT EXISTS logo_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT '',
  logo_url text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE logo_templates ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON logo_templates TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_logo_templates" ON logo_templates;
CREATE POLICY "anon_select_logo_templates" ON logo_templates FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_logo_templates" ON logo_templates;
CREATE POLICY "anon_insert_logo_templates" ON logo_templates FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_logo_templates" ON logo_templates;
CREATE POLICY "anon_update_logo_templates" ON logo_templates FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_logo_templates" ON logo_templates;
CREATE POLICY "anon_delete_logo_templates" ON logo_templates FOR DELETE
TO anon, authenticated USING (true);

-- Create storage bucket for logos
INSERT INTO storage.buckets (id, name, public)
VALUES ('logos', 'logos', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies: allow public read, anon+authenticated upload and delete
DROP POLICY IF EXISTS "public_read_logos" ON storage.objects;
CREATE POLICY "public_read_logos" ON storage.objects FOR SELECT
TO public USING (bucket_id = 'logos');

DROP POLICY IF EXISTS "anon_upload_logos" ON storage.objects;
CREATE POLICY "anon_upload_logos" ON storage.objects FOR INSERT
TO anon, authenticated WITH CHECK (bucket_id = 'logos');

DROP POLICY IF EXISTS "anon_delete_logos" ON storage.objects;
CREATE POLICY "anon_delete_logos" ON storage.objects FOR DELETE
TO anon, authenticated USING (bucket_id = 'logos');
