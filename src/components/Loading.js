import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useThemedStyles } from '../theme/ThemeContext';

export default function Loading() {
  const styles = useThemedStyles(baseStyles);
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" />
    </View>
  );
}

const baseStyles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
});
