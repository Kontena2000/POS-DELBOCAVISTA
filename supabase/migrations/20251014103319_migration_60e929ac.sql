-- Add permissive policies for anonymous users on venues table
-- This matches the pattern used for the clients table

-- INSERT policy for anon
CREATE POLICY "anon_insert_venues" ON venues
FOR INSERT
TO anon
WITH CHECK (true);

-- SELECT policy for anon
CREATE POLICY "anon_select_venues" ON venues
FOR SELECT
TO anon
USING (true);

-- UPDATE policy for anon
CREATE POLICY "anon_update_venues" ON venues
FOR UPDATE
TO anon
USING (true)
WITH CHECK (true);

-- DELETE policy for anon
CREATE POLICY "anon_delete_venues" ON venues
FOR DELETE
TO anon
USING (true);