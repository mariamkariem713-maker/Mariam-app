import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TextInput } from './Themed';
import { useThemedStyles } from '../theme/ThemeContext';

export default function SearchBar({ value, onChangeText, onClear, placeholder = 'Search products' }) {
  const styles = useThemedStyles(baseStyles);
  return (
    <View style={styles.wrap}>
      <Ionicons name="search" size={20} color="#9ca3af" />
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9ca3af"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="never"
      />
      {value.length > 0 && (
        <Pressable onPress={onClear} hitSlop={10}>
          <Ionicons name="close-circle" size={20} color="#9ca3af" />
        </Pressable>
      )}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    marginHorizontal: 12,
    marginTop: 10,
    paddingHorizontal: 12,
    height: 44,
  },
  input: { flex: 1, fontSize: 16, color: '#111827', paddingVertical: 0 },
});
