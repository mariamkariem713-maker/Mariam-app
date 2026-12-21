import { Alert, FlatList, Image, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Loading from '../../src/components/Loading';
import { useCart } from '../../src/context/CartContext';
import { formatPrice } from '../../src/lib/format';
import { Text } from '../../src/components/Themed';
import { useNetwork } from '../../src/context/NetworkContext';
import { useTheme, useThemedStyles } from '../../src/theme/ThemeContext';

export default function CartScreen() {
  const styles = useThemedStyles(baseStyles);
  const { colors } = useTheme();
  const { isOffline } = useNetwork();
  const router = useRouter();
  const { items, loading, error, subtotal, totalItems, refresh, updateQty, removeItem, clearCart } = useCart();

  const report = (result) => {
    if (result && result.ok === false && result.message) Alert.alert('Cart', result.message);
  };

  const confirmClear = () =>
    Alert.alert('Clear cart', 'Remove all items from your cart?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: async () => report(await clearCart()) },
    ]);

  if (loading && items.length === 0) return <Loading />;

  if (error && items.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error}</Text>
        <Pressable style={styles.primary} onPress={refresh}>
          <Text style={styles.primaryText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(i) => i.product_id}
        contentContainerStyle={[styles.list, items.length === 0 && { flexGrow: 1 }]}
        refreshing={loading}
        onRefresh={refresh}
        ListEmptyComponent={
          <View style={styles.center}>
            <Ionicons name="cart-outline" size={64} color="#d1d5db" />
            <Text style={styles.emptyTitle}>Your cart is empty</Text>
            <Pressable style={styles.primary} onPress={() => router.navigate('/')}>
              <Text style={styles.primaryText}>Browse products</Text>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => {
          const { product, qty } = item;
          const atMax = qty >= (product.stock ?? Infinity);
          return (
            <View style={styles.row}>
              <Pressable onPress={() => router.push(`/product/${product.id}`)}>
                {product.image_url ? (
                  <Image source={{ uri: product.image_url }} style={styles.image} />
                ) : (
                  <View style={[styles.image, styles.noImage]} />
                )}
              </Pressable>

              <View style={styles.info}>
                <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
                <Text style={styles.unit}>{formatPrice(product.price)} each</Text>

                <View style={styles.stepper}>
                  <Pressable
                    style={[styles.stepBtn, qty <= 1 && styles.stepOff]}
                    disabled={qty <= 1}
                    onPress={async () => report(await updateQty(item.product_id, qty - 1))}
                  >
                    <Ionicons name="remove" size={18} color={colors.text} />
                  </Pressable>
                  <Text style={styles.qty}>{qty}</Text>
                  <Pressable
                    style={[styles.stepBtn, atMax && styles.stepOff]}
                    disabled={atMax}
                    onPress={async () => report(await updateQty(item.product_id, qty + 1))}
                  >
                    <Ionicons name="add" size={18} color={colors.text} />
                  </Pressable>
                  {atMax && <Text style={styles.max}>Max</Text>}
                </View>
              </View>

              <View style={styles.right}>
                <Pressable hitSlop={10} onPress={async () => report(await removeItem(item.product_id))}>
                  <Ionicons name="trash-outline" size={22} color="#dc2626" />
                </Pressable>
                <Text style={styles.lineTotal}>{formatPrice(qty * Number(product.price))}</Text>
              </View>
            </View>
          );
        }}
      />

      {items.length > 0 && (
        <View style={styles.footer}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total ({totalItems} {totalItems === 1 ? 'item' : 'items'})</Text>
            <Text style={styles.totalValue}>{formatPrice(subtotal)}</Text>
          </View>
          <Pressable
            style={[styles.checkout, isOffline && styles.checkoutOff]}
            onPress={() => router.push('/checkout')}
            disabled={isOffline}
          >
            <Text style={styles.checkoutText}>{isOffline ? 'Offline: checkout unavailable' : 'Checkout'}</Text>
          </Pressable>
          <Pressable onPress={confirmClear}>
            <Text style={styles.clear}>Clear cart</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12, backgroundColor: '#f3f4f6' },
  list: { padding: 12, gap: 10 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#374151' },
  error: { color: '#dc2626', textAlign: 'center' },
  primary: { backgroundColor: '#2563eb', borderRadius: 10, paddingVertical: 12, paddingHorizontal: 24 },
  primaryText: { color: '#fff', fontWeight: '600' },
  row: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 14, padding: 10, gap: 12, elevation: 1 },
  image: { width: 80, height: 80, borderRadius: 10, backgroundColor: '#e5e7eb' },
  noImage: { alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: '600', color: '#111827' },
  unit: { fontSize: 13, color: '#6b7280' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  stepBtn: { width: 30, height: 30, borderRadius: 8, backgroundColor: '#f3f4f6', alignItems: 'center', justifyContent: 'center' },
  stepOff: { opacity: 0.35 },
  qty: { minWidth: 20, textAlign: 'center', fontSize: 16, fontWeight: '700' },
  max: { fontSize: 12, color: '#92400e' },
  right: { alignItems: 'flex-end', justifyContent: 'space-between' },
  lineTotal: { fontSize: 16, fontWeight: '700', color: '#2563eb' },
  footer: { backgroundColor: '#fff', padding: 16, gap: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#e5e7eb', alignItems: 'center' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch' },
  totalLabel: { fontSize: 16, color: '#374151' },
  totalValue: { fontSize: 20, fontWeight: '800', color: '#111827' },
  checkout: { backgroundColor: '#2563eb', borderRadius: 12, paddingVertical: 14, alignSelf: 'stretch', alignItems: 'center' },
  checkoutOff: { backgroundColor: '#9ca3af' },
  checkoutText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  clear: { color: '#dc2626', fontWeight: '600' },
});
