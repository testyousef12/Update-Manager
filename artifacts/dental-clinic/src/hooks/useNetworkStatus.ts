import { useEffect, useState, useRef } from 'react';
import { ref, onValue } from 'firebase/database';
import { waitForPendingWrites } from 'firebase/firestore';
import { rtdb, db } from '../firebase/config';

export type NetworkState = 'online' | 'offline' | 'syncing';

/** Returns true when connected to Firebase */
export function useNetworkStatus(): boolean {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    // Primary: Firebase RTDB connected state (most accurate)
    const connectedRef = ref(rtdb, '.info/connected');
    const unsubscribe = onValue(connectedRef, (snap) => {
      setIsOnline(snap.val() === true);
    });

    // Fallback: browser events
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      unsubscribe();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

/**
 * Extended hook that also tracks sync state.
 * - 'offline'  → no internet, writes queued locally
 * - 'syncing'  → just came back online, flushing pending writes
 * - 'online'   → fully connected and in sync
 */
export function useNetworkState(): NetworkState {
  const [state, setState] = useState<NetworkState>(navigator.onLine ? 'online' : 'offline');
  const prevOnline = useRef(navigator.onLine);

  useEffect(() => {
    const connectedRef = ref(rtdb, '.info/connected');
    const unsubscribe = onValue(connectedRef, async (snap) => {
      const connected = snap.val() === true;

      if (connected && !prevOnline.current) {
        // Just reconnected — flush pending Firestore writes
        setState('syncing');
        try {
          await waitForPendingWrites(db);
        } catch {
          // ignore — offline persistence will retry
        }
        setState('online');
      } else if (connected) {
        setState('online');
      } else {
        setState('offline');
      }

      prevOnline.current = connected;
    });

    const handleOnline = () => {
      if (!prevOnline.current) {
        setState('syncing');
        waitForPendingWrites(db)
          .then(() => setState('online'))
          .catch(() => setState('online'));
      }
      prevOnline.current = true;
    };
    const handleOffline = () => {
      setState('offline');
      prevOnline.current = false;
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      unsubscribe();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return state;
}
