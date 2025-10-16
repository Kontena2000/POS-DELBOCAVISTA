import { create } from "zustand";
import { inventoryService } from "@/services/inventoryService";
import type { InventoryItem } from "@/types";
import { menuProductService, MenuProduct } from "@/services/menuProductService";

export type InventoryItemWithProduct = InventoryItem & {
  product: MenuProduct | null;
};

interface InventoryState {
  inventoryItems: InventoryItemWithProduct[];
  loading: boolean;
  error: string | null;

  fetchInventoryItems: (venueId: string) => Promise<void>;
  updateStock: (itemId: string, quantityChange: number) => Promise<void>;
  createInventoryItem: (itemData: Omit<InventoryItem, "id" | "last_updated_at">) => Promise<void>;
  subscribeToInventory: (venueId: string) => () => void;
}

const mapItemsToWithProduct = (items: InventoryItem[], products: MenuProduct[]): InventoryItemWithProduct[] => {
    return items.map(item => ({
        ...item,
        product: products.find(p => p.id === item.supplier_product_id) || null
    }));
};

export const useInventoryStore = create<InventoryState>((set, get) => ({
  inventoryItems: [],
  loading: false,
  error: null,

  fetchInventoryItems: async (venueId) => {
    set({ loading: true, error: null });
    try {
      const [items, products] = await Promise.all([
          inventoryService.getInventoryItems(venueId),
          menuProductService.getMenuProducts()
      ]);
      const inventoryItemsWithProduct = mapItemsToWithProduct(items, products);
      set({ inventoryItems: inventoryItemsWithProduct, loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred";
      set({ error: errorMessage, loading: false });
    }
  },

  updateStock: async (itemId, quantityChange) => {
    const currentItem = get().inventoryItems.find(i => i.id === itemId);
    if (!currentItem) return;

    try {
      const updatedItem = await inventoryService.updateInventoryItem(itemId, {
        quantity_on_hand: (currentItem.quantity_on_hand || 0) + quantityChange,
      });

      set(state => ({
        inventoryItems: state.inventoryItems.map(item =>
          item.id === itemId ? { ...item, ...updatedItem } : item
        ),
      }));
    } catch (error) {
      console.error("Failed to update stock:", error);
    }
  },

  createInventoryItem: async (itemData) => {
      set({ loading: true, error: null });
      try {
          const newItem = await inventoryService.createInventoryItem(itemData);
          const products = await menuProductService.getMenuProducts();
          const newItemWithProduct = mapItemsToWithProduct([newItem], products)[0];

          set(state => ({
              inventoryItems: [...state.inventoryItems, newItemWithProduct],
              loading: false,
          }));
      } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "An unknown error occurred";
          set({ error: errorMessage, loading: false });
          throw error;
      }
  },
  
  subscribeToInventory: (venueId: string) => {
    return inventoryService.subscribeToInventory(venueId, async (payload) => {
        await get().fetchInventoryItems(venueId);
    });
  },
}));
