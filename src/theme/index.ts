/**
 * The **design system**: colors, spacing, corner radius, text styles, shadows.
 *
 * Change a value here and the whole app follows. Screens never use raw color
 * codes — they read them from `useTheme().colors`.
 *
 * - Look (light / dark / system) is chosen by the user in Settings; `useTheme()` applies it.
 * - GeoNotice look: black on white by day, white on black by night. No brand
 *   color, lots of space, a serif for big titles (Fraunces) and a very readable
 *   sans for everything else (Inter) — see {@link FONTS}.
 *
 * @module theme
 * @category Design
 */
import {
  Platform,
  useColorScheme,
  type TextStyle,
  type ViewStyle,
} from "react-native";

import { useAppStore } from "@/store/useAppStore";

/**
 * Light mode — pure white, black ink. No tinted background, no brand color:
 * the content is the design. Color appears only where it means something
 * (green = all good, amber = attention, red = delete / error).
 */
const lightColors = {
  /** Screens, and behind sheets. Plain white. */
  background: "#FFFFFF",
  /** Sheets, cards, inputs, tab bar — the same white; cards are drawn with hairlines. */
  surface: "#FFFFFF",
  /** Quiet filled areas: segmented control, icon tiles, info boxes. */
  surfaceMuted: "#F4F4F5",
  /** Hairlines and card borders. */
  border: "#E4E4E7",
  text: "#111113",
  textSecondary: "#5F6168",
  textTertiary: "#9A9CA3",
  /** Main buttons, selected states, links — black. */
  primary: "#111113",
  primarySoft: "#F1F1F2",
  /** Text and icons on `primary`. */
  onPrimary: "#FFFFFF",
  accent: "#111113",
  accentSoft: "#F1F1F2",
  success: "#2F7D4F",
  successSoft: "#EAF4EE",
  warning: "#A86400",
  warningSoft: "#FBF1E1",
  danger: "#C0362C",
  dangerSoft: "#FBEAE8",
};

/** The list of color names (same in light and dark mode). */
export type ThemeColors = typeof lightColors;

/** Dark mode — pure black, white ink (same names). */
const darkColors: ThemeColors = {
  background: "#000000",
  surface: "#000000",
  surfaceMuted: "#1A1A1D",
  border: "#2A2A2E",
  text: "#F5F5F7",
  textSecondary: "#A1A1AA",
  textTertiary: "#6E6E76",
  primary: "#F5F5F7",
  primarySoft: "#1F1F23",
  onPrimary: "#000000",
  accent: "#F5F5F7",
  accentSoft: "#1F1F23",
  success: "#5FBF85",
  successSoft: "#122218",
  warning: "#E5A54B",
  warningSoft: "#2A1F0F",
  danger: "#F07A70",
  dangerSoft: "#2E1513",
};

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
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
  display: "Fraunces_600SemiBold",
  displayRegular: "Fraunces_400Regular",
} as const;

/** Inter family for a font weight ('400' … '800'). */
export function fontFor(weight: TextStyle["fontWeight"]): string {
  const value = String(weight ?? "400");
  if (value === "bold" || Number(value) >= 700) return FONTS.bold;
  if (Number(value) >= 600) return FONTS.semibold;
  if (Number(value) >= 500) return FONTS.medium;
  return FONTS.regular;
}

/** Text styles. Use them through `<AppText variant="…">`. */
export const typography = {
  /** Big screen title ("My zones", "Kalenić market") — serif. */
  display: {
    fontSize: 32,
    lineHeight: 38,
    fontFamily: FONTS.display,
    letterSpacing: -0.3,
  },
  /** Section and card titles — serif. */
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontFamily: FONTS.display,
    letterSpacing: -0.1,
  },
  /** List item titles. */
  headline: { fontSize: 16, lineHeight: 22, fontFamily: FONTS.semibold },
  /** Normal text. */
  body: { fontSize: 15.5, lineHeight: 23, fontFamily: FONTS.regular },
  /** Small secondary text. */
  caption: { fontSize: 13, lineHeight: 18, fontFamily: FONTS.regular },
  /** Small uppercase labels ("YOUR SPACE"). */
  overline: {
    fontSize: 11.5,
    lineHeight: 16,
    fontFamily: FONTS.semibold,
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  /** Button labels. */
  button: {
    fontSize: 15.5,
    lineHeight: 20,
    fontFamily: FONTS.semibold,
    letterSpacing: 0.1,
  },
} satisfies Record<string, TextStyle>;

/** Names of the text styles above. */
export type TypographyVariant = keyof typeof typography;

/** Soft shadow for floating elements over the map. */
const floatingShadow: ViewStyle = Platform.select({
  ios: {
    shadowColor: "#000000",
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
  },
  default: { elevation: 6 },
});

/** Very soft shadow for sheets. */
const sheetShadow: ViewStyle = Platform.select({
  ios: {
    shadowColor: "#000000",
    shadowOpacity: 0.07,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -4 },
  },
  default: { elevation: 10 },
});

/**
 * Returns the colors for the current look, plus shadows.
 *
 * @example
 * ```tsx
 * const { colors } = useTheme();
 * <View style={{ backgroundColor: colors.surface }} />
 * ```
 */
export function useTheme() {
  const themeMode = useAppStore((state) => state.settings.themeMode);
  const systemScheme = useColorScheme();
  const isDark =
    themeMode === "system" ? systemScheme === "dark" : themeMode === "dark";

  // Black on white (light) / white on black (dark).
  const colors: ThemeColors = isDark ? darkColors : lightColors;

  return {
    colors,
    isDark,
    shadows: {
      card: {} as ViewStyle,
      floating: floatingShadow,
      sheet: sheetShadow,
    },
  };
}
