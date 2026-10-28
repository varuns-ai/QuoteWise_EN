/*
# Create quotes table

1. New Tables
- `quotes`
  - `id` (uuid, primary key)
  - `business` (text, business name)
  - `client` (text, client name)
  - `project` (text, project name)
  - `description` (text, optional project description)
  - `hours` (numeric, estimated hours)
  - `rate` (numeric, hourly rate)
  - `expenses` (numeric, extra expenses)
  - `buffer` (numeric, contingency percentage)
  - `margin` (numeric, target margin percentage)
  - `tax` (numeric, tax rate percentage)
  - `labor` (numeric, calculated labor cost)
  - `subtotal` (numeric, calculated price before tax)
  - `tax_amount` (numeric, calculated tax amount)
  - `total` (numeric, calculated total)
  - `created_at` (timestamp, when the quote was created)

2. Security
- Enable RLS on `quotes`.
- Grant CRUD to `anon` + `authenticated` so the Data API can reach the table.
- Allow anon + authenticated CRUD because the data is intentionally shared/public (no sign-in app).
*/

CREATE TABLE IF NOT EXISTS quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business text NOT NULL DEFAULT '',
  client text NOT NULL DEFAULT '',
  project text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  hours numeric NOT NULL DEFAULT 0,
  rate numeric NOT NULL DEFAULT 0,
  expenses numeric NOT NULL DEFAULT 0,
  buffer numeric NOT NULL DEFAULT 0,
  margin numeric NOT NULL DEFAULT 0,
  tax numeric NOT NULL DEFAULT 0,
  labor numeric NOT NULL DEFAULT 0,
  subtotal numeric NOT NULL DEFAULT 0,
  tax_amount numeric NOT NULL DEFAULT 0,
  total numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE quotes ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON quotes TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_quotes" ON quotes;
CREATE POLICY "anon_select_quotes" ON quotes FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_quotes" ON quotes;
CREATE POLICY "anon_insert_quotes" ON quotes FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_quotes" ON quotes;
CREATE POLICY "anon_update_quotes" ON quotes FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_quotes" ON quotes;
CREATE POLICY "anon_delete_quotes" ON quotes FOR DELETE
TO anon, authenticated USING (true);
