import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { STATUS_COLORS } from './StatusBadge';
import { statusLabel } from '../lib/format';
import { Text } from './Themed';
import { useTheme, useThemedStyles } from '../theme/ThemeContext';

const STEPS = ['pending', 'shipped', 'delivered'];

// Shows the journey pending -> shipped -> delivered and where the order is now
export default function OrderTimeline({ status }) {
  const styles = useThemedStyles(baseStyles);
  const { isDark, colors } = useTheme();
  if (status === 'cancelled') {
    return (
      <View style={styles.cancelled}>
        <Ionicons name="close-circle" size={22} color={STATUS_COLORS.cancelled.dot} />
        <Text style={styles.cancelledText}>This order was cancelled.</Text>
      </View>
    );
  }

  const current = Math.max(0, STEPS.indexOf(status));

  return (
    <View style={styles.row}>
      {STEPS.map((step, i) => {
        const done = i <= current;
        const color = done ? STATUS_COLORS[status]?.dot ?? '#2563eb' : isDark ? '#6b7280' : '#d1d5db';
        return (
          <React.Fragment key={step}>
            {i > 0 && <View style={[styles.line, { backgroundColor: i <= current ? color : isDark ? '#4b5563' : '#e5e7eb' }]} />}
            <View style={styles.step}>
              <View style={[styles.circle, { backgroundColor: done ? color : colors.surface, borderColor: color }]}>
                {done && <Ionicons name="checkmark" size={14} color="#fff" />}
              </View>
              <Text style={[styles.label, done && styles.labelDone]}>{statusLabel(step)}</Text>
            </View>
          </React.Fragment>
        );
      })}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 4 },
  step: { alignItems: 'center', width: 70, gap: 6 },
  circle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  line: { flex: 1, height: 3, marginTop: 10, borderRadius: 2 },
  label: { fontSize: 12, color: '#9ca3af', fontWeight: '600' },
  labelDone: { color: '#111827' },
  cancelled: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cancelledText: { color: '#991b1b', fontWeight: '600' },
});
