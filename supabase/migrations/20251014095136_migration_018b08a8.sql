-- Add the missing fixed_fee column to the clients table
ALTER TABLE clients ADD COLUMN IF NOT EXISTS fixed_fee numeric(15,2) DEFAULT 0;

-- Add a comment to document the column
COMMENT ON COLUMN clients.fixed_fee IS 'Fixed monthly management fee in addition to percentage-based fee';