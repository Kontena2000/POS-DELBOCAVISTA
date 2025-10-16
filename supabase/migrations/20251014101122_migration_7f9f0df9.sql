-- Drop all existing RLS policies on the clients table
DROP POLICY IF EXISTS "dev_allow_all_delete" ON clients;
DROP POLICY IF EXISTS "dev_allow_all_insert" ON clients;
DROP POLICY IF EXISTS "dev_allow_all_select" ON clients;
DROP POLICY IF EXISTS "dev_allow_all_update" ON clients;

-- Create permissive policies with explicit role specifications
-- SELECT policy for anon role
CREATE POLICY "anon_select_clients" ON clients
  FOR SELECT
  TO anon
  USING (true);

-- INSERT policy for anon role
CREATE POLICY "anon_insert_clients" ON clients
  FOR INSERT
  TO anon
  WITH CHECK (true);

-- UPDATE policy for anon role
CREATE POLICY "anon_update_clients" ON clients
  FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

-- DELETE policy for anon role
CREATE POLICY "anon_delete_clients" ON clients
  FOR DELETE
  TO anon
  USING (true);

-- SELECT policy for authenticated role
CREATE POLICY "authenticated_select_clients" ON clients
  FOR SELECT
  TO authenticated
  USING (true);

-- INSERT policy for authenticated role
CREATE POLICY "authenticated_insert_clients" ON clients
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- UPDATE policy for authenticated role
CREATE POLICY "authenticated_update_clients" ON clients
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- DELETE policy for authenticated role
CREATE POLICY "authenticated_delete_clients" ON clients
  FOR DELETE
  TO authenticated
  USING (true);

-- Verify the policies are created correctly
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