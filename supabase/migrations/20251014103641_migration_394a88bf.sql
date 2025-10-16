-- Add xendit_api_key column to venues table
ALTER TABLE venues ADD COLUMN IF NOT EXISTS xendit_api_key TEXT NULL;

-- Add a comment to document the column
COMMENT ON COLUMN venues.xendit_api_key IS 'Xendit payment gateway API key for this venue';