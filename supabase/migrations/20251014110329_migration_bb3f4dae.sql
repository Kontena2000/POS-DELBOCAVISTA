-- Make RLS policies work for both authenticated and unauthenticated users
-- This allows POS users (who use localStorage, not Supabase auth) to work

-- Update clients table policies to allow operations without auth
DROP POLICY IF EXISTS "authenticated_insert_clients" ON clients;
DROP POLICY IF EXISTS "authenticated_select_clients" ON clients;
DROP POLICY IF EXISTS "authenticated_update_clients" ON clients;
DROP POLICY IF EXISTS "authenticated_delete_clients" ON clients;

-- Recreate with more permissive rules
CREATE POLICY "allow_all_insert_clients" ON clients FOR INSERT WITH CHECK (true);
CREATE POLICY "allow_all_select_clients" ON clients FOR SELECT USING (true);
CREATE POLICY "allow_all_update_clients" ON clients FOR UPDATE USING (true);
CREATE POLICY "allow_all_delete_clients" ON clients FOR DELETE USING (true);

-- Update venues table policies similarly
DROP POLICY IF EXISTS "authenticated_insert_venues" ON venues;
DROP POLICY IF EXISTS "authenticated_select_venues" ON venues;
DROP POLICY IF EXISTS "authenticated_update_venues" ON venues;
DROP POLICY IF EXISTS "authenticated_delete_venues" ON venues;
DROP POLICY IF EXISTS "anon_insert_venues" ON venues;
DROP POLICY IF EXISTS "anon_select_venues" ON venues;
DROP POLICY IF EXISTS "anon_update_venues" ON venues;
DROP POLICY IF EXISTS "anon_delete_venues" ON venues;

CREATE POLICY "allow_all_insert_venues" ON venues FOR INSERT WITH CHECK (true);
CREATE POLICY "allow_all_select_venues" ON venues FOR SELECT USING (true);
CREATE POLICY "allow_all_update_venues" ON venues FOR UPDATE USING (true);
CREATE POLICY "allow_all_delete_venues" ON venues FOR DELETE USING (true);

-- Update users table policies
DROP POLICY IF EXISTS "authenticated_insert_users" ON users;
DROP POLICY IF EXISTS "authenticated_select_users" ON users;
DROP POLICY IF EXISTS "authenticated_update_users" ON users;
DROP POLICY IF EXISTS "authenticated_delete_users" ON users;
DROP POLICY IF EXISTS "anon_insert_users" ON users;
DROP POLICY IF EXISTS "anon_select_users" ON users;
DROP POLICY IF EXISTS "anon_update_users" ON users;
DROP POLICY IF EXISTS "anon_delete_users" ON users;

CREATE POLICY "allow_all_insert_users" ON users FOR INSERT WITH CHECK (true);
CREATE POLICY "allow_all_select_users" ON users FOR SELECT USING (true);
CREATE POLICY "allow_all_update_users" ON users FOR UPDATE USING (true);
CREATE POLICY "allow_all_delete_users" ON users FOR DELETE USING (true);