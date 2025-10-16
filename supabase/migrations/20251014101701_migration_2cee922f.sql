-- Add the missing phone and pin columns to the users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS phone TEXT,
ADD COLUMN IF NOT EXISTS pin TEXT;

-- Add comments to document the columns
COMMENT ON COLUMN users.phone IS 'User phone number';
COMMENT ON COLUMN users.pin IS 'User PIN for quick login/clock-in';