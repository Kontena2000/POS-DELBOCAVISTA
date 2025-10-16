import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useOrderStore } from '../orderStore';
import { orderService } from '@/services/orderService';
import type { Order, OrderItem } from '@/types';

// Mock the order service
vi.mock('@/services/orderService', () => ({
  orderService: {
    getOrders: vi.fn(),
    getOrdersByStatus: vi.fn(),
    createOrder: vi.fn(),
    updateOrder: vi.fn(),
    deleteOrder: vi.fn(),
    getPayments: vi.fn(),
    createPayment: vi.fn(),
    subscribeToOrders: vi.fn(),
  },
}));

describe('orderStore', () => {
  beforeEach(() => {
    // Reset store state before each test
    useOrderStore.setState({
      orders: [],
      currentOrder: null,
      items: [],
      bills: [],
      processingOrders: [],
      payments: [],
      selectedCategory: 'All',
      activeTab: 'orders',
      loading: false,
      error: null,
    });

    // Clear all mocks
    vi.clearAllMocks();
  });

  describe('fetchOrders', () => {
    it('should fetch orders successfully', async () => {
      const mockOrders: Order[] = [
        {
          id: '1',
          venue_id: 'venue-1',
          order_number: 'ORD-001',
          order_type: 'DINE_IN',
          table_number: 'T1',
          status: 'OPEN',
          guest_count: 2,
          items: [],
          subtotal: 100000,
          tax: 10000,
          service_charge: 5000,
          total: 115000,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ];

      vi.mocked(orderService.getOrders).mockResolvedValue(mockOrders);

      await useOrderStore.getState().fetchOrders('venue-1');

      const state = useOrderStore.getState();
      expect(state.orders).toEqual(mockOrders);
      expect(state.loading).toBe(false);
      expect(state.error).toBeNull();
    });

    it('should handle fetch orders error', async () => {
      const errorMessage = 'Failed to fetch orders';
      vi.mocked(orderService.getOrders).mockRejectedValue(new Error(errorMessage));

      await useOrderStore.getState().fetchOrders('venue-1');

      const state = useOrderStore.getState();
      expect(state.error).toBe(errorMessage);
      expect(state.loading).toBe(false);
    });
  });

  describe('createOrder', () => {
    it('should create an order successfully', async () => {
      const newOrder: Order = {
        id: 'new-order-1',
        venue_id: 'venue-1',
        order_number: 'ORD-002',
        order_type: 'TAKEOUT',
        status: 'OPEN',
        guest_count: 1,
        items: [],
        subtotal: 50000,
        tax: 5000,
        service_charge: 0,
        total: 55000,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      vi.mocked(orderService.createOrder).mockResolvedValue(newOrder);

      const orderData = {
        venue_id: 'venue-1',
        order_type: 'TAKEOUT' as const,
        status: 'OPEN' as const,
        guest_count: 1,
        items: [],
        subtotal: 50000,
        tax: 5000,
        service_charge: 0,
        total: 55000,
      };

      const result = await useOrderStore.getState().createOrder(orderData);

      expect(result).toEqual(newOrder);
      const state = useOrderStore.getState();
      expect(state.orders[0]).toEqual(newOrder);
      expect(state.currentOrder).toEqual(newOrder);
    });
  });

  describe('updateOrder', () => {
    it('should update a temporary order in memory', async () => {
      const tempOrder: Order = {
        id: 'temp-123',
        venue_id: 'venue-1',
        order_type: 'DINE_IN',
        status: 'OPEN',
        guest_count: 2,
        items: [],
        subtotal: 0,
        tax: 0,
        service_charge: 0,
        total: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      useOrderStore.setState({ currentOrder: tempOrder, orders: [tempOrder] });

      const updates = { guest_count: 4 };
      await useOrderStore.getState().updateOrder('temp-123', updates);

      const state = useOrderStore.getState();
      expect(state.currentOrder?.guest_count).toBe(4);
      expect(orderService.updateOrder).not.toHaveBeenCalled();
    });

    it('should update a real order in database', async () => {
      const realOrder: Order = {
        id: 'real-order-1',
        venue_id: 'venue-1',
        order_type: 'DINE_IN',
        status: 'OPEN',
        guest_count: 2,
        items: [],
        subtotal: 100000,
        tax: 10000,
        service_charge: 5000,
        total: 115000,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const updatedOrder = { ...realOrder, status: 'SUBMITTED' as const };

      vi.mocked(orderService.updateOrder).mockResolvedValue(updatedOrder);

      useOrderStore.setState({ currentOrder: realOrder, orders: [realOrder] });

      await useOrderStore.getState().updateOrder('real-order-1', { status: 'SUBMITTED' });

      expect(orderService.updateOrder).toHaveBeenCalledWith('real-order-1', { status: 'SUBMITTED' });
      const state = useOrderStore.getState();
      expect(state.currentOrder?.status).toBe('SUBMITTED');
    });
  });

  describe('order items management', () => {
    it('should add an item to the order', () => {
      const item: Omit<OrderItem, 'id' | 'order_id'> = {
        menu_product_id: 'product-1',
        name: 'Test Item',
        quantity: 2,
        unit_price: 50000,
        total_price: 100000,
        notes: '',
      };

      useOrderStore.getState().addItem(item);

      const state = useOrderStore.getState();
      expect(state.items).toHaveLength(1);
      expect(state.items[0].name).toBe('Test Item');
      expect(state.items[0].quantity).toBe(2);
    });

    it('should update item quantity', () => {
      const item: OrderItem = {
        id: 'item-1',
        order_id: 'order-1',
        menu_product_id: 'product-1',
        name: 'Test Item',
        quantity: 2,
        unit_price: 50000,
        total_price: 100000,
        notes: '',
        created_at: new Date().toISOString(),
      };

      useOrderStore.setState({ items: [item] });

      useOrderStore.getState().updateQuantity('item-1', 1);

      const state = useOrderStore.getState();
      expect(state.items[0].quantity).toBe(3);
    });

    it('should remove item when quantity reaches zero', () => {
      const item: OrderItem = {
        id: 'item-1',
        order_id: 'order-1',
        menu_product_id: 'product-1',
        name: 'Test Item',
        quantity: 1,
        unit_price: 50000,
        total_price: 50000,
        notes: '',
        created_at: new Date().toISOString(),
      };

      useOrderStore.setState({ items: [item] });

      useOrderStore.getState().updateQuantity('item-1', -1);

      const state = useOrderStore.getState();
      expect(state.items).toHaveLength(0);
    });

    it('should remove an item', () => {
      const items: OrderItem[] = [
        {
          id: 'item-1',
          order_id: 'order-1',
          menu_product_id: 'product-1',
          name: 'Item 1',
          quantity: 1,
          unit_price: 50000,
          total_price: 50000,
          notes: '',
          created_at: new Date().toISOString(),
        },
        {
          id: 'item-2',
          order_id: 'order-1',
          menu_product_id: 'product-2',
          name: 'Item 2',
          quantity: 1,
          unit_price: 60000,
          total_price: 60000,
          notes: '',
          created_at: new Date().toISOString(),
        },
      ];

      useOrderStore.setState({ items });

      useOrderStore.getState().removeItem('item-1');

      const state = useOrderStore.getState();
      expect(state.items).toHaveLength(1);
      expect(state.items[0].id).toBe('item-2');
    });
  });

  describe('clearOrder', () => {
    it('should clear current order and items', () => {
      const order: Order = {
        id: 'order-1',
        venue_id: 'venue-1',
        order_type: 'DINE_IN',
        status: 'OPEN',
        guest_count: 2,
        items: [],
        subtotal: 100000,
        tax: 10000,
        service_charge: 5000,
        total: 115000,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      useOrderStore.setState({ currentOrder: order, items: [] });

      useOrderStore.getState().clearOrder();

      const state = useOrderStore.getState();
      expect(state.currentOrder).toBeNull();
      expect(state.items).toEqual([]);
    });
  });

  describe('UI state', () => {
    it('should set selected category', () => {
      useOrderStore.getState().setSelectedCategory('Drinks');

      const state = useOrderStore.getState();
      expect(state.selectedCategory).toBe('Drinks');
    });

    it('should set active tab', () => {
      useOrderStore.getState().setActiveTab('bills');

      const state = useOrderStore.getState();
      expect(state.activeTab).toBe('bills');
    });
  });
});

