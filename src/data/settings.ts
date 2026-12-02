/**
 * App settings: language, theme, tracking mode, sharing name, welcome flag.
 *
 * Stored as one small JSON object in AsyncStorage. The background task also
 * reads the language from here, so notifications use the right language even
 * when the app is closed.
 *
 * @module data/settings
 * @category Data
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AppSettings } from './types';

/** AsyncStorage key that holds the settings object. */
export const SETTINGS_STORAGE_KEY = 'geonote:settings:v1';

/** Settings used on the very first start. English is the main language. */
export const DEFAULT_SETTINGS: AppSettings = {
  language: 'en',
  themeMode: 'system',
  onboardingDone: false,
  trackingMode: 'reliable',
  displayName: '',
  checkIn: 'smart',
};

/** Reads the settings, falling back to {@link DEFAULT_SETTINGS}. */
export async function getSettings(): Promise<AppSettings> {
  try {
    const json = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!json) return DEFAULT_SETTINGS;
    // Spread defaults first so fields added in later versions get a value.
    // (Old fields such as accentColor / tabBar are simply ignored.)
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(json) as Partial<AppSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Saves some settings fields and returns the full, updated settings. */
export async function updateSettings(changes: Partial<AppSettings>): Promise<AppSettings> {
  const current = await getSettings();
  const updated = { ...current, ...changes };
  await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}
