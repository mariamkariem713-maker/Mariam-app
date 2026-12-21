import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Themed';
import { useThemedStyles } from '../theme/ThemeContext';

// Temporary content for tabs whose features come later
export default function ScreenPlaceholder({ title, note }) {
  const styles = useThemedStyles(baseStyles);
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {!!note && <Text style={styles.note}>{note}</Text>}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#fff' },
  title: { fontSize: 22, fontWeight: '700' },
  note: { marginTop: 8, color: '#6b7280', textAlign: 'center' },
});
