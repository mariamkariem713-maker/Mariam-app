import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Loading from '../../src/components/Loading';
import ProductCard from '../../src/components/ProductCard';
import { useWishlist } from '../../src/context/WishlistContext';
import { Text } from '../../src/components/Themed';
import { useThemedStyles } from '../../src/theme/ThemeContext';

export default function WishlistScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const { items, loading, error, refresh } = useWishlist();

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
    <FlatList
      data={items}
      keyExtractor={(i) => i.product_id}
      numColumns={2}
      style={styles.listBg}
      contentContainerStyle={[styles.list, items.length === 0 && { flexGrow: 1 }]}
      refreshing={loading}
      onRefresh={refresh}
      renderItem={({ item }) => <ProductCard product={item.product} />}
      ListEmptyComponent={
        <View style={styles.center}>
          <Ionicons name="heart-outline" size={64} color="#d1d5db" />
          <Text style={styles.emptyTitle}>No favourites yet</Text>
          <Text style={styles.emptyText}>Tap the heart on a product to save it here.</Text>
          <Pressable style={styles.primary} onPress={() => router.navigate('/')}>
            <Text style={styles.primaryText}>Browse products</Text>
          </Pressable>
        </View>
      }
    />
  );
}

const baseStyles = StyleSheet.create({
  listBg: { backgroundColor: '#f3f4f6' },
  list: { padding: 6 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#374151' },
  emptyText: { color: '#6b7280', textAlign: 'center', marginBottom: 6 },
  error: { color: '#dc2626', textAlign: 'center' },
  primary: { backgroundColor: '#2563eb', borderRadius: 10, paddingVertical: 12, paddingHorizontal: 24 },
  primaryText: { color: '#fff', fontWeight: '600' },
});
