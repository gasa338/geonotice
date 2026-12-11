import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * App configuration (name, icons, permissions, native plugins).
 *
 * The map uses OpenStreetMap through Leaflet (see `src/components/map/`), so no
 * Google Maps key is needed.
 *
 * GeoNotice is a **new app** (new package name), so it needs its own EAS project:
 * run `eas init` once and paste the project id it prints into `EAS_PROJECT_ID`.
 *
 * AdMob: the app ids below are Google's official **test** ids. Replace them with
 * your own from the AdMob console before publishing (see README → "Plans & ads").
 */

/** EAS project id — from `eas init` (empty = not linked yet). */
const EAS_PROJECT_ID = '0ec6fcc8-9c40-4a6e-bbc5-525b3410aec9';

/** AdMob app ids (test ids until you create the app in AdMob). */
const ADMOB_APP_ID = {
  android: 'ca-app-pub-3940256099942544~3347511713',
  ios: 'ca-app-pub-3940256099942544~1458002511',
};

/**
 * Web address for shared links (optional, see `src/features/share/README.md`).
 * Example: `{ host: 'fluxiosystem.com', path: '/geonotice/z' }` → links look like
 * `https://fluxiosystem.com/geonotice/z#…` and open the app directly (Android
 * App Links). Must match `SHARE_CONFIG.webPrefix`. Empty host = app links only.
 */
const SHARE_WEB = { host: '', path: '/z' };

/** Brand colors used by native parts (splash, notification icon). */
const BRAND = { black: '#000000', white: '#FFFFFF', ink: '#111113' };

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'GeoNotice',
  slug: 'geonotice',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'geonotice',
  userInterfaceStyle: 'automatic',
  platforms: ['ios', 'android'],
  ios: {
    bundleIdentifier: 'com.fluxiosystem.geonotice',
    supportsTablet: false,
    infoPlist: {
      UIBackgroundModes: ['location', 'fetch', 'remote-notification'],
    },
  },
  android: {
    package: 'com.fluxiosystem.geonotice',
    adaptiveIcon: {
      backgroundColor: BRAND.black,
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    permissions: [
      'ACCESS_COARSE_LOCATION',
      'ACCESS_FINE_LOCATION',
      'ACCESS_BACKGROUND_LOCATION',
      'POST_NOTIFICATIONS',
      'RECEIVE_BOOT_COMPLETED',
    ],
    predictiveBackGestureEnabled: false,
    // Shared links on your own website open GeoNotice directly (verified App Links).
    intentFilters: SHARE_WEB.host
      ? [
          {
            action: 'VIEW',
            autoVerify: true,
            data: [{ scheme: 'https', host: SHARE_WEB.host, pathPrefix: SHARE_WEB.path }],
            category: ['BROWSABLE', 'DEFAULT'],
          },
        ]
      : [],
  },
  plugins: [
    'expo-router',
    'expo-dev-client',
    [
      'expo-splash-screen',
      {
        backgroundColor: BRAND.white,
        image: './assets/images/splash-icon.png',
        imageWidth: 120,
        dark: { backgroundColor: BRAND.black, image: './assets/images/splash-icon-dark.png' },
      },
    ],
    [
      'expo-location',
      {
        locationAlwaysAndWhenInUsePermission:
          'GeoNotice uses your location, also when the app is closed, to remind you when you enter or leave one of your zones.',
        locationWhenInUsePermission: 'GeoNotice uses your location to show the map and your zones.',
        isIosBackgroundLocationEnabled: true,
        isAndroidBackgroundLocationEnabled: true,
      },
    ],
    [
      'expo-notifications',
      {
        color: BRAND.ink,
        // Sounds bundled into the build, usable by notifications (alarm reminders).
        sounds: ['./assets/sounds/alarm.wav'],
      },
    ],
    [
      // Plays the in-app alarm. Only playback is used — no microphone.
      'expo-audio',
      {
        microphonePermission: false,
        recordAudioAndroid: false,
        enableBackgroundPlayback: false,
      },
    ],
    [
      // Rewarded ads (only when the user chooses to watch one — features/plan/ads.ts).
      'react-native-google-mobile-ads',
      {
        androidAppId: ADMOB_APP_ID.android,
        iosAppId: ADMOB_APP_ID.ios,
        // Ask for consent (GDPR) with Google's UMP form before personalised ads.
        delayAppMeasurementInit: true,
        userTrackingUsageDescription: 'Lets GeoNotice show you more relevant ads when you choose to watch one.',
      },
    ],
    [
      // Android build settings.
      //
      // Code shrinking (R8) is off: in version 1.x it removed classes that a
      // library created by name and the APK crashed on start ("WorkDatabase").
      // That library (react-native-maps) is gone, but the keep-rules stay as a
      // safety net in case shrinking is turned on later (e.g. for the Play Store).
      'expo-build-properties',
      {
        android: {
          enableMinifyInReleaseBuilds: false,
          extraProguardRules: [
            '# Room / WorkManager: database classes are created by name — keep them.',
            '-keep class * extends androidx.room.RoomDatabase { <init>(); }',
            '-keep class androidx.work.impl.** { *; }',
          ].join('\n'),
        },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  owner: 'gasa4210',
  extra: EAS_PROJECT_ID ? { eas: { projectId: EAS_PROJECT_ID } } : {},
});
