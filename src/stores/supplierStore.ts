import { create } from "zustand";
import { supplierService } from "@/services/supplierService";
import type { Supplier, PurchaseOrder, PurchaseOrderItem } from "@/types";

interface SupplierState {
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  loading: boolean;
  error: string | null;

  // Actions
  fetchSuppliers: (clientId?: string, venueId?: string) => Promise<void>;
  createSupplier: (supplier: Omit<Supplier, "id" | "created_at" | "updated_at">) => Promise<Supplier>;
  updateSupplier: (id: string, updates: Partial<Supplier>) => Promise<Supplier>;
  deleteSupplier: (id: string) => Promise<void>;
  fetchPurchaseOrders: (venueId?: string, supplierId?: string) => Promise<void>;
  createPurchaseOrder: (order: Omit<PurchaseOrder, "id" | "created_at" | "updated_at" | "order_number" | "status" | "subtotal" | "tax" | "total" | "purchase_order_items" | "supplier" | "created_by">, items: Omit<PurchaseOrderItem, "id" | "purchase_order_id">[]) => Promise<PurchaseOrder>;
  updatePurchaseOrder: (id: string, updates: Partial<Omit<PurchaseOrder, "purchase_order_items" | "supplier">>, items?: Omit<PurchaseOrderItem, "id" | "purchase_order_id">[]) => Promise<PurchaseOrder>;
  deletePurchaseOrder: (id: string) => Promise<void>;
}

export const useSupplierStore = create<SupplierState>((set) => ({
  suppliers: [],
  purchaseOrders: [],
  loading: false,
  error: null,

  fetchSuppliers: async (clientId, venueId) => {
    set({ loading: true, error: null });
    try {
      const suppliers = await supplierService.getSuppliers(clientId, venueId);
      set({ suppliers, loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  createSupplier: async (supplierData) => {
    set({ loading: true, error: null });
    try {
      const supplier = await supplierService.createSupplier(supplierData);
      set((state) => ({
        suppliers: [...state.suppliers, supplier],
        loading: false
      }));
      return supplier;
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  updateSupplier: async (id, updates) => {
    set({ loading: true, error: null });
    try {
      const supplier = await supplierService.updateSupplier(id, updates);
      set((state) => ({
        suppliers: state.suppliers.map((s) => (s.id === id ? supplier : s)),
        loading: false
      }));
      return supplier;
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  deleteSupplier: async (id) => {
    set({ loading: true, error: null });
    try {
      await supplierService.deleteSupplier(id);
      set((state) => ({
        suppliers: state.suppliers.filter((s) => s.id !== id),
        loading: false
      }));
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  fetchPurchaseOrders: async (venueId, supplierId) => {
    set({ loading: true });
    try {
      const purchaseOrders = await supplierService.getPurchaseOrders({ venueId, supplierId });
      set({ purchaseOrders, loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      console.error("Error fetching purchase orders:", error);
    }
  },

  createPurchaseOrder: async (orderData, items) => {
    set({ loading: true, error: null });
    try {
      const newOrderData = {
        ...orderData,
        purchase_order_items: items,
      };
      const order = await supplierService.createPurchaseOrder(newOrderData);
      set((state) => ({
        purchaseOrders: [order, ...state.purchaseOrders],
        loading: false
      }));
      return order;
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  updatePurchaseOrder: async (id, updates, items) => {
    set({ loading: true, error: null });
    try {
      const updatePayload = {
        ...updates,
        purchase_order_items: items,
      };
      const order = await supplierService.updatePurchaseOrder(id, updatePayload);
      set((state) => ({
        purchaseOrders: state.purchaseOrders.map((o) => (o.id === id ? order : o)),
        loading: false
      }));
      return order;
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  deletePurchaseOrder: async (id) => {
    set({ loading: true, error: null });
    try {
      await supplierService.deletePurchaseOrder(id);
      set((state) => ({
        purchaseOrders: state.purchaseOrders.filter((o) => o.id !== id),
        loading: false
      }));
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },
}));