
import "@/styles/globals.css";
import type { AppProps } from "next/app";
import { ThemeProvider } from "@/contexts/ThemeProvider";
import { AppProvider } from "@/contexts/AppContext";
import { DataInitializer } from "@/components/DataInitializer";
import { Toaster } from "@/components/ui/toaster";
import { useEffect } from "react";
import { registerServiceWorker, requestPersistentStorage } from "@/lib/serviceWorker";
import { offlineSync } from "@/lib/offlineSync";

function MyApp({ Component, pageProps }: AppProps) {
  useEffect(() => {
    // Register service worker for offline support
    registerServiceWorker();
    
    // Request persistent storage for POS data
    requestPersistentStorage();

    // Listen for service worker sync events
    const handleSwSync = () => {
      console.log('📡 Service worker sync event received');
      offlineSync.manualSync();
    };

    window.addEventListener('sw-sync', handleSwSync);

    return () => {
      window.removeEventListener('sw-sync', handleSwSync);
    };
  }, []);

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <AppProvider>
        <DataInitializer />
        <Component {...pageProps} />
        <Toaster />
      </AppProvider>
    </ThemeProvider>
  );
}

export default MyApp;
