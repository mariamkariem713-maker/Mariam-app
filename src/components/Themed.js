import React from 'react';
import { Text as RNText, TextInput as RNTextInput } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

// Same as React Native's Text / TextInput, but text that has no colour of its own
// is light in dark mode (otherwise it would be black on a dark background).

export const Text = React.forwardRef(function Text({ style, ...props }, ref) {
  const { isDark, colors } = useTheme();
  return <RNText ref={ref} style={isDark ? [{ color: colors.text }, style] : style} {...props} />;
});

export const TextInput = React.forwardRef(function TextInput({ style, placeholderTextColor, ...props }, ref) {
  const { isDark, colors } = useTheme();
  return (
    <RNTextInput
      ref={ref}
      style={isDark ? [{ color: colors.text }, style] : style}
      placeholderTextColor={placeholderTextColor ?? (isDark ? colors.placeholder : undefined)}
      {...props}
    />
  );
});
