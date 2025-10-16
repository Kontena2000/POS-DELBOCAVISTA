
import { create } from "zustand";
import { orderService } from "@/services/orderService";
import type { Order, OrderItem, Payment, Bill, OrderStatus } from "@/types";

interface OrderState {
  orders: Order[];
  currentOrder: Order | null;
  items: OrderItem[];
  bills: Bill[];
  processingOrders: Order[];
  payments: Payment[];
  selectedCategory: string;
  activeTab: 'orders' | 'processing' | 'bills';
  loading: boolean;
  error: string | null;

  // Actions
  fetchOrders: (venueId?: string) => Promise<void>;
  fetchOrdersByStatus: (venueId: string, status: OrderStatus) => Promise<void>;
  createOrder: (order: Omit<Order, "id" | "created_at" | "updated_at">) => Promise<Order>;
  updateOrder: (id: string, updates: Partial<Order>) => Promise<Order>;
  deleteOrder: (id: string) => Promise<void>;
  setCurrentOrder: (order: Order | null) => void;
  setItems: (items: OrderItem[]) => void;
  addItem: (item: Omit<OrderItem, 'id' | 'order_id'>) => void;
  updateQuantity: (itemId: string, change: number) => void;
  removeItem: (itemId: string) => void;
  clearOrder: () => void;
  
  fetchPayments: (orderId: string) => Promise<void>;
  createPayment: (payment: Omit<Payment, "id" | "processed_at" | "created_at">) => Promise<Payment>;
  
  setSelectedCategory: (category: string) => void;
  setActiveTab: (tab: 'orders' | 'processing' | 'bills') => void;
  
  subscribeToOrders: (venueId: string) => () => void;
}

export const useOrderStore = create<OrderState>((set, get) => ({
  orders: [],
  currentOrder: null,
  items: [],
  bills: [],
  processingOrders: [],
  payments: [],
  selectedCategory: "All",
  activeTab: 'orders',
  loading: false,
  error: null,

  fetchOrders: async (venueId) => {
    set({ loading: true, error: null });
    try {
      const orders = await orderService.getOrders(venueId);
      set({ orders, loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  fetchOrdersByStatus: async (venueId, status) => {
    set({ loading: true, error: null });
    try {
      const orders = await orderService.getOrdersByStatus(venueId, status);
      
      // Processing orders include SUBMITTED, IN_PROGRESS, and READY statuses
      if (status === "SUBMITTED" || status === "IN_PROGRESS" || status === "READY") {
        set((state) => {
          // Get existing processing orders not of this status
          const otherStatusOrders = state.processingOrders.filter(o => o.status !== status);
          // Merge with new orders of this status
          const mergedOrders = [...otherStatusOrders, ...orders];
          // Sort by created_at descending (newest first)
          const sortedOrders = mergedOrders.sort((a, b) => 
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
          return { processingOrders: sortedOrders, loading: false };
        });
      } else {
        // Other statuses go to regular orders array
        set({ orders, loading: false });
      }
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  createOrder: async (orderData) => {
    set({ loading: true, error: null });
    try {
      const order = await orderService.createOrder(orderData);
      set((state) => ({
        orders: [order, ...state.orders],
        currentOrder: order,
        items: order.items,
        loading: false
      }));
      return order;
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  updateOrder: async (id, updates) => {
    console.log("🔄 Store: updateOrder called for:", id, "updates:", Object.keys(updates));
    set({ loading: true, error: null });
    try {
      // For temporary orders (not yet in database), just update in memory
      if (id.startsWith('temp-')) {
        console.log("📝 Store: Updating temporary order in memory");
        const updatedOrder = { ...updates, id } as Order;
        set((state) => ({
          orders: state.orders.map((o) => (o.id === id ? updatedOrder : o)),
          currentOrder: state.currentOrder?.id === id ? updatedOrder : state.currentOrder,
          items: state.currentOrder?.id === id ? updatedOrder.items : state.items,
          loading: false
        }));
        console.log("✅ Store: Temporary order updated, currentOrder synced");
        return updatedOrder;
      }
      
      // For real orders, update in database
      const order = await orderService.updateOrder(id, updates);
      console.log("✅ Store: Database order updated:", order.id);
      set((state) => ({
        orders: state.orders.map((o) => (o.id === id ? order : o)),
        currentOrder: state.currentOrder?.id === id ? order : state.currentOrder,
        items: state.currentOrder?.id === id ? order.items : state.items,
        loading: false
      }));
      console.log("✅ Store: currentOrder synced after database update");
      return order;
    } catch (error) {
      console.error("❌ Store: updateOrder failed:", error);
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  deleteOrder: async (id) => {
    set({ loading: true, error: null });
    try {
      await orderService.deleteOrder(id);
      set((state) => ({
        orders: state.orders.filter((o) => o.id !== id),
        currentOrder: state.currentOrder?.id === id ? null : state.currentOrder,
        loading: false
      }));
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  setCurrentOrder: (order) => {
    console.log("🔄 Store: setCurrentOrder called with:", order ? `${order.id} - ${order.items.length} items` : "null");
    set({ currentOrder: order, items: order?.items || [] });
    console.log("✅ Store: currentOrder state updated");
  },

  setItems: (items) => set({ items }),

  addItem: (item) => {
    set(state => {
      const newItem: OrderItem = {
        ...item,
        id: `temp-${Date.now()}`,
        order_id: state.currentOrder?.id || 'temp'
      }
      const updatedItems = [...state.items, newItem];
      return { items: updatedItems };
    });
  },

  updateQuantity: (itemId, change) => {
    set(state => {
      const updatedItems = state.items.map(item => 
        item.id === itemId 
          ? { ...item, quantity: Math.max(0, item.quantity + change) }
          : item
      ).filter(item => item.quantity > 0);
      return { items: updatedItems };
    });
  },

  removeItem: (itemId) => {
     set(state => {
      const updatedItems = state.items.filter(item => item.id !== itemId);
      return { items: updatedItems };
    });
  },

  clearOrder: () => {
    set({ currentOrder: null, items: [] });
  },

  fetchPayments: async (orderId) => {
    set({ loading: true, error: null });
    try {
      const payments = await orderService.getPayments(orderId);
      set({ payments, loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  createPayment: async (paymentData) => {
    set({ loading: true, error: null });
    try {
      const payment = await orderService.createPayment(paymentData);
      set((state) => ({
        payments: [payment, ...state.payments],
        loading: false
      }));
      return payment;
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      throw error;
    }
  },

  setSelectedCategory: (category) => set({ selectedCategory: category }),
  setActiveTab: (tab) => set({ activeTab: tab }),

  subscribeToOrders: (venueId) => {
    return orderService.subscribeToOrders(venueId, (orders) => {
      set({ orders });
    });
  }
}));
