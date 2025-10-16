-- First, let's completely drop ALL policies on the clients table and start fresh
DROP POLICY IF EXISTS "Allow insert with anon key for development" ON clients;
DROP POLICY IF EXISTS "Allow select with anon key for development" ON clients;
DROP POLICY IF EXISTS "Allow update with anon key for development" ON clients;
DROP POLICY IF EXISTS "Allow delete with anon key for development" ON clients;

-- Verify RLS is enabled
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

-- Create completely permissive policies for development
-- These will allow ALL operations without any checks
CREATE POLICY "dev_allow_all_insert" ON clients 
  FOR INSERT 
  TO public, anon, authenticated
  WITH CHECK (true);

CREATE POLICY "dev_allow_all_select" ON clients 
  FOR SELECT 
  TO public, anon, authenticated
  USING (true);

CREATE POLICY "dev_allow_all_update" ON clients 
  FOR UPDATE 
  TO public, anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "dev_allow_all_delete" ON clients 
  FOR DELETE 
  TO public, anon, authenticated
  USING (true);

-- Verify the policies were created
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd
FROM pg_policies 
WHERE tablename = 'clients'
ORDER BY policyname;