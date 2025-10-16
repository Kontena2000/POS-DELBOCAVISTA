-- Drop all existing RLS policies on the clients table
DROP POLICY IF EXISTS "dev_allow_all_delete" ON clients;
DROP POLICY IF EXISTS "dev_allow_all_insert" ON clients;
DROP POLICY IF EXISTS "dev_allow_all_select" ON clients;
DROP POLICY IF EXISTS "dev_allow_all_update" ON clients;

-- Verify RLS is still disabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'clients';

-- Verify no policies remain
SELECT policyname 
FROM pg_policies 
WHERE tablename = 'clients';