/**
 * The **design system**: colors, spacing, corner radius, text styles, shadows.
 *
 * Change a value here and the whole app follows. Screens never use raw color
 * codes — they read them from `useTheme().colors`.
 *
 * - Look (light / dark / system) and the **accent color** are chosen by the
 *   user in Settings; `useTheme()` applies both.
 * - GeoNotice look: warm ivory and ink by day, deep graphite and champagne by
 *   night. Few colors, lots of space, a serif for big titles (Fraunces) and a
 *   very readable sans for everything else (Inter) — see {@link FONTS}.
 *
 * @module theme
 * @category Design
 */
import { Platform, useColorScheme, type TextStyle, type ViewStyle } from 'react-native';

import type { AccentColor } from '@/data/types';
import { useAppStore } from '@/store/useAppStore';

/** Light mode — warm ivory paper, ink text. */
const lightColors = {
  /** Behind sheets (also the map placeholder color). */
  background: '#F5F3EE',
  /** Sheets, cards, inputs, tab bar. */
  surface: '#FFFFFF',
  /** Filled areas: segmented control, option groups, icon tiles. */
  surfaceMuted: '#F0EDE6',
  /** Hairlines and card borders. */
  border: '#E6E1D7',
  text: '#16171A',
  textSecondary: '#5D5F66',
  textTertiary: '#94958F',
  primary: '#8F6F35',
  primarySoft: '#F3ECDD',
  /** Text and icons on `primary` (set per accent). */
  onPrimary: '#FFFFFF',
  accent: '#8F6F35',
  accentSoft: '#F3ECDD',
  success: '#3F7A56',
  successSoft: '#E7F1EA',
  warning: '#A1651B',
  warningSoft: '#F8EEDD',
  danger: '#B4393F',
  dangerSoft: '#F8E7E7',
};

/** The list of color names (same in light and dark mode). */
export type ThemeColors = typeof lightColors;

/** Dark mode — deep graphite, champagne light (same names). */
const darkColors: ThemeColors = {
  background: '#0B0C0E',
  surface: '#151619',
  surfaceMuted: '#1E1F23',
  border: '#2A2B30',
  text: '#F2EFE8',
  textSecondary: '#ABA89F',
  textTertiary: '#73716B',
  primary: '#D7BA7D',
  primarySoft: '#2A2418',
  onPrimary: '#16130C',
  accent: '#D7BA7D',
  accentSoft: '#2A2418',
  success: '#7FC39A',
  successSoft: '#18291F',
  warning: '#E2B062',
  warningSoft: '#2F2414',
  danger: '#E98585',
  dangerSoft: '#341A1B',
};

/** One accent in both looks. `on…` = text color on top of it. */
interface Accent {
  light: string;
  dark: string;
  softLight: string;
  softDark: string;
  onLight: string;
  onDark: string;
}

/**
 * Accent colors the user can choose (Settings → Accent color). A small,
 * curated set so every choice still looks calm and premium.
 */
export const ACCENTS: Record<AccentColor, Accent> = {
  champagne: { light: '#8F6F35', dark: '#D7BA7D', softLight: '#F3ECDD', softDark: '#2A2418', onLight: '#FFFFFF', onDark: '#16130C' },
  graphite: { light: '#1D1F24', dark: '#ECE8DF', softLight: '#ECEAE5', softDark: '#26272B', onLight: '#FFFFFF', onDark: '#111214' },
  sage: { light: '#4E6B57', dark: '#A3C2A9', softLight: '#E8EFE9', softDark: '#1C2820', onLight: '#FFFFFF', onDark: '#0F1711' },
  bordeaux: { light: '#7A2F3B', dark: '#DC98A3', softLight: '#F4E6E8', softDark: '#2E1A1E', onLight: '#FFFFFF', onDark: '#1C0E11' },
  navy: { light: '#2B3D63', dark: '#9DB2DE', softLight: '#E6EAF3', softDark: '#1A2133', onLight: '#FFFFFF', onDark: '#0E1320' },
};

/** Spacing scale in points. Use these instead of random numbers. */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 40,
  /** Left/right padding of every screen. */
  screen: 22,
  /** Vertical gap between sections of a screen. */
  section: 24,
};

/** Corner radius scale. */
export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  /** Top corners of a bottom sheet. */
  sheet: 30,
  pill: 999,
};

/**
 * Font families (loaded in `src/app/_layout.tsx`).
 * Inter = text (very readable), Fraunces = big titles (the "premium" touch).
 * On Android every weight is its own family, so {@link fontFor} picks it.
 */
export const FONTS = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  display: 'Fraunces_600SemiBold',
  displayRegular: 'Fraunces_400Regular',
} as const;

/** Inter family for a font weight ('400' … '800'). */
export function fontFor(weight: TextStyle['fontWeight']): string {
  const value = String(weight ?? '400');
  if (value === 'bold' || Number(value) >= 700) return FONTS.bold;
  if (Number(value) >= 600) return FONTS.semibold;
  if (Number(value) >= 500) return FONTS.medium;
  return FONTS.regular;
}

/** Text styles. Use them through `<AppText variant="…">`. */
export const typography = {
  /** Big screen title ("My zones", "Kalenić market") — serif. */
  display: { fontSize: 32, lineHeight: 38, fontFamily: FONTS.display, letterSpacing: -0.3 },
  /** Section and card titles — serif. */
  title: { fontSize: 22, lineHeight: 28, fontFamily: FONTS.display, letterSpacing: -0.1 },
  /** List item titles. */
  headline: { fontSize: 16, lineHeight: 22, fontFamily: FONTS.semibold },
  /** Normal text. */
  body: { fontSize: 15.5, lineHeight: 23, fontFamily: FONTS.regular },
  /** Small secondary text. */
  caption: { fontSize: 13, lineHeight: 18, fontFamily: FONTS.regular },
  /** Small uppercase labels ("YOUR SPACE"). */
  overline: { fontSize: 11.5, lineHeight: 16, fontFamily: FONTS.semibold, letterSpacing: 1.4, textTransform: 'uppercase' },
  /** Button labels. */
  button: { fontSize: 15.5, lineHeight: 20, fontFamily: FONTS.semibold, letterSpacing: 0.1 },
} satisfies Record<string, TextStyle>;

/** Names of the text styles above. */
export type TypographyVariant = keyof typeof typography;

/** Soft shadow for floating elements over the map. */
const floatingShadow: ViewStyle = Platform.select({
  ios: { shadowColor: '#1A160E', shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 6 } },
  default: { elevation: 6 },
});

/** Very soft shadow for sheets. */
const sheetShadow: ViewStyle = Platform.select({
  ios: { shadowColor: '#1A160E', shadowOpacity: 0.07, shadowRadius: 24, shadowOffset: { width: 0, height: -4 } },
  default: { elevation: 10 },
});

/**
 * Returns the colors for the current look and accent, plus shadows.
 *
 * @example
 * ```tsx
 * const { colors } = useTheme();
 * <View style={{ backgroundColor: colors.surface }} />
 * ```
 */
export function useTheme() {
  const themeMode = useAppStore((state) => state.settings.themeMode);
  const accentColor = useAppStore((state) => state.settings.accentColor);
  const systemScheme = useColorScheme();
  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';

  const accent = ACCENTS[accentColor] ?? ACCENTS.champagne;
  const base = isDark ? darkColors : lightColors;
  const colors: ThemeColors = {
    ...base,
    primary: isDark ? accent.dark : accent.light,
    primarySoft: isDark ? accent.softDark : accent.softLight,
    onPrimary: isDark ? accent.onDark : accent.onLight,
  };

  return {
    colors,
    isDark,
    shadows: { card: {} as ViewStyle, floating: floatingShadow, sheet: sheetShadow },
  };
}
