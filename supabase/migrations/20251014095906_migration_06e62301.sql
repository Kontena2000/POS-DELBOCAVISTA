-- Add missing columns to clients table
ALTER TABLE clients 
ADD COLUMN IF NOT EXISTS fixed_fee NUMERIC,
ADD COLUMN IF NOT EXISTS npwp TEXT;

-- Add comment for documentation
COMMENT ON COLUMN clients.fixed_fee IS 'Fixed monthly management fee in local currency';
COMMENT ON COLUMN clients.npwp IS 'Indonesian tax ID (Nomor Pokok Wajib Pajak)';