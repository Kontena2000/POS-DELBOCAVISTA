/**
 * Enhanced Order Service with Offline Support
 * Wraps the regular orderService with offline-first capabilities
 */

import { orderService } from './orderService';
import { offlineSync } from '@/lib/offlineSync';
import { offlineStorage } from '@/lib/offlineStorage';
import type { Order, Payment } from '@/types';

/**
 * Check if we're online
 */
const isOnline = (): boolean => {
  return typeof navigator !== 'undefined' ? navigator.onLine : true;
};

/**
 * Enhanced order service with offline support
 */
export const offlineOrderService = {
  /**
   * Create an order - works offline
   */
  async createOrder(order: Omit<Order, 'id' | 'created_at' | 'updated_at'>): Promise<Order> {
    const orderWithId: Order = {
      ...order,
      id: `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (isOnline()) {
      try {
        // Try to create online first
        const createdOrder = await orderService.createOrder(order);
        
        // Also save to offline storage for redundancy
        await offlineStorage.saveOrder({ ...createdOrder, sync_status: 'synced' } as any);
        
        return createdOrder;
      } catch (error) {
        console.warn('Failed to create order online, saving offline:', error);
        // Fall back to offline storage
        await offlineSync.saveOrderOffline(orderWithId);
        return orderWithId;
      }
    } else {
      // Save offline immediately
      console.log('Offline: Saving order to local storage');
      await offlineSync.saveOrderOffline(orderWithId);
      return orderWithId;
    }
  },

  /**
   * Update an order - works offline
   */
  async updateOrder(id: string, updates: Partial<Order>): Promise<Order> {
    if (isOnline()) {
      try {
        // Try to update online first
        const updatedOrder = await orderService.updateOrder(id, updates);
        
        // Update offline storage
        await offlineStorage.saveOrder({ ...updatedOrder, sync_status: 'synced' } as any);
        
        return updatedOrder;
      } catch (error) {
        console.warn('Failed to update order online, saving offline:', error);
        // Get the order from offline storage or create a temporary one
        let order = await offlineStorage.getOrder(id);
        if (!order) {
          order = { ...updates, id } as Order;
        } else {
          order = { ...order, ...updates };
        }
        await offlineSync.saveOrderOffline(order);
        return order;
      }
    } else {
      // Update offline
      console.log('Offline: Updating order in local storage');
      let order = await offlineStorage.getOrder(id);
      if (!order) {
        order = { ...updates, id } as Order;
      } else {
        order = { ...order, ...updates };
      }
      await offlineSync.saveOrderOffline(order);
      return order;
    }
  },

  /**
   * Create a payment - works offline
   */
  async createPayment(
    payment: Omit<Payment, 'id' | 'processed_at' | 'created_at'>
  ): Promise<Payment> {
    const paymentWithId: Payment = {
      ...payment,
      id: `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      processed_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      status: 'PENDING',
    };

    if (isOnline()) {
      try {
        const createdPayment = await orderService.createPayment(payment);
        await offlineStorage.savePayment({ ...createdPayment, sync_status: 'synced' } as any);
        return createdPayment;
      } catch (error) {
        console.warn('Failed to create payment online, saving offline:', error);
        await offlineSync.savePaymentOffline(paymentWithId);
        return paymentWithId;
      }
    } else {
      console.log('Offline: Saving payment to local storage');
      await offlineSync.savePaymentOffline(paymentWithId);
      return paymentWithId;
    }
  },

  /**
   * Get orders - tries online first, falls back to offline
   */
  async getOrders(venueId?: string): Promise<Order[]> {
    if (isOnline()) {
      try {
        const orders = await orderService.getOrders(venueId);
        
        // Cache orders offline for later
        for (const order of orders) {
          await offlineStorage.saveOrder({ ...order, sync_status: 'synced' } as any);
        }
        
        return orders;
      } catch (error) {
        console.warn('Failed to get orders online, using offline storage:', error);
        return offlineStorage.getAllOrders(venueId);
      }
    } else {
      console.log('Offline: Loading orders from local storage');
      return offlineStorage.getAllOrders(venueId);
    }
  },

  /**
   * Get a single order - tries online first, falls back to offline
   */
  async getOrder(id: string): Promise<Order | null> {
    if (isOnline()) {
      try {
        const order = await orderService.getOrder(id);
        if (order) {
          await offlineStorage.saveOrder({ ...order, sync_status: 'synced' } as any);
        }
        return order;
      } catch (error) {
        console.warn('Failed to get order online, using offline storage:', error);
        return offlineStorage.getOrder(id);
      }
    } else {
      return offlineStorage.getOrder(id);
    }
  },

  /**
   * Delete an order - queues for deletion if offline
   */
  async deleteOrder(id: string): Promise<void> {
    if (isOnline()) {
      try {
        await orderService.deleteOrder(id);
        await offlineStorage.deleteOrder(id);
      } catch (error) {
        console.warn('Failed to delete order online:', error);
        // Mark for deletion when back online
        await offlineStorage.deleteOrder(id);
        throw error;
      }
    } else {
      await offlineStorage.deleteOrder(id);
    }
  },

  /**
   * Expose the regular service for advanced use cases
   */
  regularService: orderService,
};

