const shared = {
  primary: '#0ea5e9',
  primaryDark: '#0284c7',
  success: '#22c55e',
  warning: '#f59e0b',
  danger: '#ef4444',
  info: '#38bdf8',
  pickerBackground: '#ffffff',
  pickerBorder: '#d1d5db',
  pickerText: '#111827',
};

export const darkTheme = {
  mode: 'dark',
  colors: {
    ...shared,
    background: '#08111f',
    backgroundAlt: '#0b1526',
    surface: '#0f172a',
    surfaceAlt: '#111c31',
    surfaceMuted: '#162235',
    border: '#22324a',
    borderStrong: '#314765',
    text: '#f8fafc',
    textMuted: '#94a3b8',
    textSoft: '#64748b',
    overlay: 'rgba(2, 6, 23, 0.72)',
  },
  nav: {
    headerStyle: {
      backgroundColor: '#0b1526',
    },
    headerTintColor: '#f8fafc',
    headerTitleStyle: {
      fontWeight: '700',
    },
    headerShadowVisible: false,
    contentStyle: {
      backgroundColor: '#08111f',
    },
  },
};

export const lightTheme = {
  mode: 'light',
  colors: {
    ...shared,
    background: '#f8fafc',
    backgroundAlt: '#e2e8f0',
    surface: '#ffffff',
    surfaceAlt: '#f1f5f9',
    surfaceMuted: '#cbd5e1',
    border: '#cbd5e1',
    borderStrong: '#94a3b8',
    text: '#0f172a',
    textMuted: '#475569',
    textSoft: '#64748b',
    overlay: 'rgba(15, 23, 42, 0.24)',
  },
  nav: {
    headerStyle: {
      backgroundColor: '#e2e8f0',
    },
    headerTintColor: '#0f172a',
    headerTitleStyle: {
      fontWeight: '700',
    },
    headerShadowVisible: false,
    contentStyle: {
      backgroundColor: '#f8fafc',
    },
  },
};

const theme = darkTheme;

export default theme;
