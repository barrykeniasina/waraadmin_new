import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Text, View, StyleSheet } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import {
  getQueueCount,
  getNetworkStatus,
  syncQueuedRequests,
} from '../services/offlineSync';

const SyncContext = createContext({
  isOnline: true,
  queueCount: 0,
  isSyncing: false,
  refreshSyncState: async () => {},
  triggerSync: async () => ({ synced: 0, failed: 0, pending: 0 }),
});

export function SyncProvider({ children }) {
  const [isOnline, setIsOnline] = useState(true);
  const [queueCount, setQueueCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  const refreshSyncState = async () => {
    const [online, pending] = await Promise.all([
      getNetworkStatus(),
      getQueueCount(),
    ]);

    setIsOnline(online);
    setQueueCount(pending);
  };

  const triggerSync = async () => {
    setIsSyncing(true);
    try {
      const result = await syncQueuedRequests();
      setQueueCount(result.pending);
      return result;
    } finally {
      const online = await getNetworkStatus();
      setIsOnline(online);
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    refreshSyncState();

    const unsubscribe = NetInfo.addEventListener(async (state) => {
      const online = Boolean(state.isConnected && state.isInternetReachable !== false);
      setIsOnline(online);

      const pending = await getQueueCount();
      setQueueCount(pending);

      if (online && pending > 0) {
        setIsSyncing(true);
        try {
          const result = await syncQueuedRequests();
          setQueueCount(result.pending);
        } finally {
          setIsSyncing(false);
        }
      }
    });

    return unsubscribe;
  }, []);

  const value = useMemo(
    () => ({
      isOnline,
      queueCount,
      isSyncing,
      refreshSyncState,
      triggerSync,
    }),
    [isOnline, queueCount, isSyncing]
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export const useSyncStatus = () => useContext(SyncContext);

export function SyncStatusBanner() {
  const { isOnline, queueCount, isSyncing } = useSyncStatus();

  if (isOnline && queueCount === 0 && !isSyncing) {
    return null;
  }

  let message = 'Offline mode: changes will sync later.';
  let style = styles.offline;

  if (isSyncing) {
    message = `Syncing ${queueCount} offline change${queueCount === 1 ? '' : 's'}...`;
    style = styles.syncing;
  } else if (isOnline && queueCount > 0) {
    message = `${queueCount} offline change${queueCount === 1 ? '' : 's'} waiting to sync.`;
    style = styles.pending;
  }

  return (
    <View style={[styles.banner, style]}>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  text: {
    color: '#fff',
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
  },
  offline: {
    backgroundColor: '#b45309',
  },
  syncing: {
    backgroundColor: '#0369a1',
  },
  pending: {
    backgroundColor: '#166534',
  },
});
