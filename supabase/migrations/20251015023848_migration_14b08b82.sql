-- =====================================================
-- COMPREHENSIVE INVENTORY & MENU MANAGEMENT MIGRATION
-- =====================================================
-- This migration creates a sophisticated just-in-time inventory system with:
-- 1. Venue-centric menu management
-- 2. Direct costing from supplier catalogs
-- 3. Decoupled inventory tracking
-- 4. Sales-driven automation support

-- =====================================================
-- STEP 1: RENAME EXISTING TABLE
-- =====================================================

-- Rename inventory_products to inventory_items for clarity
ALTER TABLE IF EXISTS public.inventory_products 
RENAME TO inventory_items;

-- =====================================================
-- STEP 2: CREATE SUPPLIER PRODUCTS TABLE
-- =====================================================
-- This is the master price catalog from suppliers
-- All costing calculations derive from this table

CREATE TABLE IF NOT EXISTS public.supplier_products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
    product_name TEXT NOT NULL,
    sku TEXT, -- Supplier's SKU/product code (can be null)
    cost_price NUMERIC(10, 2) NOT NULL CHECK (cost_price >= 0),
    unit_of_measure TEXT NOT NULL, -- e.g., 'kg', 'liter', 'unit', 'case'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster supplier lookups
CREATE INDEX idx_supplier_products_supplier_id ON public.supplier_products(supplier_id);

COMMENT ON TABLE public.supplier_products IS 'Master price catalog from suppliers - source of truth for all costing';
COMMENT ON COLUMN public.supplier_products.cost_price IS 'Current cost price from supplier - used for all recipe costing calculations';

-- =====================================================
-- STEP 3: RECREATE INVENTORY_ITEMS TABLE
-- =====================================================
-- Physical stock tracking only - decoupled from costing
-- Tracks quantity on hand at each venue

DROP TABLE IF EXISTS public.inventory_items CASCADE;

CREATE TABLE public.inventory_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_product_id UUID NOT NULL REFERENCES public.supplier_products(id) ON DELETE RESTRICT,
    venue_id UUID NOT NULL REFERENCES public.venues(id) ON DELETE CASCADE,
    quantity_on_hand NUMERIC(10, 2) NOT NULL DEFAULT 0,
    last_updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(supplier_product_id, venue_id) -- One inventory record per product per venue
);

-- Indexes for performance
CREATE INDEX idx_inventory_items_venue_id ON public.inventory_items(venue_id);
CREATE INDEX idx_inventory_items_supplier_product_id ON public.inventory_items(supplier_product_id);

COMMENT ON TABLE public.inventory_items IS 'Physical stock tracking at venue level - quantity only, not costing';
COMMENT ON COLUMN public.inventory_items.quantity_on_hand IS 'Current physical quantity in stock';

-- =====================================================
-- STEP 4: CREATE MENU PRODUCTS TABLE
-- =====================================================
-- The "master cookbook" of all sellable menu items
-- Global product definitions that can be assigned to venue menus

CREATE TABLE IF NOT EXISTS public.menu_products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    default_selling_price NUMERIC(10, 2) NOT NULL CHECK (default_selling_price >= 0),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE public.menu_products IS 'Master cookbook - global definitions of all sellable menu items';
COMMENT ON COLUMN public.menu_products.default_selling_price IS 'Default/suggested selling price - venues can override';

-- =====================================================
-- STEP 5: CREATE RECIPE COMPONENTS TABLE
-- =====================================================
-- Defines what goes into each menu product
-- Links menu items to supplier products (ingredients)

CREATE TABLE IF NOT EXISTS public.recipe_components (
    menu_product_id UUID NOT NULL REFERENCES public.menu_products(id) ON DELETE CASCADE,
    supplier_product_id UUID NOT NULL REFERENCES public.supplier_products(id) ON DELETE RESTRICT,
    quantity_used NUMERIC(10, 2) NOT NULL CHECK (quantity_used > 0),
    PRIMARY KEY (menu_product_id, supplier_product_id)
);

-- Index for recipe lookups
CREATE INDEX idx_recipe_components_menu_product_id ON public.recipe_components(menu_product_id);

COMMENT ON TABLE public.recipe_components IS 'Recipe definitions - links menu products to their supplier product ingredients';
COMMENT ON COLUMN public.recipe_components.quantity_used IS 'Amount of supplier product used per menu item sale';

-- =====================================================
-- STEP 6: CREATE MENUS TABLE
-- =====================================================
-- CRITICAL: Menus are venue-owned and venue-managed
-- This enforces the venue-centric menu management requirement

CREATE TABLE IF NOT EXISTS public.menus (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    venue_id UUID NOT NULL REFERENCES public.venues(id) ON DELETE CASCADE,
    is_active BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for venue menu lookups
CREATE INDEX idx_menus_venue_id ON public.menus(venue_id);
CREATE INDEX idx_menus_active ON public.menus(venue_id, is_active) WHERE is_active = true;

COMMENT ON TABLE public.menus IS 'Venue-owned menus - enforces venue-centric menu management';
COMMENT ON COLUMN public.menus.venue_id IS 'CRITICAL: Links menu to venue - menus are managed within venue context';
COMMENT ON COLUMN public.menus.is_active IS 'Whether this menu is currently active/visible at the venue';

-- =====================================================
-- STEP 7: CREATE MENU ASSIGNMENTS TABLE
-- =====================================================
-- Assigns menu products from the cookbook to specific venue menus
-- Many-to-many relationship between menus and menu products

CREATE TABLE IF NOT EXISTS public.menu_assignments (
    menu_id UUID NOT NULL REFERENCES public.menus(id) ON DELETE CASCADE,
    menu_product_id UUID NOT NULL REFERENCES public.menu_products(id) ON DELETE CASCADE,
    PRIMARY KEY (menu_id, menu_product_id)
);

-- Indexes for lookup performance
CREATE INDEX idx_menu_assignments_menu_id ON public.menu_assignments(menu_id);
CREATE INDEX idx_menu_assignments_menu_product_id ON public.menu_assignments(menu_product_id);

COMMENT ON TABLE public.menu_assignments IS 'Assigns cookbook items to venue menus - enables menu customization per venue';

-- =====================================================
-- STEP 8: CREATE PURCHASE ORDERS TABLE
-- =====================================================
-- Header table for purchase orders
-- Used for automated ordering when menu items are sold

CREATE TABLE IF NOT EXISTS public.purchase_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
    venue_id UUID NOT NULL REFERENCES public.venues(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for filtering and lookups
CREATE INDEX idx_purchase_orders_supplier_id ON public.purchase_orders(supplier_id);
CREATE INDEX idx_purchase_orders_venue_id ON public.purchase_orders(venue_id);
CREATE INDEX idx_purchase_orders_status ON public.purchase_orders(status);

COMMENT ON TABLE public.purchase_orders IS 'Purchase order headers - automated ordering triggered by sales';
COMMENT ON COLUMN public.purchase_orders.status IS 'Order status: pending, ordered, received, cancelled';

-- =====================================================
-- STEP 9: CREATE PURCHASE ORDER ITEMS TABLE
-- =====================================================
-- Line items for purchase orders
-- Automatically populated when menu items are sold

CREATE TABLE IF NOT EXISTS public.purchase_order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    purchase_order_id UUID NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
    supplier_product_id UUID NOT NULL REFERENCES public.supplier_products(id) ON DELETE RESTRICT,
    quantity_to_order NUMERIC(10, 2) NOT NULL CHECK (quantity_to_order > 0),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_purchase_order_items_po_id ON public.purchase_order_items(purchase_order_id);
CREATE INDEX idx_purchase_order_items_supplier_product_id ON public.purchase_order_items(supplier_product_id);

COMMENT ON TABLE public.purchase_order_items IS 'PO line items - automatically populated by sales-driven automation';
COMMENT ON COLUMN public.purchase_order_items.quantity_to_order IS 'Quantity to order from supplier';

-- =====================================================
-- STEP 10: ENABLE ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE public.supplier_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_order_items ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- STEP 11: CREATE RLS POLICIES
-- =====================================================
-- Basic policies - adjust based on your auth requirements

-- Supplier Products: Authenticated users can view, admins can manage
CREATE POLICY "Users can view supplier products" 
ON public.supplier_products FOR SELECT 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can manage supplier products" 
ON public.supplier_products FOR ALL 
USING (auth.uid() IS NOT NULL);

-- Inventory Items: Venue-specific access
CREATE POLICY "Users can view inventory items" 
ON public.inventory_items FOR SELECT 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can manage inventory items" 
ON public.inventory_items FOR ALL 
USING (auth.uid() IS NOT NULL);

-- Menu Products: Global read, admin write
CREATE POLICY "Users can view menu products" 
ON public.menu_products FOR SELECT 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can manage menu products" 
ON public.menu_products FOR ALL 
USING (auth.uid() IS NOT NULL);

-- Recipe Components: Linked to menu products
CREATE POLICY "Users can view recipe components" 
ON public.recipe_components FOR SELECT 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can manage recipe components" 
ON public.recipe_components FOR ALL 
USING (auth.uid() IS NOT NULL);

-- Menus: Venue-specific access
CREATE POLICY "Users can view menus" 
ON public.menus FOR SELECT 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can manage menus" 
ON public.menus FOR ALL 
USING (auth.uid() IS NOT NULL);

-- Menu Assignments: Linked to menus
CREATE POLICY "Users can view menu assignments" 
ON public.menu_assignments FOR SELECT 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can manage menu assignments" 
ON public.menu_assignments FOR ALL 
USING (auth.uid() IS NOT NULL);

-- Purchase Orders: Venue and supplier specific
CREATE POLICY "Users can view purchase orders" 
ON public.purchase_orders FOR SELECT 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can manage purchase orders" 
ON public.purchase_orders FOR ALL 
USING (auth.uid() IS NOT NULL);

-- Purchase Order Items: Linked to purchase orders
CREATE POLICY "Users can view purchase order items" 
ON public.purchase_order_items FOR SELECT 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can manage purchase order items" 
ON public.purchase_order_items FOR ALL 
USING (auth.uid() IS NOT NULL);

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================