import React from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { SORT_OPTIONS } from '../lib/catalog';
import { Text } from './Themed';
import { useThemedStyles } from '../theme/ThemeContext';

export default function SortPills({ selectedKey, onSelect }) {
  const styles = useThemedStyles(baseStyles);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={styles.scroll}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.label}>Sort:</Text>
      {SORT_OPTIONS.map((o) => {
        const active = o.key === selectedKey;
        return (
          <Pressable key={o.key} onPress={() => onSelect(o.key)} style={[styles.pill, active && styles.pillActive]}>
            <Text style={[styles.pillText, active && styles.pillTextActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const baseStyles = StyleSheet.create({
  scroll: { flexGrow: 0, backgroundColor: '#fff', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#e5e7eb' },
  row: { paddingHorizontal: 12, paddingBottom: 10, gap: 8, alignItems: 'center' },
  label: { color: '#6b7280', fontWeight: '600' },
  pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: '#f3f4f6' },
  pillActive: { backgroundColor: '#dbeafe' },
  pillText: { color: '#374151', fontSize: 13, fontWeight: '600' },
  pillTextActive: { color: '#1d4ed8' },
});
