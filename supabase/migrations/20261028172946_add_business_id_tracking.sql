/*
# Add business_id for per-business tracking

1. Changes
- Add `business_id` column to `quotes` table (text, not null, default '') — identifies which business created the quote.
- Add `business_id` column to `logo_templates` table (text, not null, default '') — identifies which business owns the template.
- Add index on `business_id` for both tables for faster filtering.
2. Security
- No policy changes needed — existing policies already allow anon + authenticated full CRUD.
- The business_id column is set by the frontend and used for filtering, not for RLS enforcement (single-tenant public app).
3. Notes
- This is a no-auth app where multiple businesses use the same platform. Each business gets a unique random ID stored in localStorage. All queries filter by business_id so businesses only see their own quotes and templates.
*/

ALTER TABLE quotes ADD COLUMN IF NOT EXISTS business_id text NOT NULL DEFAULT '';
ALTER TABLE logo_templates ADD COLUMN IF NOT EXISTS business_id text NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_quotes_business_id ON quotes(business_id);
CREATE INDEX IF NOT EXISTS idx_logo_templates_business_id ON logo_templates(business_id);
