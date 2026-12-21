import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { hasRemotePush, showShippedNotification } from '../lib/notifications';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import OrderToast from '../components/OrderToast';

// Listens to Supabase Realtime for changes to the signed-in user's orders.
// Screens do not talk to Realtime themselves: they call useOrderUpdates(handler).
const OrderUpdatesContext = createContext(null);

export function OrderUpdatesProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const listeners = useRef(new Set());
  const [live, setLive] = useState(false); // true while the channel is connected
  const [toast, setToast] = useState(null);

  const emit = useCallback((event) => {
    listeners.current.forEach((fn) => {
      try {
        fn(event);
      } catch {
        // one broken screen must not stop the others
      }
    });
  }, []);

  const subscribe = useCallback((fn) => {
    listeners.current.add(fn);
    return () => listeners.current.delete(fn);
  }, []);

  useEffect(() => {
    if (!userId) {
      setLive(false);
      return;
    }

    let firstConnect = true;

    const channel = supabase
      .channel(`orders-${userId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter: `user_id=eq.${userId}` },
        (payload) => {
          const row = payload.new;
          const before = payload.old;
          emit({ type: 'update', row });

          // Pop-up only when the STATUS changed (not for other columns)
          const statusChanged = before?.status == null || before.status !== row.status;
          // No remote push on this phone (e.g. Expo Go on Android): show the notification locally
          if (statusChanged && row.status === 'shipped' && !hasRemotePush()) showShippedNotification(row.id);
          if (statusChanged) setToast({ key: `${row.id}-${row.status}-${Date.now()}`, orderId: row.id, status: row.status });
        }
      )
      .subscribe((status) => {
        setLive(status === 'SUBSCRIBED');
        if (status === 'SUBSCRIBED') {
          // After a dropped connection, changes may have been missed: ask screens to reload
          if (!firstConnect) emit({ type: 'resync' });
          firstConnect = false;
        }
      });

    // Coming back from the background: the connection may have been paused
    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') emit({ type: 'resync' });
    });

    return () => {
      appStateSub.remove();
      supabase.removeChannel(channel); // stop listening (the hint's "removeChannel in the cleanup")
      setLive(false);
    };
  }, [userId, emit]);

  const value = useMemo(() => ({ subscribe, live }), [subscribe, live]);

  return (
    <OrderUpdatesContext.Provider value={value}>
      {children}
      {toast && <OrderToast key={toast.key} toast={toast} onDone={() => setToast(null)} />}
    </OrderUpdatesContext.Provider>
  );
}

// handler receives { type: 'update', row } or { type: 'resync' }
export function useOrderUpdates(handler) {
  const ctx = useContext(OrderUpdatesContext);
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  });

  const subscribe = ctx?.subscribe;
  useEffect(() => {
    if (!subscribe) return undefined;
    return subscribe((event) => handlerRef.current(event));
  }, [subscribe]);

  return { live: ctx?.live ?? false };
}
