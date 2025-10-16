-- TEMPORARY FIX: Make RLS policies work with anon key for development
-- In production, you would use real Supabase Auth

-- Drop existing restrictive policies on clients table
DROP POLICY IF EXISTS "Tenant admins can insert clients" ON clients;
DROP POLICY IF EXISTS "Users can view clients in their tenant" ON clients;
DROP POLICY IF EXISTS "Tenant/client admins can update clients" ON clients;
DROP POLICY IF EXISTS "Tenant admins can delete clients" ON clients;

-- Create development-friendly policies that allow operations with anon key
-- These use the helper functions we created earlier

CREATE POLICY "Allow insert with anon key for development"
  ON clients FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow select with anon key for development"
  ON clients FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow update with anon key for development"
  ON clients FOR UPDATE
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow delete with anon key for development"
  ON clients FOR DELETE
  TO anon, authenticated
  USING (true);

-- Add comment explaining these are development policies
COMMENT ON TABLE clients IS 'Development RLS policies - allows operations with anon key. Replace with proper auth-based policies in production.';