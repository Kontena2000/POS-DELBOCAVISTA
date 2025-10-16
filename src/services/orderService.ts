import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { Order, OrderItem, Payment, OrderStatus } from "@/types";

type OrderRow = Database["public"]["Tables"]["orders"]["Row"];
type OrderItemInsert = Database["public"]["Tables"]["order_items"]["Insert"];
type PaymentRow = Database["public"]["Tables"]["payments"]["Row"];

// Helper to map a DB OrderRow to our application's Order type
const mapOrderFromDb = (orderRow: OrderRow & { order_items: OrderItem[] }): Order => {
  return {
    ...(orderRow as any), // Use any to bypass strict initial mapping
    items: Array.isArray(orderRow.order_items) ? orderRow.order_items : [],
    order_type: orderRow.order_type as Order["order_type"],
    status: orderRow.status as OrderStatus,
    table_location: orderRow.table_location as Order["table_location"],
  };
};

// Helper to map a DB PaymentRow to our application's Payment type
const mapPaymentFromDb = (paymentRow: PaymentRow): Payment => {
  return {
    ...paymentRow,
    payment_method: paymentRow.payment_method as Payment["payment_method"],
    status: paymentRow.status as Payment["status"],
  };
};

export const orderService = {
  // =====================================================
  // ORDERS
  // =====================================================

  async getOrders(venueId?: string): Promise<Order[]> {
    let query = supabase.from("orders").select("*, order_items!order_items_order_id_fkey(*)").order("created_at", { ascending: false });

    if (venueId) {
      query = query.eq("venue_id", venueId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(row => mapOrderFromDb(row as OrderRow & { order_items: OrderItem[] }));
  },

  async getOrdersByStatus(venueId: string, status: OrderStatus): Promise<Order[]> {
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items!order_items_order_id_fkey(*)")
      .eq("venue_id", venueId)
      .eq("status", status)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data || []).map(row => mapOrderFromDb(row as OrderRow & { order_items: OrderItem[] }));
  },

  async getOrder(id: string): Promise<Order | null> {
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items!order_items_order_id_fkey(*)")
      .eq("id", id)
      .single();

    if (error) throw error;
    if (!data) return null;
    return mapOrderFromDb(data as OrderRow & { order_items: OrderItem[] });
  },

  async createOrder(order: Omit<Order, "id" | "created_at" | "updated_at">): Promise<Order> {
    const { items, ...orderData } = order;
    
    // The 'items' column in 'orders' table is now deprecated, but we might keep it for a bit
    // We will insert an empty array for now.
    const { data: newOrder, error: orderError } = await supabase
      .from("orders")
      .insert({
        ...(orderData as any),
        items: [], // Deprecated column
      })
      .select()
      .single();

    if (orderError) throw orderError;

    // CRITICAL FIX: Properly exclude id, created_at, updated_at from order items
    const orderItemsToInsert = items.map(item => {
      const { id, created_at, updated_at, ...itemData } = item as any;
      return {
        ...itemData,
        order_id: newOrder.id,
      };
    });

    if (orderItemsToInsert.length > 0) {
      const { error: itemsError } = await supabase
        .from("order_items")
        .insert(orderItemsToInsert);

      if (itemsError) throw itemsError;
    }

    const finalOrder = await this.getOrder(newOrder.id);
    if (!finalOrder) throw new Error("Failed to retrieve created order");

    return finalOrder;
  },

  async updateOrder(id: string, updates: Partial<Order>): Promise<Order> {
    const { items, ...orderUpdates } = updates;
    const updatePayload: { [key: string]: any } = { ...orderUpdates, updated_at: new Date().toISOString() };
    
    if (items) {
      // The 'items' jsonb is deprecated. We will manage the `order_items` table instead.
      updatePayload.items = []; // Deprecated column

      // 1. Delete old items for this order
      const { error: deleteError } = await supabase.from("order_items").delete().eq("order_id", id);
      if(deleteError) throw deleteError;

      // 2. Insert new items if there are any
      if (items.length > 0) {
        // CRITICAL FIX: Properly exclude id, created_at, updated_at from order items
        const orderItemsToInsert = items.map(item => {
          const { id: itemId, created_at, updated_at, ...itemData } = item as any;
          return {
            ...itemData,
            order_id: id,
          };
        });
        const { error: itemsError } = await supabase.from("order_items").insert(orderItemsToInsert);
        if(itemsError) throw itemsError;
      }
    }

    const { data, error } = await supabase
      .from("orders")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    const finalOrder = await this.getOrder(data.id);
    if (!finalOrder) throw new Error("Failed to retrieve updated order");
    
    return finalOrder;
  },

  async updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order> {
    const { data, error } = await supabase
      .from("orders")
      .update({ status: status, updated_at: new Date().toISOString() })
      .eq("id", orderId)
      .select()
      .single();

    if (error) throw error;

    const finalOrder = await this.getOrder(data.id);
    if (!finalOrder) throw new Error("Failed to retrieve updated order status");
    
    return finalOrder;
  },

  async deleteOrder(id: string): Promise<void> {
    const { error } = await supabase
      .from("orders")
      .delete()
      .eq("id", id);

    if (error) throw error;
  },

  // =====================================================
  // PAYMENTS
  // =====================================================

  async getPayments(order_id: string): Promise<Payment[]> {
    const { data, error } = await supabase
      .from("payments")
      .select("*")
      .eq("order_id", order_id)
      .order("processed_at", { ascending: false });

    if (error) throw error;
    return (data || []).map(mapPaymentFromDb);
  },

  async createPayment(payment: Omit<Payment, "id" | "processed_at" | "created_at">): Promise<Payment> {
    const { data, error } = await supabase
      .from("payments")
      .insert({
        ...payment,
        processed_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;
    return mapPaymentFromDb(data);
  },
  
  // =====================================================
  // REAL-TIME SUBSCRIPTIONS
  // =====================================================

  subscribeToOrders(venueId: string, callback: (orders: Order[]) => void) {
    const channel = supabase
      .channel(`orders-${venueId}`)
      .on(
        "postgres_changes",
        { 
          event: "*", 
          schema: "public", 
          table: "orders",
          filter: `venue_id=eq.${venueId}`
        },
        async () => {
          const orders = await this.getOrders(venueId);
          callback(orders);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};
