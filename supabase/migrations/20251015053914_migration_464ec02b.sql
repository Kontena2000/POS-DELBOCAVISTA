-- Step 1: Create the order_items table
CREATE TABLE public.order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL,
    product_id UUID,
    product_name TEXT NOT NULL,
    quantity INT NOT NULL,
    unit_price NUMERIC(10, 2) NOT NULL,
    total_price NUMERIC(10, 2) NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT order_items_quantity_check CHECK (quantity > 0)
);

-- Step 2: Add foreign key constraint to link to the orders table
ALTER TABLE public.order_items
ADD CONSTRAINT fk_order
FOREIGN KEY (order_id)
REFERENCES public.orders(id)
ON DELETE CASCADE;

-- Step 3: Enable Row Level Security (RLS)
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- Step 4: Create policies for RLS
-- Allow users to view order items for orders they can access
CREATE POLICY "Allow view for order owners" ON public.order_items
FOR SELECT USING (
    order_id IN (SELECT id FROM public.orders)
);

-- Allow users to insert order items for orders they can access
CREATE POLICY "Allow insert for order owners" ON public.order_items
FOR INSERT WITH CHECK (
    order_id IN (SELECT id FROM public.orders)
);

-- Allow users to update order items for orders they can access
CREATE POLICY "Allow update for order owners" ON public.order_items
FOR UPDATE USING (
    order_id IN (SELECT id FROM public.orders)
);

-- Allow users to delete order items for orders they can access
CREATE POLICY "Allow delete for order owners" ON public.order_items
FOR DELETE USING (
    order_id IN (SELECT id FROM public.orders)
);

-- Step 5: Create indexes for performance
CREATE INDEX idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX idx_order_items_product_id ON public.order_items(product_id);