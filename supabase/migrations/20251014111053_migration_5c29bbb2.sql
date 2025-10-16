-- Drop existing restrictive policies on the orders table
DROP POLICY IF EXISTS "Enable read access for all users" ON public.orders;
DROP POLICY IF EXISTS "Users can insert their own orders" ON public.orders;
DROP POLICY IF EXISTS "Users can update their own orders" ON public.orders;
DROP POLICY IF EXISTS "Users can delete their own orders" ON public.orders;

-- Drop any other potential policies
DROP POLICY IF EXISTS "authenticated_insert_orders" ON public.orders;
DROP POLICY IF EXISTS "authenticated_select_orders" ON public.orders;
DROP POLICY IF EXISTS "authenticated_update_orders" ON public.orders;
DROP POLICY IF EXISTS "authenticated_delete_orders" ON public.orders;
DROP POLICY IF EXISTS "anon_insert_orders" ON public.orders;
DROP POLICY IF EXISTS "anon_select_orders" ON public.orders;
DROP POLICY IF EXISTS "anon_update_orders" ON public.orders;
DROP POLICY IF EXISTS "anon_delete_orders" ON public.orders;


-- Create new permissive policies for the orders table
CREATE POLICY "allow_all_insert_orders" ON public.orders FOR INSERT WITH CHECK (true);
CREATE POLICY "allow_all_select_orders" ON public.orders FOR SELECT USING (true);
CREATE POLICY "allow_all_update_orders" ON public.orders FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "allow_all_delete_orders" ON public.orders FOR DELETE USING (true);