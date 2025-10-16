-- Create categories table
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  color TEXT DEFAULT '#6B7280',
  icon TEXT,
  display_order INTEGER DEFAULT 0,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(tenant_id, name)
);

-- Enable RLS
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- Create CRUD policies for categories
CREATE POLICY "Admins can manage categories" ON categories 
  FOR ALL 
  USING (
    tenant_id = get_user_tenant_id() 
    AND get_user_role() = ANY(ARRAY['TENANT_ADMIN'::text, 'CLIENT_ADMIN'::text, 'VENUE_MANAGER'::text])
  );

CREATE POLICY "Users can view categories in their tenant" ON categories 
  FOR SELECT 
  USING (tenant_id = get_user_tenant_id());

-- Create index for faster lookups
CREATE INDEX idx_categories_tenant ON categories(tenant_id);
CREATE INDEX idx_categories_active ON categories(tenant_id, active);

-- Insert some default categories for existing tenants
INSERT INTO categories (tenant_id, name, description, color, display_order)
SELECT DISTINCT tenant_id, 'Appetizers', 'Starter dishes and small plates', '#F59E0B', 1
FROM products
WHERE NOT EXISTS (
  SELECT 1 FROM categories WHERE tenant_id = products.tenant_id AND name = 'Appetizers'
);

INSERT INTO categories (tenant_id, name, description, color, display_order)
SELECT DISTINCT tenant_id, 'Main Course', 'Main dishes and entrees', '#EF4444', 2
FROM products
WHERE NOT EXISTS (
  SELECT 1 FROM categories WHERE tenant_id = products.tenant_id AND name = 'Main Course'
);

INSERT INTO categories (tenant_id, name, description, color, display_order)
SELECT DISTINCT tenant_id, 'Desserts', 'Sweet treats and desserts', '#EC4899', 3
FROM products
WHERE NOT EXISTS (
  SELECT 1 FROM categories WHERE tenant_id = products.tenant_id AND name = 'Desserts'
);

INSERT INTO categories (tenant_id, name, description, color, display_order)
SELECT DISTINCT tenant_id, 'Beverages', 'Drinks and beverages', '#3B82F6', 4
FROM products
WHERE NOT EXISTS (
  SELECT 1 FROM categories WHERE tenant_id = products.tenant_id AND name = 'Beverages'
);

INSERT INTO categories (tenant_id, name, description, color, display_order)
SELECT DISTINCT tenant_id, 'Sides', 'Side dishes and extras', '#10B981', 5
FROM products
WHERE NOT EXISTS (
  SELECT 1 FROM categories WHERE tenant_id = products.tenant_id AND name = 'Sides'
);