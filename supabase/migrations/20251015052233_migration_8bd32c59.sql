-- Add tax_id column to suppliers table
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS tax_id TEXT;

-- Add a comment to describe the column
COMMENT ON COLUMN suppliers.tax_id IS 'Tax identification number for the supplier';