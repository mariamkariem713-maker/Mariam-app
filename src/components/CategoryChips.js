import React from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { Text } from './Themed';
import { useThemedStyles } from '../theme/ThemeContext';

// Horizontal chips: "All" + one per category. selectedId === null means All.
export default function CategoryChips({ categories, selectedId, onSelect }) {
  const styles = useThemedStyles(baseStyles);
  const chips = [{ id: null, name: 'All' }, ...categories];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={styles.scroll}
    >
      {chips.map((c) => {
        const active = c.id === selectedId;
        return (
          <Pressable
            key={c.id ?? 'all'}
            onPress={() => onSelect(c.id)}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{c.name}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const baseStyles = StyleSheet.create({
  scroll: { flexGrow: 0, backgroundColor: '#fff' },
  row: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#fff',
  },
  chipActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  chipText: { color: '#374151', fontWeight: '600' },
  chipTextActive: { color: '#fff' },
});
