import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Loading from '../../src/components/Loading';
import StatusBadge from '../../src/components/StatusBadge';
import { useOrderUpdates } from '../../src/context/OrderUpdatesContext';
import { formatDate, formatPrice, paymentLabel, shortOrderId } from '../../src/lib/format';
import { fetchOrders } from '../../src/lib/orders';
import { Text } from '../../src/components/Themed';
import { useThemedStyles } from '../../src/theme/ThemeContext';

export default function OrdersScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setOrders(await fetchOrders());
    } catch (e) {
      setError(e?.message ?? 'Could not load your orders.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Live updates: change the order in the list the moment the database says so
  const { live } = useOrderUpdates((event) => {
    if (event.type === 'resync') load();
    else if (event.type === 'update') {
      setOrders((prev) => prev.map((o) => (o.id === event.row.id ? { ...o, ...event.row } : o)));
    }
  });

  // Reload every time the screen comes into view, so a status changed in the meantime shows up
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (loading) return <Loading />;

  if (error && orders.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error}</Text>
        <Pressable style={styles.primary} onPress={() => { setLoading(true); load(); }}>
          <Text style={styles.primaryText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <FlatList
      data={orders}
      keyExtractor={(o) => o.id}
      contentContainerStyle={[styles.list, orders.length === 0 && { flexGrow: 1 }]}
      style={styles.listBg}
      refreshing={refreshing}
      onRefresh={() => { setRefreshing(true); load(); }}
      ListHeaderComponent={
        <View style={styles.liveRow}>
          <View style={[styles.liveDot, { backgroundColor: live ? '#22c55e' : '#9ca3af' }]} />
          <Text style={styles.liveText}>{live ? 'Live: status changes appear instantly' : 'Connecting to live updates…'}</Text>
        </View>
      }
      ListEmptyComponent={
        <View style={styles.center}>
          <Ionicons name="receipt-outline" size={64} color="#d1d5db" />
          <Text style={styles.emptyTitle}>No orders yet</Text>
        </View>
      }
      renderItem={({ item }) => {
        const count = (item.order_items ?? []).reduce((s, i) => s + i.qty, 0);
        return (
          <Pressable style={styles.card} onPress={() => router.push(`/orders/${item.id}`)}>
            <View style={styles.rowBetween}>
              <Text style={styles.id}>{shortOrderId(item.id)}</Text>
              <Text style={styles.total}>{formatPrice(item.total)}</Text>
            </View>
            <Text style={styles.meta}>{formatDate(item.created_at)} · {count} {count === 1 ? 'item' : 'items'}</Text>
            <View style={styles.rowBetween}>
              <StatusBadge status={item.status} />
              <Text style={styles.meta}>{paymentLabel(item.payment_method, item.payment_status)}</Text>
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const baseStyles = StyleSheet.create({
  listBg: { backgroundColor: '#f3f4f6' },
  list: { padding: 12, gap: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#374151' },
  error: { color: '#dc2626', textAlign: 'center' },
  primary: { backgroundColor: '#2563eb', borderRadius: 10, paddingVertical: 12, paddingHorizontal: 24 },
  primaryText: { color: '#fff', fontWeight: '600' },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4, paddingBottom: 4 },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  liveText: { fontSize: 12, color: '#6b7280' },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14, gap: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  id: { fontSize: 16, fontWeight: '700', color: '#111827' },
  total: { fontSize: 16, fontWeight: '700', color: '#2563eb' },
  meta: { fontSize: 13, color: '#6b7280', flexShrink: 1 },
});
