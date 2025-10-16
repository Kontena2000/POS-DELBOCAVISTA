// Service Worker registration and management

export const registerServiceWorker = async () => {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    console.log('Service Workers not supported');
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
    });

    console.log('✅ Service Worker registered:', registration.scope);

    // Check for updates
    registration.addEventListener('updatefound', () => {
      const newWorker = registration.installing;
      console.log('🔄 Service Worker update found');

      if (newWorker) {
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            console.log('✅ New Service Worker installed, refresh to update');
            // Notify user that update is available
            if (window.confirm('New version available! Refresh to update?')) {
              newWorker.postMessage({ type: 'SKIP_WAITING' });
              window.location.reload();
            }
          }
        });
      }
    });

    // Listen for messages from service worker
    navigator.serviceWorker.addEventListener('message', (event) => {
      console.log('📨 Message from Service Worker:', event.data);

      if (event.data.type === 'BACKGROUND_SYNC') {
        // Trigger sync when service worker requests it
        const syncEvent = new CustomEvent('sw-sync', { detail: event.data });
        window.dispatchEvent(syncEvent);
      }
    });

    // Check if there's a waiting worker
    if (registration.waiting) {
      console.log('⏳ Service Worker waiting to activate');
    }

    return registration;
  } catch (error) {
    console.error('❌ Service Worker registration failed:', error);
    return null;
  }
};

export const unregisterServiceWorker = async () => {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return false;
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (registration) {
      const result = await registration.unregister();
      console.log('Service Worker unregistered:', result);
      return result;
    }
    return false;
  } catch (error) {
    console.error('Failed to unregister Service Worker:', error);
    return false;
  }
};

export const checkServiceWorkerUpdate = async () => {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (registration) {
      await registration.update();
      console.log('Checked for Service Worker updates');
    }
  } catch (error) {
    console.error('Failed to check for Service Worker updates:', error);
  }
};

// Request persistent storage (important for POS)
export const requestPersistentStorage = async (): Promise<boolean> => {
  if (typeof navigator === 'undefined' || !navigator.storage || !navigator.storage.persist) {
    console.log('Persistent storage not supported');
    return false;
  }

  try {
    const isPersisted = await navigator.storage.persisted();
    if (isPersisted) {
      console.log('✅ Storage is already persistent');
      return true;
    }

    const granted = await navigator.storage.persist();
    if (granted) {
      console.log('✅ Storage persistence granted');
      return true;
    } else {
      console.log('⚠️ Storage persistence denied');
      return false;
    }
  } catch (error) {
    console.error('❌ Failed to request persistent storage:', error);
    return false;
  }
};

// Get storage estimate
export const getStorageEstimate = async () => {
  if (typeof navigator === 'undefined' || !navigator.storage || !navigator.storage.estimate) {
    return null;
  }

  try {
    const estimate = await navigator.storage.estimate();
    const usage = estimate.usage || 0;
    const quota = estimate.quota || 0;
    const percentUsed = ((usage / quota) * 100).toFixed(2);

    console.log(`💾 Storage: ${(usage / 1024 / 1024).toFixed(2)}MB / ${(quota / 1024 / 1024).toFixed(2)}MB (${percentUsed}%)`);

    return {
      usage,
      quota,
      percentUsed: parseFloat(percentUsed),
    };
  } catch (error) {
    console.error('Failed to get storage estimate:', error);
    return null;
  }
};

