import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { darkTheme, lightTheme } from '../theme';

const THEME_STORAGE_KEY = '@wara/themeMode';

const ThemeContext = createContext({
  theme: darkTheme,
  themeMode: 'dark',
  toggleTheme: async () => {},
});

export function ThemeProvider({ children }) {
  const [themeMode, setThemeMode] = useState('dark');

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const stored = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (stored === 'light' || stored === 'dark') {
          setThemeMode(stored);
        }
      } catch (error) {
        console.error('Failed to load theme mode:', error);
      }
    };

    loadTheme();
  }, []);

  const toggleTheme = async () => {
    const nextMode = themeMode === 'dark' ? 'light' : 'dark';
    setThemeMode(nextMode);
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, nextMode);
    } catch (error) {
      console.error('Failed to save theme mode:', error);
    }
  };

  const theme = themeMode === 'light' ? lightTheme : darkTheme;

  const value = useMemo(
    () => ({
      theme,
      themeMode,
      toggleTheme,
    }),
    [theme, themeMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useAppTheme = () => useContext(ThemeContext);
