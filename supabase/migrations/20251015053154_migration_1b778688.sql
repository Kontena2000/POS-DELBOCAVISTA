-- Add missing columns to menu_products table
ALTER TABLE menu_products 
ADD COLUMN IF NOT EXISTS category TEXT,
ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_menu_products_name ON menu_products(name);
CREATE INDEX IF NOT EXISTS idx_menu_products_category ON menu_products(category);
CREATE INDEX IF NOT EXISTS idx_menu_products_active ON menu_products(is_active);

-- Add comments for documentation
COMMENT ON TABLE menu_products IS 'Master catalog of all sellable menu items across all venues';
COMMENT ON COLUMN menu_products.default_selling_price IS 'Base price before venue-specific adjustments';
COMMENT ON COLUMN menu_products.category IS 'Category for organizing menu items (e.g., Food, Beverage, Dessert)';
COMMENT ON COLUMN menu_products.is_active IS 'Whether this menu product is currently available';