import React from 'react';
import { StyleSheet, View } from 'react-native';
import { statusLabel } from '../lib/format';
import { useTheme } from '../theme/ThemeContext';
import { Text } from './Themed';
import { useThemedStyles } from '../theme/ThemeContext';

// One colour per order status
export const STATUS_COLORS = {
  pending: { bg: '#fef3c7', fg: '#92400e', dot: '#f59e0b' }, // amber
  shipped: { bg: '#dbeafe', fg: '#1e40af', dot: '#3b82f6' }, // blue
  delivered: { bg: '#dcfce7', fg: '#166534', dot: '#22c55e' }, // green
  cancelled: { bg: '#fee2e2', fg: '#991b1b', dot: '#ef4444' }, // red
};

// Same statuses, darker backgrounds for dark mode
const DARK_COLORS = {
  pending: { bg: '#78350f', fg: '#fde68a', dot: '#f59e0b' },
  shipped: { bg: '#1e3a8a', fg: '#bfdbfe', dot: '#60a5fa' },
  delivered: { bg: '#14532d', fg: '#bbf7d0', dot: '#4ade80' },
  cancelled: { bg: '#7f1d1d', fg: '#fecaca', dot: '#f87171' },
};
const DARK_FALLBACK = { bg: '#4b5563', fg: '#e5e7eb', dot: '#9ca3af' };

const FALLBACK = { bg: '#e5e7eb', fg: '#374151', dot: '#9ca3af' };

export default function StatusBadge({ status }) {
  const styles = useThemedStyles(baseStyles);
  const { isDark } = useTheme();
  const c = isDark ? DARK_COLORS[status] ?? DARK_FALLBACK : STATUS_COLORS[status] ?? FALLBACK;
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <View style={[styles.dot, { backgroundColor: c.dot }]} />
      <Text style={[styles.text, { color: c.fg }]}>{statusLabel(status)}</Text>
    </View>
  );
}

const baseStyles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: { fontSize: 12, fontWeight: '700' },
});
