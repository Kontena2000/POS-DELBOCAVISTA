import { create } from "zustand";
import type { MenuProduct, TableLocation, OrderType } from "@/types";
import { useOrderStore } from "@/stores/orderStore";
import { useUserStore } from "@/stores/userStore";
import { useVenueStore } from "@/stores/venueStore";

interface POSState {
  selectedCategory: string;
  activeTab: "orders" | "processing" | "bills";
  setSelectedCategory: (category: string) => void;
  setActiveTab: (tab: "orders" | "processing" | "bills") => void;
  startNewOrder: (orderType: OrderType, venueId: string, userId: string, tableLocation?: TableLocation, guestCount?: number) => Promise<void>;
  addItemToCurrentOrder: (product: MenuProduct, quantity: number) => void;
  updateItemQuantityInCurrentOrder: (productId: string, newQuantity: number) => void;
  removeItemFromCurrentOrder: (productId: string) => void;
  cancelCurrentOrder: () => void;
  submitCurrentOrder: () => Promise<boolean>;
}

export const usePOSState = create<POSState>((set, get) => ({
  selectedCategory: "All",
  activeTab: "orders",
  setSelectedCategory: (category) => set({ selectedCategory: category }),
  setActiveTab: (tab) => set({ activeTab: tab }),

  startNewOrder: async (orderType, venueId, userId, tableLocation, guestCount) => {
    try {
      const { setCurrentOrder } = useOrderStore.getState();

      console.log("🔍 startNewOrder called with:", { 
        orderType, 
        venueId, 
        userId, 
        tableLocation, 
        guestCount 
      });

      if (!venueId) {
        console.error("❌ Cannot start order: venueId is missing");
        throw new Error("No venue selected. Please refresh the page and try again.");
      }

      if (!userId) {
        console.error("❌ Cannot start order: userId is missing");
        throw new Error("User session not found. Please log in again.");
      }

      console.log("🆕 Creating new order:", { orderType, tableLocation, guestCount });

      // Create a new order object that matches the Order type
      const newOrder = {
        id: `temp-${Date.now()}`, // Temporary ID until saved to database
        venue_id: venueId,
        order_type: orderType,
        items: [],
        item_count: 0,
        created_by: userId,
        status: "OPEN" as const,
        subtotal: 0,
        tax: 0,
        service_charge: 0,
        total: 0,
        guest_count: guestCount || 1,
        table_location: tableLocation,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      console.log("📝 Setting current order in store:", newOrder.id);
      
      // Set as current order - this is synchronous in Zustand
      setCurrentOrder(newOrder);
      
      // Verify immediately (synchronous check)
      const state = useOrderStore.getState();
      const verifyOrder = state.currentOrder;
      
      console.log("🔍 Immediate verification - currentOrder:", verifyOrder?.id, "matches:", verifyOrder?.id === newOrder.id);
      
      if (!verifyOrder || verifyOrder.id !== newOrder.id) {
        console.error("❌ CRITICAL: Order not set in store correctly!");
        console.error("Expected:", newOrder.id, "Got:", verifyOrder?.id);
        throw new Error("Failed to create order. Please try again.");
      }
      
      // Switch to orders tab
      set({ activeTab: "orders" });
      
      console.log("✅ New order created and store updated:", newOrder.id);
    } catch (error) {
      console.error("❌ Error in startNewOrder:", error);
      if (error instanceof Error) {
        console.error("Error message:", error.message);
        console.error("Error stack:", error.stack);
      }
      throw error; // Re-throw so caller can handle
    }
  },

  addItemToCurrentOrder: (product, quantity) => {
    const { currentOrder, updateOrder } = useOrderStore.getState();
    if (!currentOrder) {
      console.error("Cannot add item: no current order");
      return;
    }

    console.log("➕ Adding item to order:", product.name, "x", quantity);

    const existingItem = currentOrder.items.find(item => item.product_id === product.id);

    let newItems;
    if (existingItem) {
      newItems = currentOrder.items.map(item =>
        item.product_id === product.id
          ? { 
              ...item, 
              quantity: item.quantity + quantity, 
              total_price: item.unit_price * (item.quantity + quantity) 
            }
          : item
      );
    } else {
      const newItem = {
        id: `item-${Date.now()}-${Math.random()}`,
        order_id: currentOrder.id,
        product_id: product.id,
        product_name: product.name,
        quantity: quantity,
        unit_price: product.default_selling_price,
        total_price: product.default_selling_price * quantity,
        notes: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      newItems = [...currentOrder.items, newItem];
    }

    const subtotal = newItems.reduce((sum, item) => sum + item.total_price, 0);
    const tax = subtotal * 0.1; // 10% tax
    const service_charge = subtotal * 0.05; // 5% service charge
    const total = subtotal + tax + service_charge;

    updateOrder(currentOrder.id, {
      ...currentOrder,
      items: newItems,
      item_count: newItems.reduce((sum, item) => sum + item.quantity, 0),
      subtotal,
      tax,
      service_charge,
      total,
      updated_at: new Date().toISOString(),
    });
  },

  updateItemQuantityInCurrentOrder: (productId, newQuantity) => {
    const { currentOrder, updateOrder } = useOrderStore.getState();
    if (!currentOrder) return;

    const newItems = currentOrder.items
      .map(item =>
        item.product_id === productId
          ? { 
              ...item, 
              quantity: newQuantity, 
              total_price: item.unit_price * newQuantity 
            }
          : item
      )
      .filter(item => item.quantity > 0);

    const subtotal = newItems.reduce((sum, item) => sum + item.total_price, 0);
    const tax = subtotal * 0.1;
    const service_charge = subtotal * 0.05;
    const total = subtotal + tax + service_charge;

    updateOrder(currentOrder.id, {
      ...currentOrder,
      items: newItems,
      item_count: newItems.reduce((sum, item) => sum + item.quantity, 0),
      subtotal,
      tax,
      service_charge,
      total,
      updated_at: new Date().toISOString(),
    });
  },

  removeItemFromCurrentOrder: (productId) => {
    const { currentOrder, updateOrder } = useOrderStore.getState();
    if (!currentOrder) return;

    const newItems = currentOrder.items.filter(item => item.product_id !== productId);

    const subtotal = newItems.reduce((sum, item) => sum + item.total_price, 0);
    const tax = subtotal * 0.1;
    const service_charge = subtotal * 0.05;
    const total = subtotal + tax + service_charge;

    updateOrder(currentOrder.id, {
      ...currentOrder,
      items: newItems,
      item_count: newItems.reduce((sum, item) => sum + item.quantity, 0),
      subtotal,
      tax,
      service_charge,
      total,
      updated_at: new Date().toISOString(),
    });
  },

  cancelCurrentOrder: () => {
    const { setCurrentOrder } = useOrderStore.getState();
    console.log("❌ Cancelling current order");
    setCurrentOrder(null);
  },

  submitCurrentOrder: async () => {
    const { currentOrder, updateOrder, setCurrentOrder, createOrder } = useOrderStore.getState();
    const venueState = useVenueStore.getState();
    
    if (!currentOrder || currentOrder.items.length === 0) {
      console.error("Cannot submit: no order or no items");
      throw new Error("Cannot submit empty order");
    }

    if (!venueState.activeVenue) {
      console.error("Cannot submit: no active venue");
      throw new Error("No active venue selected");
    }

    console.log("📤 Submitting order to kitchen:", currentOrder.id);

    try {
      // Calculate proper tax and service charges from venue settings
      const venue = venueState.activeVenue;
      const subtotal = currentOrder.items.reduce((sum, item) => sum + item.total_price, 0);
      const tax = subtotal * (venue.tax_rate / 100);
      const service_charge = subtotal * (venue.service_charge_rate / 100);
      const total = subtotal + tax + service_charge;

      // If this is a temporary order (starts with "temp-"), create it in the database
      if (currentOrder.id.startsWith("temp-")) {
        const { id, created_at, updated_at, ...orderData } = currentOrder;
        const createdOrder = await createOrder({
          ...orderData,
          status: "SUBMITTED",
          subtotal,
          tax,
          service_charge,
          total,
        });
        console.log("✅ Order created in database:", createdOrder.id);
        
        // Clear current order after successful submission
        setCurrentOrder(null);
        return true;
      } else {
        // Otherwise just update the existing order
        await updateOrder(currentOrder.id, {
          ...currentOrder,
          status: "SUBMITTED",
          subtotal,
          tax,
          service_charge,
          total,
          updated_at: new Date().toISOString(),
        });
        console.log("✅ Order updated to SUBMITTED:", currentOrder.id);
        
        // Clear current order after successful submission
        setCurrentOrder(null);
        return true;
      }
    } catch (error) {
      console.error("❌ Error submitting order:", error);
      throw error; // Re-throw so the UI can handle it
    }
  },
}));
