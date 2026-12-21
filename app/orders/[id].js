import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Loading from '../../src/components/Loading';
import OrderTimeline from '../../src/components/OrderTimeline';
import StatusBadge from '../../src/components/StatusBadge';
import { useOrderUpdates } from '../../src/context/OrderUpdatesContext';
import { formatDate, formatPrice, paymentLabel, shortOrderId } from '../../src/lib/format';
import { fetchOrder } from '../../src/lib/orders';
import { Text } from '../../src/components/Themed';
import { useThemedStyles } from '../../src/theme/ThemeContext';

export default function OrderDetailsScreen() {
  const styles = useThemedStyles(baseStyles);
  const params = useLocalSearchParams();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const justPlaced = params.placed === '1';
  const router = useRouter();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    setNotFound(false);
    try {
      setOrder(await fetchOrder(id));
    } catch (e) {
      if (e?.notFound) setNotFound(true);
      else setError(e?.message ?? 'Could not load this order.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Live updates: if THIS order changes, update the screen immediately
  useOrderUpdates((event) => {
    if (event.type === 'resync') load(true);
    else if (event.type === 'update') {
      setOrder((prev) => (prev && prev.id === event.row.id ? { ...prev, ...event.row } : prev));
    }
  });

  // Reload every time the screen comes into view (silently, without a spinner)
  useFocusEffect(
    useCallback(() => {
      load(true);
    }, [load])
  );

  if (loading) return <Loading />;

  if (notFound || error || !order) {
    return (
      <View style={styles.center}>
        <Text style={notFound ? styles.muted : styles.error}>{notFound ? 'Order not found.' : error}</Text>
        {!notFound && (
          <Pressable style={styles.primary} onPress={() => load()}>
            <Text style={styles.primaryText}>Try again</Text>
          </Pressable>
        )}
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {justPlaced && (
        <View style={styles.success}>
          <Ionicons name="checkmark-circle" size={48} color="#16a34a" />
          <Text style={styles.successTitle}>Order placed!</Text>
          <Text style={styles.successText}>
            {order.payment_method === 'card' ? 'Your payment was successful (simulated).' : 'Pay in cash when your order arrives.'}
          </Text>
          <View style={styles.successButtons}>
            <Pressable style={styles.primary} onPress={() => router.navigate('/')}>
              <Text style={styles.primaryText}>Continue shopping</Text>
            </Pressable>
            <Pressable style={styles.secondary} onPress={() => router.push('/orders')}>
              <Text style={styles.secondaryText}>All orders</Text>
            </Pressable>
          </View>
        </View>
      )}

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.title}>{shortOrderId(order.id)}</Text>
          <StatusBadge status={order.status} />
        </View>
        <Text style={styles.meta}>{formatDate(order.created_at)}</Text>
        <View style={{ marginTop: 8 }}>
          <OrderTimeline status={order.status} />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>Items</Text>
        {order.order_items.map((i) => (
          <View key={i.id} style={styles.rowBetween}>
            <Text style={styles.itemName} numberOfLines={2}>{i.qty} × {i.name}</Text>
            <Text style={styles.itemPrice}>{formatPrice(i.qty * Number(i.unit_price))}</Text>
          </View>
        ))}
        <View style={[styles.rowBetween, styles.totalRow]}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>{formatPrice(order.total)}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>Delivery</Text>
        <Text style={styles.text}>{order.delivery_address}</Text>
        {!!order.phone && <Text style={styles.meta}>{order.phone}</Text>}
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>Payment</Text>
        <Text style={styles.text}>{paymentLabel(order.payment_method, order.payment_status)}</Text>
      </View>
    </ScrollView>
  );
}

const baseStyles = StyleSheet.create({
  container: { padding: 16, gap: 12, backgroundColor: '#f3f4f6', flexGrow: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  muted: { color: '#6b7280', fontSize: 16 },
  error: { color: '#dc2626', textAlign: 'center' },
  primary: { backgroundColor: '#2563eb', borderRadius: 10, paddingVertical: 12, paddingHorizontal: 18 },
  primaryText: { color: '#fff', fontWeight: '600' },
  secondary: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10, paddingVertical: 12, paddingHorizontal: 18 },
  secondaryText: { color: '#374151', fontWeight: '600' },
  success: { backgroundColor: '#f0fdf4', borderRadius: 14, padding: 16, alignItems: 'center', gap: 6 },
  successTitle: { fontSize: 20, fontWeight: '800', color: '#166534' },
  successText: { color: '#166534', textAlign: 'center' },
  successButtons: { flexDirection: 'row', gap: 10, marginTop: 10, flexWrap: 'wrap', justifyContent: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 16, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  title: { fontSize: 20, fontWeight: '800', color: '#111827' },
  meta: { fontSize: 13, color: '#6b7280' },
  section: { fontSize: 13, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 0.5 },
  text: { fontSize: 15, color: '#111827' },
  itemName: { flex: 1, color: '#374151' },
  itemPrice: { fontWeight: '600', color: '#374151' },
  totalRow: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#e5e7eb', paddingTop: 10, marginTop: 4 },
  totalLabel: { fontSize: 16, fontWeight: '700' },
  totalValue: { fontSize: 18, fontWeight: '800', color: '#2563eb' },
});
