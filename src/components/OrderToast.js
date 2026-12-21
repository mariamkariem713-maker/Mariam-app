import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { STATUS_COLORS } from './StatusBadge';
import { shortOrderId, statusLabel } from '../lib/format';
import { Text } from './Themed';
import { useThemedStyles } from '../theme/ThemeContext';

const SHOW_MS = 5000;

// A banner that slides down from the top: "Order #ABC12345 is now Shipped"
export default function OrderToast({ toast, onDone }) {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const slide = useRef(new Animated.Value(-160)).current;
  const color = STATUS_COLORS[toast.status]?.dot ?? '#2563eb';

  // Keep the newest onDone without restarting the animation/timer when the parent re-renders
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });

  useEffect(() => {
    Animated.spring(slide, { toValue: 0, useNativeDriver: true, bounciness: 6 }).start();
    const timer = setTimeout(() => {
      Animated.timing(slide, { toValue: -160, duration: 250, useNativeDriver: true }).start(() => doneRef.current());
    }, SHOW_MS);
    return () => clearTimeout(timer);
  }, [slide]);

  const open = () => {
    doneRef.current();
    router.push(`/orders/${toast.orderId}`);
  };

  return (
    <Animated.View style={[styles.wrap, { top: insets.top + 8, transform: [{ translateY: slide }] }]} pointerEvents="box-none">
      <Pressable style={styles.card} onPress={open}>
        <View style={[styles.stripe, { backgroundColor: color }]} />
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Order update</Text>
          <Text style={styles.text}>
            {shortOrderId(toast.orderId)} is now <Text style={[styles.status, { color }]}>{statusLabel(toast.status)}</Text>
          </Text>
        </View>
        <Text style={styles.view}>View</Text>
      </Pressable>
    </Animated.View>
  );
}

const baseStyles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, zIndex: 1000, elevation: 10 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#111827', borderRadius: 14, paddingVertical: 12, paddingRight: 16, overflow: 'hidden', elevation: 8 },
  stripe: { width: 6, alignSelf: 'stretch' },
  title: { color: '#9ca3af', fontSize: 12, fontWeight: '600' },
  text: { color: '#fff', fontSize: 15, fontWeight: '600' },
  status: { fontWeight: '800' },
  view: { color: '#93c5fd', fontWeight: '700' },
});
