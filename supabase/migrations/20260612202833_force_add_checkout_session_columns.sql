ALTER TABLE checkout_sessions ADD COLUMN IF NOT EXISTS event_id text;
ALTER TABLE checkout_sessions ADD COLUMN IF NOT EXISTS coupon_code text;
ALTER TABLE checkout_sessions ADD COLUMN IF NOT EXISTS utm_source text;
ALTER TABLE checkout_sessions ADD COLUMN IF NOT EXISTS utm_medium text;
ALTER TABLE checkout_sessions ADD COLUMN IF NOT EXISTS utm_campaign text;
ALTER TABLE checkout_sessions ADD COLUMN IF NOT EXISTS utm_term text;
ALTER TABLE checkout_sessions ADD COLUMN IF NOT EXISTS utm_content text;
NOTIFY pgrst, 'reload schema';
