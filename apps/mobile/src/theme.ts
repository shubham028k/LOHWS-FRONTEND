export const C = {
  primary: '#1A3263',
  primaryDark: '#14213F',
  accent: '#FFC570',
  secondary: '#547792',
  sand: '#EFD2B0',
  bg: '#FAF3E7',
  card: '#FFFFFF',
  ink: '#14213F',
  muted: '#7A6B55',
  line: '#EADCC6',
  soft: '#FFF4E0',
  success: '#0F8B7A',
  danger: '#CC3340',
  amberText: '#B86E00',
  white: '#FFFFFF',
};

export const S = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const R = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
};

export const shadow = {
  shadowColor: '#1A3263',
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.08,
  shadowRadius: 18,
  elevation: 3,
};

export const font = {
  h1: { fontSize: 30, fontWeight: '800' as const, color: C.ink, letterSpacing: -0.5 },
  h2: { fontSize: 22, fontWeight: '800' as const, color: C.ink, letterSpacing: -0.3 },
  h3: { fontSize: 17, fontWeight: '700' as const, color: C.ink },
  body: { fontSize: 15, color: C.ink, lineHeight: 22 },
  small: { fontSize: 13, color: C.muted, lineHeight: 19 },
  tiny: { fontSize: 11, color: C.muted, letterSpacing: 0.4, textTransform: 'uppercase' as const },
};
