import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useAuth } from './AuthContext';
import { registerForPush, savePushToken, setHasRemotePush } from '../lib/notifications';

// status: 'idle' | 'on' | 'local-only' | 'denied' | 'error'
//   on          = permission given and push token saved
//   local-only  = permission given, but this app/phone cannot get a push token (Expo Go on Android)
const PushContext = createContext({ status: 'idle', retry: () => {} });

export function PushProvider({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const userId = user?.id ?? null;
  const [status, setStatus] = useState('idle');
  const [attempt, setAttempt] = useState(0);

  // Ask permission + save the token every time a user signs in
  useEffect(() => {
    if (!userId) {
      setStatus('idle');
      setHasRemotePush(false);
      return undefined;
    }

    let cancelled = false;
    (async () => {
      const result = await registerForPush();
      if (cancelled) return;

      if (result.permission === 'denied') {
        setHasRemotePush(false);
        return setStatus('denied');
      }
      if (!result.token) {
        setHasRemotePush(false);
        return setStatus(result.reason === 'error' ? 'error' : 'local-only');
      }
      try {
        await savePushToken(result.token);
        if (cancelled) return;
        setHasRemotePush(true);
        setStatus('on');
      } catch (e) {
        console.warn('Could not save push token:', e?.message ?? e);
        if (!cancelled) {
          setHasRemotePush(false);
          setStatus('error');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId, attempt]);

  // Tapping a notification opens that order (also when the tap opened the app from closed)
  const lastResponse = Notifications.useLastNotificationResponse();
  const [handledId, setHandledId] = useState(null);
  useEffect(() => {
    if (!lastResponse || loading || !userId) return;
    if (lastResponse.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;

    const id = lastResponse.notification.request.identifier;
    if (id === handledId) return;

    const orderId = lastResponse.notification.request.content.data?.orderId;
    setHandledId(id);
    if (orderId) router.push(`/orders/${orderId}`);
  }, [lastResponse, loading, userId, handledId, router]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const value = useMemo(() => ({ status, retry }), [status, retry]);

  return <PushContext.Provider value={value}>{children}</PushContext.Provider>;
}

export const usePush = () => useContext(PushContext);
