-- Add reorder_level to supplier_products
ALTER TABLE public.supplier_products
ADD COLUMN IF NOT EXISTS reorder_level NUMERIC(10, 2) NOT NULL DEFAULT 0;

-- Drop the conflicting 'items' column from purchase_orders
ALTER TABLE public.purchase_orders
DROP COLUMN IF EXISTS items;