import type { Database } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import type { PurchaseOrder, PurchaseOrderStatus, PurchaseOrderItem } from "@/types";

export type StockAlert = {
    product_id: string;
    product_name: string;
    supplier_id: string;
    supplier_name: string;
    current_stock: number;
    min_stock_threshold: number;
    reorder_level: number;
    suggested_order_qty: number;
};

type PurchaseOrderRow = Database["public"]["Tables"]["purchase_orders"]["Row"];
type PurchaseOrderItemRow = Database["public"]["Tables"]["purchase_order_items"]["Row"];

export const purchaseOrderService = {
  mapPurchaseOrderFromDb(row: any): PurchaseOrder {
    const items = (row.purchase_order_items || []).map((item: any) => ({
      id: item.id,
      purchase_order_id: item.purchase_order_id,
      supplier_product_id: item.supplier_product_id,
      quantity_to_order: Number(item.quantity_to_order),
      product_name: item.supplier_product?.product_name || 'N/A',
      unit: item.supplier_product?.unit_of_measure || 'N/A',
      cost_price: item.supplier_product?.cost_price ? Number(item.supplier_product.cost_price) : 0,
      total_price: (item.supplier_product?.cost_price ? Number(item.supplier_product.cost_price) : 0) * (Number(item.quantity_to_order) || 0)
    }));

    const subtotal = items.reduce((sum: number, item: any) => sum + item.total_price, 0);
    const taxValue = row.tax ? Number(row.tax) : 0;
    const tax = subtotal * (taxValue / 100);
    const total = subtotal + tax;

    return {
      id: row.id,
      supplier_id: row.supplier_id,
      venue_id: row.venue_id,
      order_number: row.order_number,
      status: row.status as PurchaseOrder["status"],
      order_date: row.order_date,
      expected_delivery: row.expected_delivery,
      received_date: row.received_date,
      subtotal: subtotal,
      tax: taxValue,
      total: total,
      notes: row.notes,
      created_at: row.created_at,
      updated_at: row.updated_at,
      purchase_order_items: items,
      supplier: row.supplier,
      created_by: row.created_by
    };
  },
  
  async getPurchaseOrders(params: {
    venueId?: string;
    supplierId?: string;
    status?: PurchaseOrderStatus;
  }): Promise<PurchaseOrder[]> {
    let query = supabase
      .from("purchase_orders")
      .select(
        "*, supplier:suppliers(name), purchase_order_items(*, supplier_product:supplier_products(product_name, unit_of_measure, cost_price))"
      )
      .order("order_date", { ascending: false });

    if (params.venueId) query = query.eq("venue_id", params.venueId);
    if (params.supplierId) query = query.eq("supplier_id", params.supplierId);
    if (params.status) query = query.eq("status", params.status);

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(this.mapPurchaseOrderFromDb);
  },

  async getPurchaseOrderById(id: string): Promise<PurchaseOrder | null> {
    const { data, error } = await supabase
      .from("purchase_orders")
      .select(`
        *,
        supplier:suppliers (name),
        purchase_order_items (*, supplier_product:supplier_products(product_name, unit_of_measure, cost_price))
      `)
      .eq("id", id)
      .single();

    if (error) throw error;
    if (!data) return null;
    return this.mapPurchaseOrderFromDb(data as any);
  },

  async createPurchaseOrder(order: Omit<PurchaseOrder, "id" | "created_at" | "updated_at" | "order_number" | "status" | "subtotal" | "tax" | "total" | "purchase_order_items" | "created_by"> & { purchase_order_items: Omit<PurchaseOrderItem, "id" | "purchase_order_id">[] }): Promise<PurchaseOrder> {
    const { purchase_order_items, ...rest } = order;
    
    const subtotal = purchase_order_items.reduce((acc, item) => acc + (item.total_price || 0), 0);
    const tax = 0; // Assuming 0 tax for now
    const total = subtotal + tax;

    const { data: userResponse } = await supabase.auth.getUser();
    const userId = userResponse.user?.id;

    const { data: newOrder, error } = await supabase
      .from("purchase_orders")
      .insert({
          ...(rest as any),
          subtotal,
          tax,
          total,
          order_number: `PO-${Date.now()}`,
          status: 'DRAFT',
          created_by: userId,
      })
      .select()
      .single();

    if (error) throw error;

    const poItems = purchase_order_items.map(item => ({...item, purchase_order_id: newOrder.id}));
    const { error: itemsError } = await supabase.from('purchase_order_items').insert(poItems as any);
    if(itemsError) throw itemsError;

    const finalOrder = await this.getPurchaseOrderById(newOrder.id);
    if (!finalOrder) throw new Error("Could not retrieve created purchase order");

    return finalOrder;
  },

  async updatePurchaseOrder(
    id: string,
    updates: Partial<Omit<PurchaseOrder, "purchase_order_items">> & { purchase_order_items?: Omit<PurchaseOrderItem, "id" | "purchase_order_id">[] }
  ): Promise<PurchaseOrder> {
    const { purchase_order_items, ...rest } = updates;
    
    const updatePayload: { [key: string]: any } = rest;
    
    if (purchase_order_items) {
      const subtotal = purchase_order_items.reduce((acc, item) => acc + (item.total_price || 0), 0);
      const tax = 0;
      const total = subtotal + tax;
      updatePayload.subtotal = subtotal;
      updatePayload.tax = tax;
      updatePayload.total = total;

      // Replace items
      await supabase.from('purchase_order_items').delete().eq('purchase_order_id', id);
      const poItems = purchase_order_items.map(item => ({...item, purchase_order_id: id}));
      await supabase.from('purchase_order_items').insert(poItems as any);
    }
    
    const { data, error } = await supabase
      .from("purchase_orders")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    const finalOrder = await this.getPurchaseOrderById(data.id);
    if (!finalOrder) throw new Error("Could not retrieve updated purchase order");

    return finalOrder;
  },

  async deletePurchaseOrder(id: string): Promise<void> {
    const { error } = await supabase
      .from("purchase_orders")
      .delete()
      .eq("id", id);

    if (error) throw error;
  },

  async getStockAlerts(venueId: string): Promise<StockAlert[]> {
     const { data, error } = await supabase
      .from("inventory_items")
      .select(`
        quantity_on_hand,
        reorder_level:supplier_products!inner(reorder_level),
        supplier_product:supplier_products!inner(
            id,
            product_name,
            supplier_id,
            supplier:suppliers!inner(name)
        )
      `)
      .eq('venue_id', venueId)
      // This is a calculated column, so we can't directly filter on it in the query
      // .lte('quantity_on_hand', 'supplier_products.reorder_level'); 
      
    if (error) {
      console.error("Error fetching stock alerts:", error);
      throw error;
    }
    if(!data) return [];
    
    const alerts: StockAlert[] = data
      .filter(item => item.quantity_on_hand <= (item.reorder_level?.reorder_level || 0))
      .map((item: any) => ({
        product_id: item.supplier_product.id,
        product_name: item.supplier_product.product_name,
        supplier_id: item.supplier_product.supplier_id,
        supplier_name: item.supplier_product.supplier.name,
        current_stock: item.quantity_on_hand,
        min_stock_threshold: item.reorder_level?.reorder_level || 0,
        reorder_level: item.reorder_level?.reorder_level || 0,
        suggested_order_qty: (item.reorder_level?.reorder_level || 0) * 1.5 - item.quantity_on_hand,
    }));

    return alerts;
  }
};
