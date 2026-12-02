/**
 * The app logo: a small champagne mark (a ring around a point — a zone) and
 * the serif wordmark "GeoNotice".
 *
 * ### Replacing it with your own logo file
 * 1. Save the logo as `assets/images/logo.png` (transparent background).
 * 2. In {@link Logo} below, set `USE_IMAGE_LOGO = true`.
 * Every screen uses this component, so the new logo appears everywhere.
 *
 * The icon on the phone's home screen is separate: replace
 * `assets/images/icon.png` (1024 × 1024) and the `android-icon-*.png` files,
 * then make a new build.
 *
 * @module components/Logo
 * @category App components
 */
import { Image, View } from 'react-native';

import { FONTS, useTheme } from '@/theme';

import { AppText } from './ui';

/** The app name. Change it here if the name changes (the phone label is in `app.config.ts`). */
export const APP_NAME = 'GeoNotice';

/** `true` = show `assets/images/logo.png` instead of the drawn wordmark. */
const USE_IMAGE_LOGO = false;

/** Props of {@link Logo}. */
export interface LogoProps {
  /** Height of the logo in points. Default 32. */
  size?: number;
}

/** The logo. */
export function Logo({ size = 32 }: LogoProps) {
  if (USE_IMAGE_LOGO) {
    return (
      <Image
        source={require('../../assets/images/logo.png')}
        style={{ height: size, width: size * 3, resizeMode: 'contain' }}
        accessibilityLabel={APP_NAME}
      />
    );
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.28 }} accessibilityLabel={APP_NAME} accessible>
      <ZoneMark size={size * 0.72} />
      <AppText style={{ fontFamily: FONTS.display, fontSize: size * 0.8, lineHeight: size, letterSpacing: -0.3 }}>{APP_NAME}</AppText>
    </View>
  );
}

/** The mark: a thin ring (the zone) with a solid point in the middle (the place). */
export function ZoneMark({ size = 24 }: { size?: number }) {
  const { colors } = useTheme();
  const ring = Math.max(1.5, size / 14);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: ring,
        borderColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <View style={{ width: size * 0.26, height: size * 0.26, borderRadius: size * 0.13, backgroundColor: colors.primary }} />
    </View>
  );
}
