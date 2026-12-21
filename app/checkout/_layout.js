import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import Loading from '../../src/components/Loading';

export default function CheckoutLayout() {
  const { session, loading } = useAuth();
  if (loading) return <Loading />;
  if (!session) return <Redirect href="/(auth)/login" />;
  return <Stack screenOptions={{ title: 'Checkout', headerBackTitle: 'Back' }} />;
}
