import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import Loading from '../../src/components/Loading';

// Scanner screen: only for logged-IN users (same rule as the tabs)
export default function ScannerLayout() {
  const { session, loading } = useAuth();

  if (loading) return <Loading />;
  if (!session) return <Redirect href="/(auth)/login" />;

  return <Stack screenOptions={{ title: 'Scan a product', headerBackTitle: 'Back' }} />;
}
