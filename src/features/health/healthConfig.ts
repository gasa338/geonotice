/**
 * **App health settings** — how the app watches itself.
 *
 * Phones (Xiaomi, Samsung, Huawei…) can put GeoNotice to sleep to save battery.
 * Then the system stops sending "you arrived" events and reminders do not pop
 * up — silently. This module notices that and tells the user.
 *
 * @module features/health/healthConfig
 * @category Feature: Health
 */

export const HEALTH_CONFIG = {
  /** Name of the periodic background check (expo-background-task). */
  taskName: "blizu-health-check",
  /** How often the background check should run, in minutes (Android minimum: 15). The phone may run it later. */
  checkIntervalMinutes: 30,

  /**
   * **Wake-up calls.** Every sign of life (background check, GPS position,
   * zone event, opening the app) moves a set of scheduled notifications into
   * the future. While GeoNotice runs, they never appear. If the phone puts it
   * to sleep, nothing moves them any more and the phone itself shows
   * "Tap to keep your zones watched" — at the hours below, a few days in a row.
   * Tapping one opens the app, which wakes the watching up again.
   */
  wakeUp: {
    /** No sign of life for this many hours → the first wake-up call can appear. */
    silentHours: 4,
    /** Local hours when a wake-up call may appear (at most this many a day). */
    hours: [9, 13, 18],
    /** For how many days in a row. */
    days: 3,
    /** Hour of the optional daily "still watching" notification (setting "Every day"). */
    dailyHour: 9,
    /** Minute of the daily notification. */
    dailyMinute: 0,
  },

  /** No sign of life for this long = the app was asleep (shown when the app opens). */
  sleepGapHours: 6,
  /** The same problem is announced by a notification at most once per this many hours. */
  repeatProblemNoticeHours: 24,
  /**
   * A reminder caught by the GPS within this time after opening the app
   * (and not reported by the system before) counts as "caught late".
   */
  lateCatchWindowMs: 60 * 1000,
  /** How many late catches are remembered. */
  maxLateCatches: 10,
  /** Phone brands that stop background apps unless "Autostart" is allowed. */
  strictBrands: [
    "xiaomi",
    "redmi",
    "poco",
    "huawei",
    "honor",
    "oppo",
    "vivo",
    "oneplus",
    "realme",
    "samsung",
  ],
} as const;
