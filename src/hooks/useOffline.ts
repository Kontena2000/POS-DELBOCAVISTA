import { useState, useEffect } from 'react';
import { offlineSync, SyncStatus } from '@/lib/offlineSync';

export function useOffline() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(offlineSync.getSyncStatus());
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    // Handle online/offline events
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Subscribe to sync status changes
    const unsubscribe = offlineSync.onSyncStatusChange((status) => {
      setSyncStatus(status);
    });

    // Update pending count
    const updatePendingCount = async () => {
      const count = await offlineSync.getPendingCount();
      setPendingCount(count);
    };

    updatePendingCount();
    const interval = setInterval(updatePendingCount, 5000); // Check every 5 seconds

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      unsubscribe();
      clearInterval(interval);
    };
  }, []);

  const manualSync = async () => {
    return offlineSync.manualSync();
  };

  return {
    isOnline,
    isOffline: !isOnline,
    syncStatus,
    pendingCount,
    manualSync,
  };
}

