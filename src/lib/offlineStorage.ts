import type { Order, Payment } from '@/types';

const DB_NAME = 'restaurant-pos-offline';
const DB_VERSION = 1;
const ORDERS_STORE = 'pending-orders';
const PAYMENTS_STORE = 'pending-payments';

// Initialize IndexedDB
const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // Create orders store
      if (!db.objectStoreNames.contains(ORDERS_STORE)) {
        const ordersStore = db.createObjectStore(ORDERS_STORE, {
          keyPath: 'id',
          autoIncrement: false,
        });
        ordersStore.createIndex('venue_id', 'venue_id', { unique: false });
        ordersStore.createIndex('created_at', 'created_at', { unique: false });
        ordersStore.createIndex('sync_status', 'sync_status', { unique: false });
      }

      // Create payments store
      if (!db.objectStoreNames.contains(PAYMENTS_STORE)) {
        const paymentsStore = db.createObjectStore(PAYMENTS_STORE, {
          keyPath: 'id',
          autoIncrement: false,
        });
        paymentsStore.createIndex('order_id', 'order_id', { unique: false });
        paymentsStore.createIndex('sync_status', 'sync_status', { unique: false });
      }
    };
  });
};

// Generic IndexedDB operations
const getStore = async (
  storeName: string,
  mode: IDBTransactionMode = 'readonly'
): Promise<IDBObjectStore> => {
  const db = await initDB();
  const transaction = db.transaction(storeName, mode);
  return transaction.objectStore(storeName);
};

// Order operations
export const offlineStorage = {
  // ==================== ORDERS ====================

  async saveOrder(order: Order & { sync_status?: 'pending' | 'synced' }): Promise<void> {
    const store = await getStore(ORDERS_STORE, 'readwrite');
    const orderToSave = {
      ...order,
      sync_status: order.sync_status || 'pending',
      offline_saved_at: new Date().toISOString(),
    };
    await new Promise<void>((resolve, reject) => {
      const request = store.put(orderToSave);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  async getOrder(id: string): Promise<Order | null> {
    const store = await getStore(ORDERS_STORE);
    return new Promise((resolve, reject) => {
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  },

  async getAllOrders(venueId?: string): Promise<Order[]> {
    const store = await getStore(ORDERS_STORE);
    return new Promise((resolve, reject) => {
      const request = venueId
        ? store.index('venue_id').getAll(venueId)
        : store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  },

  async getPendingOrders(): Promise<Order[]> {
    const store = await getStore(ORDERS_STORE);
    return new Promise((resolve, reject) => {
      const request = store.index('sync_status').getAll('pending');
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  },

  async updateOrderSyncStatus(
    id: string,
    status: 'pending' | 'synced' | 'error'
  ): Promise<void> {
    const store = await getStore(ORDERS_STORE, 'readwrite');
    const order = await this.getOrder(id);
    if (order) {
      await new Promise<void>((resolve, reject) => {
        const request = store.put({ ...order, sync_status: status });
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    }
  },

  async deleteOrder(id: string): Promise<void> {
    const store = await getStore(ORDERS_STORE, 'readwrite');
    await new Promise<void>((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  async clearSyncedOrders(): Promise<void> {
    const orders = await this.getAllOrders();
    const syncedOrders = orders.filter((o: any) => o.sync_status === 'synced');
    const store = await getStore(ORDERS_STORE, 'readwrite');
    
    for (const order of syncedOrders) {
      await new Promise<void>((resolve, reject) => {
        const request = store.delete(order.id);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    }
  },

  // ==================== PAYMENTS ====================

  async savePayment(
    payment: Payment & { sync_status?: 'pending' | 'synced' }
  ): Promise<void> {
    const store = await getStore(PAYMENTS_STORE, 'readwrite');
    const paymentToSave = {
      ...payment,
      sync_status: payment.sync_status || 'pending',
      offline_saved_at: new Date().toISOString(),
    };
    await new Promise<void>((resolve, reject) => {
      const request = store.put(paymentToSave);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  async getPendingPayments(): Promise<Payment[]> {
    const store = await getStore(PAYMENTS_STORE);
    return new Promise((resolve, reject) => {
      const request = store.index('sync_status').getAll('pending');
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  },

  async updatePaymentSyncStatus(
    id: string,
    status: 'pending' | 'synced' | 'error'
  ): Promise<void> {
    const store = await getStore(PAYMENTS_STORE, 'readwrite');
    return new Promise((resolve, reject) => {
      const getRequest = store.get(id);
      getRequest.onsuccess = () => {
        const payment = getRequest.result;
        if (payment) {
          const updateRequest = store.put({ ...payment, sync_status: status });
          updateRequest.onsuccess = () => resolve();
          updateRequest.onerror = () => reject(updateRequest.error);
        } else {
          resolve();
        }
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  },

  async deletePayment(id: string): Promise<void> {
    const store = await getStore(PAYMENTS_STORE, 'readwrite');
    await new Promise<void>((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  // ==================== UTILITIES ====================

  async clearAllData(): Promise<void> {
    const db = await initDB();
    const transaction = db.transaction([ORDERS_STORE, PAYMENTS_STORE], 'readwrite');
    
    await Promise.all([
      new Promise<void>((resolve, reject) => {
        const request = transaction.objectStore(ORDERS_STORE).clear();
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      }),
      new Promise<void>((resolve, reject) => {
        const request = transaction.objectStore(PAYMENTS_STORE).clear();
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      }),
    ]);
  },

  async getStats() {
    const [orders, payments, pendingOrders, pendingPayments] = await Promise.all([
      this.getAllOrders(),
      this.getPendingPayments(), // Get all from payments store
      this.getPendingOrders(),
      this.getPendingPayments(),
    ]);

    return {
      totalOrders: orders.length,
      pendingOrders: pendingOrders.length,
      totalPayments: payments.length,
      pendingPayments: pendingPayments.length,
    };
  },
};

