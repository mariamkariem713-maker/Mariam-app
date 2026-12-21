import React from 'react';
import { Alert, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useWishlist } from '../context/WishlistContext';
import { useThemedStyles } from '../theme/ThemeContext';

// Heart icon: tap to save, tap again to remove. The icon changes instantly.
export default function WishlistButton({ product, size = 22, style }) {
  const styles = useThemedStyles(baseStyles);
  const { isWished, toggle } = useWishlist();
  const wished = isWished(product.id);

  const onPress = async () => {
    const result = await toggle(product);
    if (!result.ok) Alert.alert('Wishlist', `${result.message}\n\nYour change was undone.`);
  };

  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={[styles.button, style]}
      accessibilityRole="button"
      accessibilityLabel={wished ? 'Remove from wishlist' : 'Add to wishlist'}
    >
      <Ionicons name={wished ? 'heart' : 'heart-outline'} size={size} color={wished ? '#ef4444' : '#6b7280'} />
    </Pressable>
  );
}

const baseStyles = StyleSheet.create({
  button: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center', elevation: 2 },
});
