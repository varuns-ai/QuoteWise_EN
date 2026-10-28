/*
# Add quote detail fields: expiry date, scope/exclusions, payment terms

1. Changes
- Add `expiry_date` (text) to `quotes` — stores the quote validity date as a string (e.g. "2026-11-15"). Text type so the frontend can store the date picker value directly.
- Add `scope_exclusions` (text) to `quotes` — stores scope and exclusions notes for the client.
- Add `payment_terms` (text) to `quotes` — stores payment terms text (e.g. "50% deposit, 50% on completion").
2. Security
- No policy changes needed — existing policies already allow anon + authenticated full CRUD on the quotes table.
- These columns are set by the frontend and used for display, not for RLS enforcement.
3. Notes
- All three columns are nullable (text) so existing saved quotes without these fields still load correctly.
*/

ALTER TABLE quotes ADD COLUMN IF NOT EXISTS expiry_date text;
ALTER TABLE quotes ADD COLUMN IF NOT EXISTS scope_exclusions text;
ALTER TABLE quotes ADD COLUMN IF NOT EXISTS payment_terms text;
