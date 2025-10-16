import { offlineStorage } from './offlineStorage';
import { orderService } from '@/services/orderService';
import type { Order, Payment } from '@/types';

export interface SyncResult {
  success: boolean;
  syncedOrders: number;
  syncedPayments: number;
  errors: Array<{ type: 'order' | 'payment'; id: string; error: string }>;
}

export interface SyncStatus {
  isSyncing: boolean;
  lastSyncAt: string | null;
  pendingCount: number;
  error: string | null;
}

class OfflineSync {
  private isSyncing = false;
  private syncListeners: Array<(status: SyncStatus) => void> = [];
  private lastSyncAt: string | null = null;

  constructor() {
    // Set up online/offline event listeners
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.handleOnline());
      window.addEventListener('offline', () => this.handleOffline());
    }
  }

  // Check if online
  isOnline(): boolean {
    return typeof navigator !== 'undefined' ? navigator.onLine : true;
  }

  // Subscribe to sync status changes
  onSyncStatusChange(callback: (status: SyncStatus) => void) {
    this.syncListeners.push(callback);
    return () => {
      this.syncListeners = this.syncListeners.filter((cb) => cb !== callback);
    };
  }

  // Notify listeners of status change
  private notifyListeners() {
    const status = this.getSyncStatus();
    this.syncListeners.forEach((listener) => listener(status));
  }

  // Get current sync status
  getSyncStatus(): SyncStatus {
    return {
      isSyncing: this.isSyncing,
      lastSyncAt: this.lastSyncAt,
      pendingCount: 0, // Will be updated during sync
      error: null,
    };
  }

  // Handle coming back online
  private async handleOnline() {
    console.log('🟢 Network back online, starting sync...');
    await this.syncPendingData();
  }

  // Handle going offline
  private handleOffline() {
    console.log('🔴 Network offline, saving data locally');
    this.notifyListeners();
  }

  // Main sync function
  async syncPendingData(): Promise<SyncResult> {
    if (this.isSyncing) {
      console.log('⏳ Sync already in progress');
      return {
        success: false,
        syncedOrders: 0,
        syncedPayments: 0,
        errors: [{ type: 'order', id: '', error: 'Sync already in progress' }],
      };
    }

    if (!this.isOnline()) {
      console.log('📡 No internet connection');
      return {
        success: false,
        syncedOrders: 0,
        syncedPayments: 0,
        errors: [{ type: 'order', id: '', error: 'No internet connection' }],
      };
    }

    this.isSyncing = true;
    this.notifyListeners();

    const result: SyncResult = {
      success: true,
      syncedOrders: 0,
      syncedPayments: 0,
      errors: [],
    };

    try {
      // Get pending items
      const [pendingOrders, pendingPayments] = await Promise.all([
        offlineStorage.getPendingOrders(),
        offlineStorage.getPendingPayments(),
      ]);

      console.log(
        `📤 Starting sync: ${pendingOrders.length} orders, ${pendingPayments.length} payments`
      );

      // Sync orders
      for (const order of pendingOrders) {
        try {
          // Check if this is a temporary ID (offline created)
          if (order.id.startsWith('temp-') || order.id.startsWith('offline-')) {
            // Create new order on server
            const { id, created_at, updated_at, ...orderData } = order;
            const newOrder = await orderService.createOrder(orderData as any);
            await offlineStorage.updateOrderSyncStatus(order.id, 'synced');
            await offlineStorage.deleteOrder(order.id); // Remove temporary record
            console.log(`✅ Created order ${order.id} -> ${newOrder.id}`);
          } else {
            // Update existing order
            await orderService.updateOrder(order.id, order);
            await offlineStorage.updateOrderSyncStatus(order.id, 'synced');
            console.log(`✅ Updated order ${order.id}`);
          }
          result.syncedOrders++;
        } catch (error) {
          console.error(`❌ Failed to sync order ${order.id}:`, error);
          await offlineStorage.updateOrderSyncStatus(order.id, 'error');
          result.errors.push({
            type: 'order',
            id: order.id,
            error: (error as Error).message,
          });
          result.success = false;
        }
      }

      // Sync payments
      for (const payment of pendingPayments) {
        try {
          if (payment.id.startsWith('temp-') || payment.id.startsWith('offline-')) {
            const { id, processed_at, created_at, ...paymentData } = payment;
            const newPayment = await orderService.createPayment(paymentData as any);
            await offlineStorage.updatePaymentSyncStatus(payment.id, 'synced');
            await offlineStorage.deletePayment(payment.id);
            console.log(`✅ Created payment ${payment.id} -> ${newPayment.id}`);
          }
          result.syncedPayments++;
        } catch (error) {
          console.error(`❌ Failed to sync payment ${payment.id}:`, error);
          await offlineStorage.updatePaymentSyncStatus(payment.id, 'error');
          result.errors.push({
            type: 'payment',
            id: payment.id,
            error: (error as Error).message,
          });
          result.success = false;
        }
      }

      // Clean up synced items
      await offlineStorage.clearSyncedOrders();

      this.lastSyncAt = new Date().toISOString();
      console.log(
        `✅ Sync complete: ${result.syncedOrders} orders, ${result.syncedPayments} payments`
      );
    } catch (error) {
      console.error('❌ Sync failed:', error);
      result.success = false;
      result.errors.push({
        type: 'order',
        id: '',
        error: (error as Error).message,
      });
    } finally {
      this.isSyncing = false;
      this.notifyListeners();
    }

    return result;
  }

  // Save order offline
  async saveOrderOffline(order: Order): Promise<void> {
    // Generate offline ID if needed
    if (!order.id || order.id.startsWith('temp-')) {
      order.id = `offline-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    await offlineStorage.saveOrder({ ...order, sync_status: 'pending' } as any);
    console.log(`💾 Saved order ${order.id} offline`);

    // Try to sync immediately if online
    if (this.isOnline()) {
      setTimeout(() => this.syncPendingData(), 1000);
    }
  }

  // Save payment offline
  async savePaymentOffline(payment: Payment): Promise<void> {
    if (!payment.id || payment.id.startsWith('temp-')) {
      payment.id = `offline-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    await offlineStorage.savePayment({ ...payment, sync_status: 'pending' } as any);
    console.log(`💾 Saved payment ${payment.id} offline`);

    if (this.isOnline()) {
      setTimeout(() => this.syncPendingData(), 1000);
    }
  }

  // Get pending items count
  async getPendingCount(): Promise<number> {
    const [orders, payments] = await Promise.all([
      offlineStorage.getPendingOrders(),
      offlineStorage.getPendingPayments(),
    ]);
    return orders.length + payments.length;
  }

  // Manual sync trigger
  async manualSync(): Promise<SyncResult> {
    return this.syncPendingData();
  }
}

// Export singleton instance
export const offlineSync = new OfflineSync();

