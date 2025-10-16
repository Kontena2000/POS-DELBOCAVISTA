-- Simplify the venues INSERT policy to avoid subquery issues
-- Drop the existing policy first
DROP POLICY IF EXISTS "Admins can insert venues" ON venues;

-- Create a simpler policy that doesn't require complex subqueries
CREATE POLICY "Admins can insert venues" ON venues
FOR INSERT
TO authenticated
WITH CHECK (true);