/**
 * **All plan numbers in one place.** Change a number here and the whole app
 * (limits, paywall, plan screen, help texts) follows.
 *
 * Four states a user can be in:
 *
 * | State   | When                         | Own zones | Shares a day | Alarm |
 * |---------|------------------------------|-----------|--------------|-------|
 * | promo   | first 15 days after install  | 6         | 2            | yes   |
 * | free    | after the promo              | 3         | 1            | –     |
 * | plus    | "GeoNotice Plus" subscription| 25        | 10           | –     |
 * | pro     | "GeoNotice Pro" subscription | unlimited | unlimited    | yes   |
 *
 * - On promo, free and plus, every **ad the user chooses to watch** adds +1
 *   zone (kept) or +1 share (today). Max {@link PLAN_CONFIG.rewards}.
 * - Zones made earlier always keep working — limits only stop *new* ones.
 * - Received zones (shared by others) never count.
 *
 * @module features/plan/planConfig
 * @category Feature: Plan
 */

/** A paid tier. */
export type Tier = 'plus' | 'pro';

/** Billing period of a subscription. */
export type Period = 'monthly' | 'yearly';

/** Limits of one state. `Infinity` = no limit. */
export interface PlanLimits {
  zones: number;
  sharesPerDay: number;
}

export const PLAN_CONFIG = {
  /** Length of the promo period after the first start. */
  promoDays: 15,

  limits: {
    promo: { zones: 6, sharesPerDay: 2 },
    free: { zones: 3, sharesPerDay: 1 },
    plus: { zones: 25, sharesPerDay: 10 },
    pro: { zones: Infinity, sharesPerDay: Infinity },
  } satisfies Record<'promo' | 'free' | Tier, PlanLimits>,

  /** Rewarded ads (only when the user chooses one). */
  rewards: {
    /** Ads per day, all rewards together. */
    adsPerDay: 5,
    /** Extra zones that can be earned with ads, in total (they are kept). */
    maxExtraZones: 5,
  },

  /**
   * RevenueCat (subscriptions through Google Play / App Store).
   * Empty key = test mode (purchases are simulated).
   */
  revenueCat: {
    androidApiKey: '' as string,
    iosApiKey: '' as string,
    /** Entitlement ids in RevenueCat. Pro should also grant everything Plus has. */
    entitlements: { plus: 'plus', pro: 'pro' },
    /** Package ids in the RevenueCat "default" offering. */
    packages: {
      plus: { monthly: 'plus_monthly', yearly: 'plus_yearly' },
      pro: { monthly: 'pro_monthly', yearly: 'pro_yearly' },
    },
  },

  /** AdMob rewarded ad unit ids. Empty = Google's test ad (or the 5-second test screen in Expo Go). */
  admob: {
    rewardedAndroid: '' as string,
    rewardedIos: '' as string,
  },

  /** Prices shown in test mode (the real ones come from the store). */
  testPrices: {
    plus: { monthly: '1,49 €', yearly: '9,99 €' },
    pro: { monthly: '2,99 €', yearly: '19,99 €' },
  } satisfies Record<Tier, Record<Period, string>>,
} as const;
