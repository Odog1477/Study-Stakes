// Study Stake design tokens. Every screen and component reads from here;
// no raw colours, sizes or fonts elsewhere.
import { Platform, type TextStyle } from 'react-native';

/** "Blue hour": cool dusk surfaces, with lantern light for anything you can act on. */
export const palette = {
  dusk950: '#1E2138',
  dusk900: '#282C48',
  dusk850: '#313657',
  dusk800: '#3C4270',
  mist400: '#9DB8D9',
  mist200: '#C3C7E4',
  cream50: '#FFF7EA',
  lantern400: '#FFC27A',
  coral400: '#F2958C',
  moss400: '#9CCBA6',
  ink900: '#2F2C4A',
};

export const color = {
  bg: palette.dusk950,
  surface: palette.dusk900,
  surfaceRaised: palette.dusk850,
  surfaceHigh: palette.dusk800,
  border: 'rgba(255,247,234,0.08)',
  borderStrong: 'rgba(255,247,234,0.18)',
  text: palette.cream50,
  textSecondary: palette.mist200,
  textMuted: 'rgba(195,199,228,0.72)',
  accent: palette.lantern400,
  accentText: '#3A2410',
  accentSoft: 'rgba(255,194,122,0.15)',
  sage: palette.mist400,
  sageSoft: 'rgba(157,184,217,0.15)',
  success: palette.moss400,
  successSoft: 'rgba(156,203,166,0.15)',
  danger: palette.coral400,
  dangerSoft: 'rgba(242,149,140,0.15)',
  overlay: 'rgba(18,19,36,0.8)',
};

/** Controls that sit on top of the 3D world, and the in-game phone. */
export const world = {
  paper: palette.cream50,
  ink: palette.ink900,
  shell: '#C9BDF2',
  scrim: 'rgba(24,24,48,0.5)',
  apps: { lantern: '#FFC27A', mist: '#A9C6E8', rose: '#F2B3B5', lavender: '#CDBEF0', moss: '#A9D3AC', sand: '#EBD6B4' },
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
