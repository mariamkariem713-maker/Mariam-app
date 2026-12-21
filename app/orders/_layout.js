import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import Loading from '../../src/components/Loading';

export default function OrdersLayout() {
  const { session, loading } = useAuth();
  if (loading) return <Loading />;
  if (!session) return <Redirect href="/(auth)/login" />;

  return (
    <Stack screenOptions={{ headerBackTitle: 'Back' }}>
      <Stack.Screen name="index" options={{ title: 'My orders' }} />
      <Stack.Screen name="[id]" options={{ title: 'Order details' }} />
    </Stack>
  );
}
