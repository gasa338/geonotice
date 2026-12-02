/**
 * **Plans, limits and prices** — every number about the business model in one place.
 *
 * - **Promo**: everything free for `trialDays` from the first start (no card).
 * - **Free** after the promo: `free.maxZones` own zones and `free.sharesPerDay`
 *   shares a day. Zones made earlier keep working — nothing is ever deleted or paused.
 * - **Rewarded ads** (only when the user taps "Watch a short ad"): +1 zone
 *   (permanent) or +1 share today.
 * - **Pro** (monthly / yearly subscription): unlimited, no ads.
 *
 * Live payments: RevenueCat (`revenueCat`) · live ads: Google AdMob (`admob`).
 * While their keys are empty — and always in Expo Go — the app runs in
 * **test mode**: purchases and ads are simulated, so everything can be tried.
 *
 * @module features/plan/planConfig
 * @category Feature: Plan
 */

export const PLAN_CONFIG = {
  /** Promo period from the first start, in days. */
  trialDays: 30,

  free: {
    /** Own zones (received zones do not count). */
    maxZones: 5,
    /** Shares (and re-shares) per day. */
    sharesPerDay: 2,
  },

  rewards: {
    /** At most this many rewarded ads per day (zones + shares together). */
    adsPerDay: 5,
    /** Zones that can be earned with ads in total (on top of `free.maxZones`). */
    maxExtraZones: 5,
  },

  /** RevenueCat (https://app.revenuecat.com) — Project → API keys → public SDK key. */
  revenueCat: {
    androidApiKey: '' as string,
    iosApiKey: '' as string,
    /** Entitlement id set up in RevenueCat that unlocks Pro. */
    entitlement: 'pro',
  },

  /**
   * Google AdMob (https://admob.google.com) — the rewarded ad unit ids.
   * The app id goes into `app.config.ts` (plugin "react-native-google-mobile-ads").
   * Empty = Google's test ads in a real build, simulated ads in test mode.
   */
  admob: {
    rewardedAndroid: '' as string,
    rewardedIos: '' as string,
  },

  /** Prices shown in test mode (live prices come from Google Play). */
  testPrices: { monthly: '2,99 €', yearly: '19,99 €' },
} as const;
