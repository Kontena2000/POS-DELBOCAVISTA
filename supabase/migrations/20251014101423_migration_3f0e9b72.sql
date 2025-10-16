-- Add the missing default_venue_id column to the users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS default_venue_id UUID REFERENCES venues(id) ON DELETE SET NULL;

-- Add a comment to document the column
COMMENT ON COLUMN users.default_venue_id IS 'Default venue for quick clock-in';