-- Add temporary authenticated policies for users table to help with development
-- These allow authenticated users to perform operations without strict RLS checks

CREATE POLICY "authenticated_select_users"
ON users FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "authenticated_insert_users"
ON users FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "authenticated_update_users"
ON users FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "authenticated_delete_users"
ON users FOR DELETE
TO authenticated
USING (true);