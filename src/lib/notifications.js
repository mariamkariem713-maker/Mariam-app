import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { supabase } from './supabase';
import { shortOrderId } from './format';

// While the app is open, still show the notification as a banner
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Expo Go on Android cannot receive REMOTE pushes any more (Expo removed it in SDK 53).
// Local notifications still work there.
export const isExpoGoAndroid =
  Platform.OS === 'android' && Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

// Is a push token registered for the signed-in user? (decides if we need the local fallback)
let remoteRegistered = false;
export const hasRemotePush = () => remoteRegistered;
export const setHasRemotePush = (value) => {
  remoteRegistered = value;
};

// Ask permission and (when the phone supports it) get the Expo push token.
// Never throws. Returns { permission: 'granted' | 'denied', token: string | null, reason: string | null }
//   reason: 'denied' | 'expo-go' | 'no-project-id' | 'error'
export async function registerForPush() {
  try {
    // Android 8+ needs a channel, and Android 13+ only shows the permission question after one exists
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Order updates',
        importance: Notifications.AndroidImportance.MAX,
      });
    }

    // 1) Ask permission (only asks if it was not decided before)
    const current = await Notifications.getPermissionsAsync();
    let granted = current.granted;
    if (!granted && current.canAskAgain) {
      granted = (await Notifications.requestPermissionsAsync()).granted;
    }
    if (!granted) return { permission: 'denied', token: null, reason: 'denied' };

    // 2) Expo Go on Android: permission is fine, but no push token is possible
    if (isExpoGoAndroid) return { permission: 'granted', token: null, reason: 'expo-go' };

    // 3) Get the Expo push token
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return { permission: 'granted', token: null, reason: 'no-project-id' };

    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    return { permission: 'granted', token: data, reason: null };
  } catch (e) {
    console.warn('Push registration failed:', e?.message ?? e);
    return { permission: 'granted', token: null, reason: 'error' };
  }
}

// Save the token in profiles.push_token (null removes it). The database function makes sure
// a token belongs to one user only.
export async function savePushToken(token) {
  const { error } = await supabase.rpc('set_push_token', { p_token: token });
  if (error) throw error;
}

// Used when the app is open but this phone has no remote push (e.g. Expo Go on Android):
// shows the same "order shipped" notification locally, so the feature can still be seen working.
export async function showShippedNotification(orderId) {
  try {
    const { granted } = await Notifications.getPermissionsAsync();
    if (!granted) return;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Your order is on the way 🚚',
        body: `Order ${shortOrderId(orderId)} has been shipped.`,
        data: { orderId, status: 'shipped' },
        sound: 'default',
      },
      trigger: null, // now
    });
  } catch (e) {
    console.warn('Local notification failed:', e?.message ?? e);
  }
}
