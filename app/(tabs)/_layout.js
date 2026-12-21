import { Redirect, Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { useCart } from '../../src/context/CartContext';
import Loading from '../../src/components/Loading';
import { useTheme } from '../../src/theme/ThemeContext';

const icon = (name) => ({ color, size }) => <Ionicons name={name} size={size} color={color} />;

// Main app: only for logged-IN users
export default function TabsLayout() {
  const { session, loading } = useAuth();
  const { totalItems } = useCart();
  const { colors } = useTheme();

  if (loading) return <Loading />;
  if (!session) return <Redirect href="/(auth)/login" />; // logged out -> login

  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.primary }}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('home-outline') }} />
      <Tabs.Screen
        name="cart"
        options={{
          title: 'Cart',
          tabBarIcon: icon('cart-outline'),
          tabBarBadge: totalItems > 0 ? totalItems : undefined,
        }}
      />
      <Tabs.Screen name="wishlist" options={{ title: 'Wishlist', tabBarIcon: icon('heart-outline') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person-outline') }} />
    </Tabs>
  );
}
