"use client";

import { useOffline } from '@/hooks/useOffline';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  WifiOff, 
  Wifi, 
  CloudOff, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { useState } from 'react';

export function OfflineIndicator() {
  const { isOnline, pendingCount, syncStatus, manualSync } = useOffline();
  const [isSyncing, setIsSyncing] = useState(false);

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      const result = await manualSync();
      if (result.errors.length > 0) {
        console.error('Sync errors:', result.errors);
      }
    } catch (error) {
      console.error('Sync failed:', error);
    } finally {
      setIsSyncing(false);
    }
  };

  if (isOnline && pendingCount === 0 && !syncStatus.isSyncing) {
    // Everything is good, show minimal indicator
    return (
      <Badge variant="outline" className="gap-1.5 bg-green-50 text-green-700 border-green-200">
        <Wifi className="h-3 w-3" />
        Online
      </Badge>
    );
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            'gap-2',
            !isOnline && 'text-red-600',
            pendingCount > 0 && 'text-orange-600'
          )}
        >
          {!isOnline ? (
            <>
              <WifiOff className="h-4 w-4" />
              <span className="hidden sm:inline">Offline</span>
            </>
          ) : syncStatus.isSyncing ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" />
              <span className="hidden sm:inline">Syncing...</span>
            </>
          ) : pendingCount > 0 ? (
            <>
              <CloudOff className="h-4 w-4" />
              <Badge variant="secondary" className="ml-1">
                {pendingCount}
              </Badge>
            </>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" align="end">
        <div className="space-y-4">
          <div className="space-y-2">
            <h4 className="font-medium leading-none">Connection Status</h4>
            <div className="flex items-center gap-2 text-sm">
              {isOnline ? (
                <>
                  <Wifi className="h-4 w-4 text-green-600" />
                  <span className="text-green-600">Connected to Internet</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-4 w-4 text-red-600" />
                  <span className="text-red-600">No Internet Connection</span>
                </>
              )}
            </div>
          </div>

          {pendingCount > 0 && (
            <div className="space-y-2 border-t pt-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm">
                  <AlertCircle className="h-4 w-4 text-orange-600" />
                  <span>{pendingCount} pending item(s)</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                {isOnline
                  ? 'Orders and payments will sync automatically'
                  : 'Will sync when connection is restored'}
              </p>
            </div>
          )}

          {syncStatus.lastSyncAt && (
            <div className="border-t pt-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <CheckCircle2 className="h-3 w-3" />
                <span>
                  Last synced: {new Date(syncStatus.lastSyncAt).toLocaleTimeString()}
                </span>
              </div>
            </div>
          )}

          {isOnline && pendingCount > 0 && (
            <Button
              onClick={handleSync}
              disabled={isSyncing || syncStatus.isSyncing}
              className="w-full"
              size="sm"
            >
              {isSyncing || syncStatus.isSyncing ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Syncing...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Sync Now
                </>
              )}
            </Button>
          )}

          <div className="border-t pt-3">
            <p className="text-xs text-muted-foreground">
              <strong>Offline Mode:</strong> Orders and payments are saved locally and
              will sync automatically when online.
            </p>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

