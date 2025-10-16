import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { InventoryItem, MenuProduct } from "@/types";

type InventoryItemRow = Database["public"]["Tables"]["inventory_items"]["Row"];

export const inventoryService = {
  // =====================================================
  // INVENTORY ITEMS
  // =====================================================

  async getInventoryItems(venueId?: string): Promise<InventoryItem[]> {
    let query = supabase.from("inventory_items").select("*").order("last_updated_at", { ascending: false });

    if (venueId) {
      query = query.eq("venue_id", venueId);
    }

    const { data, error } = await query;
    if (error) throw error;

    return data || [];
  },

  async getInventoryItem(id: string): Promise<InventoryItem | null> {
    const { data, error } = await supabase
      .from("inventory_items")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return data;
  },

  async createInventoryItem(item: Omit<InventoryItem, "id" | "last_updated_at">): Promise<InventoryItem> {
    const { data, error } = await supabase
      .from("inventory_items")
      .insert(item)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateInventoryItem(id: string, updates: Partial<InventoryItem>): Promise<InventoryItem> {
    const { data, error } = await supabase
      .from("inventory_items")
      .update({ ...updates, last_updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async deleteInventoryItem(id: string): Promise<void> {
    const { error } = await supabase
      .from("inventory_items")
      .delete()
      .eq("id", id);

    if (error) throw error;
  },

  async updateStock(id: string, quantity: number, operation: "ADD" | "SUBTRACT"): Promise<InventoryItem | null> {
    const item = await this.getInventoryItem(id);
    if (!item) return null;
    const currentStock = item.quantity_on_hand || 0;
    const newStock = operation === "ADD" ? currentStock + quantity : currentStock - quantity;

    return this.updateInventoryItem(id, { quantity_on_hand: Math.max(0, newStock) });
  },

  // Note: Low stock logic might depend on a separate `min_stock_threshold` field
  // which is not in the current `inventory_items` schema.
  // This function might need to be adapted if that field is added.
  async getLowStockItems(venueId: string): Promise<InventoryItem[]> {
    // This is a placeholder. You'll need to define what "low stock" means.
    // For now, let's return items with quantity <= 10
    const { data, error } = await supabase
      .from("inventory_items")
      .select("*")
      .eq("venue_id", venueId)
      .lte("quantity_on_hand", 10);
    
    if (error) throw error;
    return data || [];
  },

  // =====================================================
  // REAL-TIME SUBSCRIPTIONS
  // =====================================================

  subscribeToInventory(venueId: string, callback: (items: InventoryItem[]) => void) {
    const channel = supabase
      .channel(`inventory-${venueId}`)
      .on(
        "postgres_changes",
        { 
          event: "*", 
          schema: "public", 
          table: "inventory_items",
          filter: `venue_id=eq.${venueId}`
        },
        async () => {
          const items = await this.getInventoryItems(venueId);
          callback(items);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }
};
