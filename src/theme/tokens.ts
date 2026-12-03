// Study Stake design tokens. Every screen and component reads from here;
// no raw colours, sizes or fonts elsewhere.
import { Platform, type TextStyle } from 'react-native';

/** Colours taken from the town: twilight and slate, cream stucco, lamplight, brick, paint. */
export const palette = {
  twilight950: '#1F2634',
  twilight900: '#2A3242',
  twilight850: '#343D4F',
  twilight800: '#424C60',
  mist200: '#CBD0D6',
  cream50: '#F8EEDB',
  gold400: '#EBB772',
  walnut800: '#4A3328',
  walnut950: '#33231B',
  terracotta400: '#E39A7E',
  sage300: '#B0BF9F',
  dustyBlue300: '#A3B9CA',
};

export const color = {
  bg: palette.twilight950,
  surface: palette.twilight900,
  surfaceRaised: palette.twilight850,
  surfaceHigh: palette.twilight800,
  border: 'rgba(248,238,219,0.08)',
  borderStrong: 'rgba(248,238,219,0.18)',
  text: palette.cream50,
  textSecondary: palette.mist200,
  textMuted: 'rgba(203,208,214,0.74)',
  accent: palette.gold400,
  accentText: palette.walnut950,
  accentSoft: 'rgba(235,183,114,0.15)',
  sage: palette.dustyBlue300,
  sageSoft: 'rgba(163,185,202,0.15)',
  success: palette.sage300,
  successSoft: 'rgba(176,191,159,0.15)',
  danger: palette.terracotta400,
  dangerSoft: 'rgba(227,154,126,0.15)',
  overlay: 'rgba(20,24,34,0.8)',
};

/** Controls that sit on top of the 3D world, and the in-game phone. */
export const world = {
  paper: palette.cream50,
  ink: palette.walnut950,
  shell: palette.walnut800,
  scrim: 'rgba(24,26,36,0.42)',
  apps: { lantern: palette.gold400, mist: '#8FA6B8', rose: '#CF8D77', lavender: '#A99DB8', moss: '#A3B094', sand: '#DCC7A0' },
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;
export const motion = { fast: 160, base: 240, slow: 420 } as const;

export const font = {
  display: 'Fraunces_500Medium',
  displaySemi: 'Fraunces_600SemiBold',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
};

const tabular: TextStyle = Platform.OS === 'web' ? {} : { fontVariant: ['tabular-nums'] };

export const type = {
  hero: { fontFamily: font.display, fontSize: 40, lineHeight: 46, letterSpacing: -0.6, color: color.text },
  title: { fontFamily: font.display, fontSize: 28, lineHeight: 34, letterSpacing: -0.3, color: color.text },
  heading: { fontFamily: font.displaySemi, fontSize: 20, lineHeight: 26, color: color.text },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: color.text },
  bodyMedium: { fontFamily: font.medium, fontSize: 16, lineHeight: 24, color: color.text },
  label: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20, color: color.text },
  caption: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: color.textSecondary },
  overline: { fontFamily: font.semibold, fontSize: 11, lineHeight: 14, letterSpacing: 1.2, textTransform: 'uppercase', color: color.textMuted },
  number: { fontFamily: font.display, fontSize: 28, lineHeight: 32, color: color.text, ...tabular },
  timer: { fontFamily: font.display, fontSize: 64, lineHeight: 70, letterSpacing: -1, color: color.text, ...tabular },
} satisfies Record<string, TextStyle>;
