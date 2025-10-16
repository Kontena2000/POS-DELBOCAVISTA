-- Add notes column to suppliers table
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS notes TEXT;

-- Add comment for documentation
COMMENT ON COLUMN suppliers.notes IS 'Additional notes or comments about the supplier';