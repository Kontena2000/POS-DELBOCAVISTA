-- =====================================================
-- ROW-LEVEL SECURITY POLICIES
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE timesheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE management_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE management_invoice_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_settings ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- HELPER FUNCTION: Get user's tenant_id
-- =====================================================
CREATE OR REPLACE FUNCTION get_user_tenant_id()
RETURNS UUID AS $$
  SELECT tenant_id FROM users WHERE auth_user_id = auth.uid() LIMIT 1;
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- =====================================================
-- HELPER FUNCTION: Get user's role
-- =====================================================
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
  SELECT role FROM users WHERE auth_user_id = auth.uid() LIMIT 1;
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- =====================================================
-- HELPER FUNCTION: Get user's assigned venues
-- =====================================================
CREATE OR REPLACE FUNCTION get_user_venues()
RETURNS UUID[] AS $$
  SELECT assigned_venues FROM users WHERE auth_user_id = auth.uid() LIMIT 1;
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- =====================================================
-- TENANTS: Only tenant admins can manage
-- =====================================================
CREATE POLICY "Tenant admins can view their tenant" ON tenants
  FOR SELECT USING (id = get_user_tenant_id());

CREATE POLICY "Tenant admins can update their tenant" ON tenants
  FOR UPDATE USING (id = get_user_tenant_id() AND get_user_role() = 'TENANT_ADMIN');

-- =====================================================
-- CLIENTS: Tenant & client admins
-- =====================================================
CREATE POLICY "Users can view clients in their tenant" ON clients
  FOR SELECT USING (tenant_id = get_user_tenant_id());

CREATE POLICY "Tenant admins can insert clients" ON clients
  FOR INSERT WITH CHECK (tenant_id = get_user_tenant_id() AND get_user_role() = 'TENANT_ADMIN');

CREATE POLICY "Tenant/client admins can update clients" ON clients
  FOR UPDATE USING (
    tenant_id = get_user_tenant_id() AND 
    (get_user_role() IN ('TENANT_ADMIN', 'CLIENT_ADMIN'))
  );

CREATE POLICY "Tenant admins can delete clients" ON clients
  FOR DELETE USING (tenant_id = get_user_tenant_id() AND get_user_role() = 'TENANT_ADMIN');

-- =====================================================
-- VENUES: Scoped by client & venue assignment
-- =====================================================
CREATE POLICY "Users can view venues in their tenant" ON venues
  FOR SELECT USING (
    client_id IN (SELECT id FROM clients WHERE tenant_id = get_user_tenant_id())
  );

CREATE POLICY "Admins can insert venues" ON venues
  FOR INSERT WITH CHECK (
    client_id IN (SELECT id FROM clients WHERE tenant_id = get_user_tenant_id()) AND
    get_user_role() IN ('TENANT_ADMIN', 'CLIENT_ADMIN')
  );

CREATE POLICY "Admins can update venues" ON venues
  FOR UPDATE USING (
    client_id IN (SELECT id FROM clients WHERE tenant_id = get_user_tenant_id()) AND
    get_user_role() IN ('TENANT_ADMIN', 'CLIENT_ADMIN', 'VENUE_MANAGER')
  );

CREATE POLICY "Admins can delete venues" ON venues
  FOR DELETE USING (
    client_id IN (SELECT id FROM clients WHERE tenant_id = get_user_tenant_id()) AND
    get_user_role() IN ('TENANT_ADMIN', 'CLIENT_ADMIN')
  );

-- =====================================================
-- USERS: Tenant-scoped
-- =====================================================
CREATE POLICY "Users can view users in their tenant" ON users
  FOR SELECT USING (tenant_id = get_user_tenant_id());

CREATE POLICY "Admins can insert users" ON users
  FOR INSERT WITH CHECK (
    tenant_id = get_user_tenant_id() AND
    get_user_role() IN ('TENANT_ADMIN', 'CLIENT_ADMIN')
  );

CREATE POLICY "Admins can update users" ON users
  FOR UPDATE USING (
    tenant_id = get_user_tenant_id() AND
    get_user_role() IN ('TENANT_ADMIN', 'CLIENT_ADMIN', 'VENUE_MANAGER')
  );

CREATE POLICY "Users can update their own profile" ON users
  FOR UPDATE USING (auth_user_id = auth.uid());

-- =====================================================
-- SHIFTS: Venue-scoped
-- =====================================================
CREATE POLICY "Users can view shifts in their venues" ON shifts
  FOR SELECT USING (venue_id = ANY(get_user_venues()));

CREATE POLICY "Managers can manage shifts" ON shifts
  FOR ALL USING (
    venue_id = ANY(get_user_venues()) AND
    get_user_role() IN ('TENANT_ADMIN', 'CLIENT_ADMIN', 'VENUE_MANAGER')
  );

-- =====================================================
-- TIMESHEETS: Users can view own, managers can manage
-- =====================================================
CREATE POLICY "Users can view their own timesheets" ON timesheets
  FOR SELECT USING (
    user_id = (SELECT id FROM users WHERE auth_user_id = auth.uid()) OR
    get_user_role() IN ('TENANT_ADMIN', 'CLIENT_ADMIN', 'VENUE_MANAGER')
  );

CREATE POLICY "Users can insert their own timesheets" ON timesheets
  FOR INSERT WITH CHECK (
    user_id = (SELECT id FROM users WHERE auth_user_id = auth.uid()) AND
    venue_id = ANY(get_user_venues())
  );

CREATE POLICY "Managers can approve timesheets" ON timesheets
  FOR UPDATE USING (
    venue_id = ANY(get_user_venues()) AND
    get_user_role() IN ('TENANT_ADMIN', 'CLIENT_ADMIN', 'VENUE_MANAGER')
  );

-- =====================================================
-- PRODUCTS: Tenant-scoped
-- =====================================================
CREATE POLICY "Users can view products in their tenant" ON products
  FOR SELECT USING (tenant_id = get_user_tenant_id());

CREATE POLICY "Admins can manage products" ON products
  FOR ALL USING (
    tenant_id = get_user_tenant_id() AND
    get_user_role() IN ('TENANT_ADMIN', 'CLIENT_ADMIN', 'VENUE_MANAGER')
  );

-- =====================================================
-- SUPPLIERS: Scoped by assignment level
-- =====================================================
CREATE POLICY "Users can view suppliers in their scope" ON suppliers
  FOR SELECT USING (tenant_id = get_user_tenant_id());

CREATE POLICY "Admins can manage suppliers" ON suppliers
  FOR ALL USING (
    tenant_id = get_user_tenant_id() AND
    get_user_role() IN ('TENANT_ADMIN', 'CLIENT_ADMIN', 'VENUE_MANAGER')
  );

-- =====================================================
-- PURCHASE ORDERS: Venue-scoped
-- =====================================================
CREATE POLICY "Users can view purchase orders in their venues" ON purchase_orders
  FOR SELECT USING (venue_id = ANY(get_user_venues()));

CREATE POLICY "Users can manage purchase orders in their venues" ON purchase_orders
  FOR ALL USING (
    venue_id = ANY(get_user_venues()) AND
    get_user_role() IN ('TENANT_ADMIN', 'CLIENT_ADMIN', 'VENUE_MANAGER', 'USER')
  );

-- =====================================================
-- ORDERS: Venue-scoped
-- =====================================================
CREATE POLICY "Users can view orders in their venues" ON orders
  FOR SELECT USING (venue_id = ANY(get_user_venues()));

CREATE POLICY "Users can create orders in their venues" ON orders
  FOR INSERT WITH CHECK (venue_id = ANY(get_user_venues()));

CREATE POLICY "Users can update orders in their venues" ON orders
  FOR UPDATE USING (venue_id = ANY(get_user_venues()));

-- =====================================================
-- PAYMENTS: Venue-scoped
-- =====================================================
CREATE POLICY "Users can view payments in their venues" ON payments
  FOR SELECT USING (venue_id = ANY(get_user_venues()));

CREATE POLICY "Users can process payments in their venues" ON payments
  FOR ALL USING (venue_id = ANY(get_user_venues()));

-- =====================================================
-- MESSAGES: Venue-scoped
-- =====================================================
CREATE POLICY "Users can view messages in their venues" ON messages
  FOR SELECT USING (venue_id = ANY(get_user_venues()));

CREATE POLICY "Users can send messages in their venues" ON messages
  FOR INSERT WITH CHECK (venue_id = ANY(get_user_venues()));

CREATE POLICY "Users can update messages they sent" ON messages
  FOR UPDATE USING (
    venue_id = ANY(get_user_venues()) AND
    sender_id = (SELECT id FROM users WHERE auth_user_id = auth.uid())
  );

-- =====================================================
-- MANAGEMENT INVOICES: Client admins only
-- =====================================================
CREATE POLICY "Admins can view invoices for their clients" ON management_invoices
  FOR SELECT USING (
    client_id IN (
      SELECT id FROM clients WHERE tenant_id = get_user_tenant_id()
    ) AND get_user_role() IN ('TENANT_ADMIN', 'CLIENT_ADMIN')
  );

CREATE POLICY "Tenant admins can manage invoices" ON management_invoices
  FOR ALL USING (
    client_id IN (
      SELECT id FROM clients WHERE tenant_id = get_user_tenant_id()
    ) AND get_user_role() = 'TENANT_ADMIN'
  );

-- =====================================================
-- INVOICE LINES: Follows invoice permissions
-- =====================================================
CREATE POLICY "Users can view invoice lines for accessible invoices" ON management_invoice_lines
  FOR SELECT USING (
    invoice_id IN (SELECT id FROM management_invoices WHERE 
      client_id IN (SELECT id FROM clients WHERE tenant_id = get_user_tenant_id())
    ) AND get_user_role() IN ('TENANT_ADMIN', 'CLIENT_ADMIN')
  );

CREATE POLICY "Tenant admins can manage invoice lines" ON management_invoice_lines
  FOR ALL USING (
    invoice_id IN (SELECT id FROM management_invoices WHERE 
      client_id IN (SELECT id FROM clients WHERE tenant_id = get_user_tenant_id())
    ) AND get_user_role() = 'TENANT_ADMIN'
  );

-- =====================================================
-- AI SETTINGS: Tenant admins only
-- =====================================================
CREATE POLICY "Tenant admins can view AI settings" ON ai_settings
  FOR SELECT USING (tenant_id = get_user_tenant_id() AND get_user_role() = 'TENANT_ADMIN');

CREATE POLICY "Tenant admins can manage AI settings" ON ai_settings
  FOR ALL USING (tenant_id = get_user_tenant_id() AND get_user_role() = 'TENANT_ADMIN');