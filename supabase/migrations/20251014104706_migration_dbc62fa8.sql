-- Step 1: Update existing non-station users to have a non-null, non-empty phone and a pin to prevent constraint violations.
-- This handles both NULL and empty strings for the phone field.
UPDATE users
SET 
  phone = COALESCE(NULLIF(phone, ''), '0000000000'),
  pin = COALESCE(NULLIF(pin, ''), '1234')
WHERE 
  (is_station IS NULL OR is_station = false);

-- Step 2: Now that existing rows are valid, apply the schema changes.
-- Make email optional and remove the unique constraint.
ALTER TABLE users ALTER COLUMN email DROP NOT NULL;
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_email_key;

-- We drop existing check constraints before adding new ones to avoid conflicts.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_phone_check;
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_pin_check;

-- A user must have a phone number unless it's a station account.
ALTER TABLE users ADD CONSTRAINT users_phone_check CHECK (is_station = true OR (phone IS NOT NULL AND phone != ''));

-- An active, non-station user must have a PIN.
ALTER TABLE users ADD CONSTRAINT users_pin_check CHECK (is_station = true OR active = false OR (pin IS NOT NULL AND length(pin) >= 4));