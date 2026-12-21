import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import Loading from '../../src/components/Loading';

// Auth screens: only for logged-OUT users
export default function AuthLayout() {
  const { session, loading } = useAuth();

  if (loading) return <Loading />;
  if (session) return <Redirect href="/(tabs)" />; // already logged in

  return <Stack screenOptions={{ headerShown: false }} />;
}
