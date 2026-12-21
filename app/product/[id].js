import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Loading from '../../src/components/Loading';
import ReviewsSection from '../../src/components/ReviewsSection';
import WishlistButton from '../../src/components/WishlistButton';
import { useCart } from '../../src/context/CartContext';
import { fetchProduct } from '../../src/lib/catalog';
import { formatPrice } from '../../src/lib/format';
import { Text } from '../../src/components/Themed';
import { useThemedStyles } from '../../src/theme/ThemeContext';

export default function ProductDetailsScreen() {
  const styles = useThemedStyles(baseStyles);
  const params = useLocalSearchParams();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { items, addItem } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [page, setPage] = useState(0); // current gallery image (for the dots)
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    setNotFound(false);
    try {
      setProduct(await fetchProduct(id));
    } catch (e) {
      if (e?.notFound) setNotFound(true);
      else setError(e?.message ?? 'Could not load this product.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const onAdd = async () => {
    setAdding(true);
    const result = await addItem(product, 1);
    setAdding(false);

    if (result.ok) {
      Alert.alert('Added to cart', `${product.name} is in your cart (quantity ${result.qty}).`, [
        { text: 'Keep shopping', style: 'cancel' },
        { text: 'View cart', onPress: () => router.navigate('/cart') },
      ]);
    } else if (result.reason === 'stock') {
      Alert.alert('Not enough stock', `Only ${result.stock} in stock, and you already have ${result.current} in your cart.`);
    } else if (result.reason === 'out_of_stock') {
      Alert.alert('Out of stock', 'This product is not available right now.');
    } else {
      Alert.alert('Could not add to cart', result.message ?? 'Please try again.');
    }
  };

  if (loading) return <Loading />;

  if (notFound || error || !product) {
    return (
      <View style={styles.center}>
        <Text style={notFound ? styles.muted : styles.error}>{notFound ? 'Product not found.' : error}</Text>
        {!notFound && (
          <Pressable style={styles.retry} onPress={load}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        )}
      </View>
    );
  }

  // Gallery = main picture first, then the extra ones (no duplicates, no empty values)
  const images = [...new Set([product.image_url, ...(product.gallery_urls ?? [])].filter(Boolean))];
  const stock = product.stock ?? 0;
  const soldOut = stock <= 0;
  const inCart = items.find((i) => i.product_id === product.id)?.qty ?? 0;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {/* Swipeable gallery */}
        {images.length > 0 ? (
          <View>
            <FlatList
              data={images}
              keyExtractor={(uri, i) => `${i}-${uri}`}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
              renderItem={({ item }) => (
                <Image source={{ uri: item }} style={[styles.galleryImage, { width, height: width }]} resizeMode="cover" />
              )}
            />
            {images.length > 1 && (
              <View style={styles.dots}>
                {images.map((_, i) => (
                  <View key={i} style={[styles.dot, i === page && styles.dotActive]} />
                ))}
              </View>
            )}
          </View>
        ) : (
          <View style={[styles.noImage, { width, height: width }]}>
            <Text style={styles.muted}>No image</Text>
          </View>
        )}

        {/* Info */}
        <View style={styles.info}>
          {!!product.categories?.name && <Text style={styles.category}>{product.categories.name}</Text>}
          <View style={styles.titleRow}>
            <Text style={[styles.name, { flex: 1 }]}>{product.name}</Text>
            <WishlistButton product={product} size={26} style={styles.heartBtn} />
          </View>
          <Text style={styles.price}>{formatPrice(product.price)}</Text>

          <View style={[styles.badge, soldOut ? styles.badgeOut : stock <= 5 ? styles.badgeLow : styles.badgeOk]}>
            <Text style={[styles.badgeText, soldOut ? styles.badgeTextOut : stock <= 5 ? styles.badgeTextLow : styles.badgeTextOk]}>
              {soldOut ? 'Out of stock' : stock <= 5 ? `Only ${stock} left` : `In stock (${stock})`}
            </Text>
          </View>

          {inCart > 0 && <Text style={styles.inCart}>In your cart: {inCart}</Text>}

          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.description}>{product.description || 'No description available.'}</Text>
        </View>

        <ReviewsSection productId={product.id} />
      </ScrollView>

      {/* Fixed bottom bar */}
      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <Pressable
          style={[styles.addButton, (soldOut || adding) && styles.addButtonOff]}
          onPress={onAdd}
          disabled={soldOut || adding}
        >
          {adding ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.addText}>{soldOut ? 'Out of stock' : 'Add to Cart'}</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const baseStyles = StyleSheet.create({
  galleryImage: { backgroundColor: '#e5e7eb' },
  container: { flex: 1, backgroundColor: '#fff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12, backgroundColor: '#fff' },
  muted: { color: '#6b7280', fontSize: 16 },
  error: { color: '#dc2626', textAlign: 'center' },
  retry: { backgroundColor: '#2563eb', borderRadius: 10, paddingVertical: 12, paddingHorizontal: 24 },
  retryText: { color: '#fff', fontWeight: '600' },
  noImage: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#e5e7eb' },
  dots: { position: 'absolute', bottom: 12, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.6)' },
  dotActive: { backgroundColor: '#2563eb' },
  info: { padding: 20, gap: 6 },
  category: { fontSize: 12, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 0.5 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heartBtn: { backgroundColor: '#f3f4f6' },
  name: { fontSize: 24, fontWeight: '700', color: '#111827' },
  price: { fontSize: 22, fontWeight: '700', color: '#2563eb', marginTop: 2 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, marginTop: 8 },
  badgeOk: { backgroundColor: '#dcfce7' },
  badgeLow: { backgroundColor: '#fef3c7' },
  badgeOut: { backgroundColor: '#fee2e2' },
  badgeText: { fontSize: 13, fontWeight: '600' },
  badgeTextOk: { color: '#166534' },
  badgeTextLow: { color: '#92400e' },
  badgeTextOut: { color: '#991b1b' },
  inCart: { color: '#2563eb', fontWeight: '600', marginTop: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginTop: 18 },
  description: { fontSize: 15, color: '#374151', lineHeight: 22 },
  bar: { paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#e5e7eb', backgroundColor: '#fff' },
  addButton: { backgroundColor: '#2563eb', borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  addButtonOff: { backgroundColor: '#9ca3af' },
  addText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
