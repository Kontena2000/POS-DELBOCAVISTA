# Offline Mode Documentation

The POS system now supports **full offline capability**, ensuring uninterrupted operations even without internet connectivity.

## Features

### ✅ What Works Offline

- **Create orders** - All order creation is saved locally
- **Update orders** - Order modifications are queued for sync
- **Process payments** - Payments are recorded locally
- **View cached data** - Previous orders and menu items remain accessible
- **Automatic sync** - Data syncs automatically when connection is restored

### 🔄 Background Sync

The system uses **IndexedDB** and **Service Workers** to:
- Store orders and payments locally
- Queue operations when offline
- Automatically sync when back online
- Show real-time sync status

## Usage

### For Developers

#### 1. Using the Offline Order Service

Replace regular `orderService` with `offlineOrderService`:

```typescript
import { offlineOrderService } from '@/services/offlineOrderService';

// Works online and offline
const order = await offlineOrderService.createOrder({
  venue_id: 'venue-1',
  order_type: 'DINE_IN',
  // ... other fields
});
```

#### 2. Monitoring Offline Status

Use the `useOffline` hook:

```typescript
import { useOffline } from '@/hooks/useOffline';

function MyComponent() {
  const { isOnline, pendingCount, manualSync } = useOffline();

  if (!isOnline) {
    return <div>You are offline. {pendingCount} items pending sync.</div>;
  }

  return <button onClick={manualSync}>Sync Now</button>;
}
```

#### 3. Offline Indicator Component

Add to your layout:

```typescript
import { OfflineIndicator } from '@/components/OfflineIndicator';

<header>
  <OfflineIndicator />
</header>
```

### Direct Storage Access

For advanced use cases:

```typescript
import { offlineStorage } from '@/lib/offlineStorage';

// Get pending orders
const pending = await offlineStorage.getPendingOrders();

// Get storage stats
const stats = await offlineStorage.getStats();
console.log(`${stats.pendingOrders} orders pending sync`);

// Clear all offline data (use with caution!)
await offlineStorage.clearAllData();
```

## Architecture

### IndexedDB Schema

**Orders Store** (`pending-orders`)
- Primary Key: `id`
- Indexes: `venue_id`, `created_at`, `sync_status`
- Fields: All Order fields + `sync_status`, `offline_saved_at`

**Payments Store** (`pending-payments`)
- Primary Key: `id`
- Indexes: `order_id`, `sync_status`
- Fields: All Payment fields + `sync_status`, `offline_saved_at`

### Sync Status Values

- `pending` - Waiting to sync
- `synced` - Successfully synced
- `error` - Failed to sync (will retry)

### Service Worker Caching

The service worker caches:
- Static assets (JS, CSS, images)
- Application pages (POS, KDS)
- Runtime data (API responses when online)

**Cache Strategy:**
- **Pages**: Network-first (always try network, fall back to cache)
- **Static Assets**: Cache-first (serve from cache, update in background)
- **API Calls**: Network-only (use IndexedDB for offline storage)

## Sync Logic

### Automatic Sync

Sync happens automatically:
1. When app comes back online (online event)
2. After saving offline data (with 1s delay)
3. Via background sync (when browser supports it)
4. Every time the app starts (if there's pending data)

### Manual Sync

Trigger sync manually:

```typescript
import { offlineSync } from '@/lib/offlineSync';

const result = await offlineSync.manualSync();
console.log(`Synced: ${result.syncedOrders} orders, ${result.syncedPayments} payments`);

if (result.errors.length > 0) {
  console.error('Sync errors:', result.errors);
}
```

### Sync Conflicts

The system handles conflicts by:
- Always preferring server data for existing records
- Creating new records for offline-created items
- Updating records based on `updated_at` timestamps

## Persistent Storage

The app requests **persistent storage** to prevent data loss:

```typescript
import { requestPersistentStorage, getStorageEstimate } from '@/lib/serviceWorker';

// Request persistence
const granted = await requestPersistentStorage();

// Check storage usage
const estimate = await getStorageEstimate();
console.log(`Using ${estimate.percentUsed}% of quota`);
```

## Testing

### Simulate Offline Mode

**Chrome DevTools:**
1. Open DevTools (F12)
2. Go to Network tab
3. Select "Offline" from throttling dropdown

**Firefox:**
1. Open DevTools
2. Click responsive design mode
3. Select "Offline" from network throttling

### Test Offline Functionality

```typescript
// 1. Go offline
// 2. Create an order
await offlineOrderService.createOrder({ ... });

// 3. Check pending count
const pending = await offlineSync.getPendingCount();
console.log(`${pending} items pending`);

// 4. Go online
// 5. Verify auto-sync
// Check console for sync logs
```

## Limitations

### What Doesn't Work Offline

- ❌ **User authentication** - Requires online connection
- ❌ **Menu updates** - Can't fetch new menu items
- ❌ **Real-time updates** - No live order updates from other devices
- ❌ **Payment processing** - Actual payment gateway requires internet
- ❌ **Image uploads** - Can't upload images while offline

### Storage Limits

- **IndexedDB**: Usually 50% of available disk space per domain
- **Cache Storage**: Usually 50% of available disk space per domain
- **Combined**: Can be several GBs on desktop, less on mobile

Check storage:
```typescript
const estimate = await getStorageEstimate();
if (estimate.percentUsed > 80) {
  alert('Storage is running low! Clear old data.');
}
```

## Troubleshooting

### Clear All Offline Data

```typescript
import { offlineStorage } from '@/lib/offlineStorage';

await offlineStorage.clearAllData();
console.log('All offline data cleared');
```

### Unregister Service Worker

```typescript
import { unregisterServiceWorker } from '@/lib/serviceWorker';

await unregisterServiceWorker();
console.log('Service worker unregistered');
```

### Debug Sync Issues

```typescript
import { offlineSync } from '@/lib/offlineSync';

// Subscribe to sync status
offlineSync.onSyncStatusChange((status) => {
  console.log('Sync status:', status);
});

// Check what's pending
const pending = await offlineStorage.getPendingOrders();
console.log('Pending orders:', pending);
```

### View IndexedDB in Browser

**Chrome:**
1. Open DevTools
2. Go to Application tab
3. Expand IndexedDB section
4. Find `restaurant-pos-offline`

**Firefox:**
1. Open DevTools
2. Go to Storage tab
3. Expand IndexedDB
4. Find `restaurant-pos-offline`

## Best Practices

### 1. Always Use Offline Service

```typescript
// ❌ Don't use directly when offline support needed
import { orderService } from '@/services/orderService';

// ✅ Use offline-aware service
import { offlineOrderService } from '@/services/offlineOrderService';
```

### 2. Show Offline Indicator

Always show connection status to users:

```typescript
<OfflineIndicator />
```

### 3. Handle Sync Errors

```typescript
const result = await offlineSync.manualSync();
if (result.errors.length > 0) {
  // Show user-friendly error message
  toast.error('Some items failed to sync. Please try again.');
}
```

### 4. Validate Before Offline Save

```typescript
// Validate data before saving offline
if (!order.venue_id || !order.total) {
  throw new Error('Invalid order data');
}
await offlineOrderService.createOrder(order);
```

### 5. Clean Up Old Data

Periodically clean up synced data:

```typescript
await offlineStorage.clearSyncedOrders();
```

## Performance

### Optimization Tips

1. **Batch operations** - Group multiple IndexedDB operations
2. **Lazy sync** - Don't sync immediately, wait for idle time
3. **Limit cache size** - Clean up old cached assets
4. **Use pagination** - Don't load all offline orders at once

### Monitoring

```typescript
// Log sync performance
const startTime = Date.now();
await offlineSync.manualSync();
console.log(`Sync took ${Date.now() - startTime}ms`);
```

## Security

### Data Privacy

- All data is stored **locally on the device**
- Offline data is **not encrypted** by default
- Clear offline data when logging out
- Don't store sensitive payment info (card numbers, CVV)

### Logout Cleanup

```typescript
import { offlineStorage } from '@/lib/offlineStorage';

async function logout() {
  // Sync pending data before clearing
  await offlineSync.manualSync();
  
  // Clear offline storage
  await offlineStorage.clearAllData();
  
  // Redirect to login
  router.push('/login');
}
```

## Updates

### Service Worker Updates

The service worker automatically checks for updates. When a new version is available, users see a prompt to refresh.

To force an update:

```typescript
import { checkServiceWorkerUpdate } from '@/lib/serviceWorker';

await checkServiceWorkerUpdate();
```

## Support

For issues or questions:
1. Check browser console for error messages
2. Verify IndexedDB is enabled in browser
3. Check service worker registration status
4. Review sync logs for failed operations

