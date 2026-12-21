import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { palette, toDarkStyles } from './colors';

const STORAGE_KEY = 'theme-preference';
const PREFERENCES = ['system', 'light', 'dark'];

const ThemeContext = createContext({
  preference: 'system',
  setPreference: () => {},
  isDark: false,
  colors: palette.light,
});

// Keeps the chosen theme ('system' | 'light' | 'dark') and saves it with AsyncStorage,
// so it is still there the next time the app opens.
export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme(); // what the phone itself is set to
  const [preference, setPreferenceState] = useState('system');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (mounted && PREFERENCES.includes(saved)) setPreferenceState(saved);
      } catch {
        // no saved theme: follow the phone
      }
      if (mounted) setReady(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const setPreference = useCallback(async (value) => {
    if (!PREFERENCES.includes(value)) return;
    setPreferenceState(value);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, value);
    } catch {
      // the theme still changes for now, it just will not be remembered
    }
  }, []);

  const isDark = preference === 'system' ? systemScheme === 'dark' : preference === 'dark';

  const value = useMemo(
    () => ({ preference, setPreference, isDark, colors: isDark ? palette.dark : palette.light }),
    [preference, setPreference, isDark]
  );

  // Wait for the saved choice, so the app does not flash the wrong theme at start
  if (!ready) return null;

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

// Screens keep their normal light StyleSheet. In dark mode this returns the same styles
// with every colour swapped for its dark twin.
export function useThemedStyles(lightStyles) {
  const { isDark } = useTheme();
  return useMemo(() => (isDark ? StyleSheet.create(toDarkStyles(lightStyles)) : lightStyles), [isDark, lightStyles]);
}
