import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemedStyles } from '../theme/ThemeContext';

// Tap a star to choose 1 to 5
export default function StarPicker({ value, onChange, size = 36, disabled }) {
  const styles = useThemedStyles(baseStyles);
  return (
    <View style={styles.row}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} onPress={() => onChange(n)} disabled={disabled} hitSlop={4} accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}>
          <Ionicons name={n <= value ? 'star' : 'star-outline'} size={size} color={n <= value ? '#f59e0b' : '#9ca3af'} />
        </Pressable>
      ))}
    </View>
  );
}

const baseStyles = StyleSheet.create({ row: { flexDirection: 'row', gap: 6 } });
