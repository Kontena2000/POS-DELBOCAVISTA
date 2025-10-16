-- Re-enable RLS on the clients table
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

-- Create permissive policies that allow all operations
-- These are development-friendly policies that allow anon and authenticated roles full access

-- SELECT policy
CREATE POLICY "dev_allow_all_select" ON clients
  FOR SELECT
  TO public, anon, authenticated
  USING (true);

-- INSERT policy
CREATE POLICY "dev_allow_all_insert" ON clients
  FOR INSERT
  TO public, anon, authenticated
  WITH CHECK (true);

-- UPDATE policy
CREATE POLICY "dev_allow_all_update" ON clients
  FOR UPDATE
  TO public, anon, authenticated
  USING (true)
  WITH CHECK (true);

-- DELETE policy
CREATE POLICY "dev_allow_all_delete" ON clients
  FOR DELETE
  TO public, anon, authenticated
  USING (true);

-- Verify the policies are created
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies 
WHERE tablename = 'clients';