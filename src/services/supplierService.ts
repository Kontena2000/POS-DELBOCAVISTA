import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { Supplier, PurchaseOrder, PurchaseOrderItem, SupplierAssignmentLevel } from "@/types";
import { purchaseOrderService } from "./purchaseOrderService";

export type SupplierProduct = Database["public"]["Tables"]["supplier_products"]["Row"] & {
  supplier_name?: string;
};

type SupplierRow = Database["public"]["Tables"]["suppliers"]["Row"];
type PurchaseOrderRow = Database["public"]["Tables"]["purchase_orders"]["Row"];

export const supplierService = {
  // =====================================================
  // SUPPLIERS
  // =====================================================

  async getSuppliers(clientId?: string, venueId?: string): Promise<Supplier[]> {
    const { data, error } = await supabase.from("suppliers").select("*").order("name");
    if (error) throw error;
    
    let suppliersData = data || [];

    if (venueId) {
      const { data: venueData } = await supabase.from('venues').select('client_id').eq('id', venueId).single();
      const clientOfVenue = venueData?.client_id;
      
      suppliersData = suppliersData.filter(s =>
        s.assignment_level === "TENANT" ||
        (s.assignment_level === "CLIENT" && s.client_id === clientOfVenue) ||
        (s.assignment_level === "VENUE" && s.venue_id === venueId)
      );
    } else if (clientId) {
        suppliersData = suppliersData.filter(s => 
          s.assignment_level === "TENANT" || 
          (s.assignment_level === "CLIENT" && s.client_id === clientId)
        );
    }

    return suppliersData.map(this.mapSupplierFromDb);
  },

  async getSuppliersByVenue(venueId: string): Promise<Supplier[]> {
    return this.getSuppliers(undefined, venueId);
  },

  async getSupplier(id: string): Promise<Supplier | null> {
    const { data, error } = await supabase
      .from("suppliers")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return data ? this.mapSupplierFromDb(data) : null;
  },

  async createSupplier(supplier: Omit<Supplier, "id" | "created_at" | "updated_at">): Promise<Supplier> {
    const { data, error } = await supabase
      .from("suppliers")
      .insert([supplier])
      .select()
      .single();

    if (error) throw error;
    return this.mapSupplierFromDb(data);
  },

  async updateSupplier(id: string, updates: Partial<Supplier>): Promise<Supplier> {
    const { data, error } = await supabase
      .from("suppliers")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return this.mapSupplierFromDb(data);
  },

  async deleteSupplier(id: string): Promise<void> {
    const { error } = await supabase
      .from("suppliers")
      .delete()
      .eq("id", id);

    if (error) throw error;
  },

  // =====================================================
  // SUPPLIER PRODUCTS
  // =====================================================

  async getSupplierProducts(supplierId: string): Promise<SupplierProduct[]> {
    const { data, error } = await supabase
      .from("supplier_products")
      .select("*")
      .eq("supplier_id", supplierId);
    
    if (error) throw error;
    return data || [];
  },

  async getAllSupplierProducts(): Promise<SupplierProduct[]> {
    const { data, error } = await supabase
      .from("supplier_products")
      .select("*, suppliers (name)");

    if (error) throw error;
    
    return (data || []).map(p => ({
      ...this.mapSupplierProductFromDb(p),
      supplier_name: p.suppliers?.name || "N/A"
    }));
  },
  
  async createSupplierProduct(product: Omit<SupplierProduct, "id" | "created_at">): Promise<SupplierProduct> {
    const { data, error } = await supabase
      .from("supplier_products")
      .insert(product)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async updateSupplierProduct(id: string, updates: Partial<SupplierProduct>): Promise<SupplierProduct> {
    const { data, error } = await supabase
      .from("supplier_products")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async deleteSupplierProduct(id: string): Promise<void> {
    const { error } = await supabase.from("supplier_products").delete().eq("id", id);
    if (error) throw error;
  },


  // =====================================================
  // PURCHASE ORDERS
  // =====================================================
  async getPurchaseOrders({ venueId, supplierId }: { venueId?: string; supplierId?: string; }): Promise<PurchaseOrder[]> {
    return purchaseOrderService.getPurchaseOrders({ venueId, supplierId });
  },

  async getPurchaseOrder(id: string): Promise<PurchaseOrder | null> {
    return purchaseOrderService.getPurchaseOrderById(id);
  },

  async createPurchaseOrder(orderData: Omit<PurchaseOrder, "id" | "created_at" | "updated_at" | "order_number" | "status" | "subtotal" | "tax" | "total" | "purchase_order_items" | "created_by"> & { purchase_order_items: Omit<PurchaseOrderItem, "id" | "purchase_order_id">[] }): Promise<PurchaseOrder> {
    return purchaseOrderService.createPurchaseOrder(orderData);
  },

  async updatePurchaseOrder(id: string, updates: Partial<Omit<PurchaseOrder, "purchase_order_items">> & { purchase_order_items?: Omit<PurchaseOrderItem, "id" | "purchase_order_id">[] }): Promise<PurchaseOrder> {
    return purchaseOrderService.updatePurchaseOrder(id, updates);
  },

  async deletePurchaseOrder(id: string): Promise<void> {
    return purchaseOrderService.deletePurchaseOrder(id);
  },

  async generateOrderNumber(): Promise<string> {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, "0");
    return `PO${year}${month}${random}`;
  },

  // =====================================================
  // MAPPERS
  // =====================================================

  mapSupplierFromDb(row: SupplierRow): Supplier {
    return {
      ...row,
      client_id: row.client_id || undefined,
      venue_id: row.venue_id || undefined,
      contact_name: row.contact_name || undefined,
      email: row.email || undefined,
      phone: row.phone || undefined,
      address: row.address || undefined,
      payment_terms: row.payment_terms || undefined,
      tax_id: row.tax_id || undefined,
      notes: row.notes || undefined,
      assignment_level: row.assignment_level as SupplierAssignmentLevel,
      active: row.active !== false,
      auto_order_enabled: row.auto_order_enabled || false,
      auto_order_threshold: row.auto_order_threshold ? Number(row.auto_order_threshold) : undefined,
      auto_order_day: row.auto_order_day as Supplier['auto_order_day'] || undefined,
    };
  },
  
  mapSupplierProductFromDb(row: any): SupplierProduct {
    return {
      id: row.id,
      supplier_id: row.supplier_id,
      product_name: row.product_name,
      sku: row.sku,
      cost_price: Number(row.cost_price),
      unit_of_measure: row.unit_of_measure,
      created_at: row.created_at,
      reorder_level: Number(row.reorder_level || 0),
    };
  },
};
