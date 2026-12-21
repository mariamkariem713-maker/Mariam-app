import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import StarRating from './StarRating';
import WishlistButton from './WishlistButton';
import { formatPrice } from '../lib/format';
import { Text } from './Themed';
import { useThemedStyles } from '../theme/ThemeContext';

// Half-width cell, so an odd last item does not stretch across the row
export default function ProductCard({ product }) {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();

  return (
    <View style={styles.cell}>
      <Pressable
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
        onPress={() => router.push(`/product/${product.id}`)}
      >
        <View>
          {product.image_url ? (
            <Image source={{ uri: product.image_url }} style={styles.image} resizeMode="cover" />
          ) : (
            <View style={[styles.image, styles.noImage]}>
              <Text style={styles.noImageText}>No image</Text>
            </View>
          )}
          <WishlistButton product={product} style={styles.heart} />
        </View>
        <View style={styles.body}>
          {!!product.categories?.name && <Text style={styles.category}>{product.categories.name}</Text>}
          <Text style={styles.name} numberOfLines={2}>
            {product.name}
          </Text>
          {product.rating?.count > 0 && (
            <View style={styles.ratingRow}>
              <StarRating rating={product.rating.avg} size={13} />
              <Text style={styles.ratingText}>{product.rating.avg.toFixed(1)} ({product.rating.count})</Text>
            </View>
          )}
          <Text style={styles.price}>{formatPrice(product.price)}</Text>
        </View>
      </Pressable>
    </View>
  );
}

const baseStyles = StyleSheet.create({
  cell: { width: '50%', padding: 6 },
  card: { backgroundColor: '#fff', borderRadius: 14, overflow: 'hidden', elevation: 2 },
  pressed: { opacity: 0.85 },
  heart: { position: 'absolute', top: 8, right: 8 },
  image: { width: '100%', aspectRatio: 1, backgroundColor: '#e5e7eb' },
  noImage: { alignItems: 'center', justifyContent: 'center' },
  noImageText: { color: '#9ca3af' },
  body: { padding: 10, gap: 2 },
  category: { fontSize: 11, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 0.4 },
  name: { fontSize: 15, fontWeight: '600', color: '#111827', minHeight: 40 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  ratingText: { fontSize: 12, color: '#6b7280' },
  price: { fontSize: 16, fontWeight: '700', color: '#2563eb', marginTop: 2 },
});
