import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { starsFor } from '../lib/stars';
import { useThemedStyles } from '../theme/ThemeContext';

// Read-only stars (supports half stars), e.g. 4.5 -> 4 full + 1 half
export default function StarRating({ rating, size = 16 }) {
  const styles = useThemedStyles(baseStyles);
  return (
    <View style={styles.row}>
      {starsFor(rating).map((kind, i) => (
        <Ionicons
          key={i}
          name={kind === 'full' ? 'star' : kind === 'half' ? 'star-half' : 'star-outline'}
          size={size}
          color={kind === 'empty' ? '#d1d5db' : '#f59e0b'}
        />
      ))}
    </View>
  );
}

const baseStyles = StyleSheet.create({ row: { flexDirection: 'row', gap: 1 } });
