import { StyleSheet, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../src/context/AuthContext';
import { CartProvider } from '../src/context/CartContext';
import { OrderUpdatesProvider } from '../src/context/OrderUpdatesContext';
import { NetworkProvider, useNetwork } from '../src/context/NetworkContext';
import { PushProvider } from '../src/context/PushContext';
import { WishlistProvider } from '../src/context/WishlistContext';
import { isSupabaseConfigured } from '../src/lib/supabase';
import OfflineBanner from '../src/components/OfflineBanner';
import { Text } from '../src/components/Themed';
import { ThemeProvider, useTheme } from '../src/theme/ThemeContext';

// Root layout: provides the session (AuthContext) to every screen.
// The redirects live in the (auth) and (tabs) group layouts.
// Root layout: theme + connection status + the session (AuthContext) for every screen.
// The redirects live in the (auth) and (tabs) group layouts.
export default function RootLayout() {
  if (!isSupabaseConfigured) {
    return (
      <View style={styles.center}>
        <Text style={styles.warnTitle}>Supabase is not configured</Text>
        <Text style={styles.warnText}>
          Create a .env file (see .env.example) with EXPO_PUBLIC_SUPABASE_URL and
          EXPO_PUBLIC_SUPABASE_ANON_KEY, then restart with: npx expo start -c
        </Text>
      </View>
    );
  }

  return (
    <ThemeProvider>
      <NetworkProvider>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <OrderUpdatesProvider>
                <PushProvider>
                  <AppShell />
                </PushProvider>
              </OrderUpdatesProvider>
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </NetworkProvider>
    </ThemeProvider>
  );
}

// Colours the headers / tab bar / screens (navigation theme), the status bar and the offline banner
function AppShell() {
  const { isDark } = useTheme();
  const { isOffline } = useNetwork();
  const insets = useSafeAreaInsets();

  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme : DefaultTheme).colors,
      primary: isDark ? '#60a5fa' : '#2563eb',
      background: isDark ? '#111827' : '#ffffff',
      card: isDark ? '#1f2937' : '#ffffff',
      border: isDark ? '#374151' : '#e5e7eb',
    },
  };

  return (
    <NavigationThemeProvider value={navTheme}>
      <View style={{ flex: 1, backgroundColor: navTheme.colors.background }}>
        {isOffline && <OfflineBanner />}
        {/* While the red banner covers the status bar, the screens below must not add that space again */}
        <SafeAreaInsetsContext.Provider value={isOffline ? { ...insets, top: 0 } : insets}>
          <Stack screenOptions={{ headerShown: false }} />
        </SafeAreaInsetsContext.Provider>
      </View>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </NavigationThemeProvider>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#fff' },
  warnTitle: { fontSize: 20, fontWeight: '700', marginBottom: 8 },
  warnText: { textAlign: 'center', color: '#4b5563' },
});
