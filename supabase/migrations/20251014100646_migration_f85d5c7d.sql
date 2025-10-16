-- Let's completely disable RLS on the clients table for development
-- This will allow any operation without any checks
ALTER TABLE clients DISABLE ROW LEVEL SECURITY;

-- Verify RLS is disabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'clients';