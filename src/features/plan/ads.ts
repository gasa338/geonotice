/**
 * **Rewarded ads** through Google AdMob — shown **only** when the user taps
 * "Watch a short ad". Nothing pops up by itself.
 *
 * - Live (a real build): asks for ad consent first where the law requires it
 *   (EU — Google's consent form), then loads and shows one rewarded ad.
 *   Without own ad unit ids, Google's test ads are used.
 * - Test mode (Expo Go, web): a simulated 5-second ad (`TestAdHost`).
 *
 * The SDK is loaded only when used, so Expo Go keeps working.
 *
 * @module features/plan/ads
 * @category Feature: Plan
 */
import { Platform } from 'react-native';

import { IS_EXPO_GO } from '@/utils/runtime';

import { PLAN_CONFIG } from './planConfig';

type AdsModule = typeof import('react-native-google-mobile-ads');

/** True when real AdMob ads are used (any real build). */
export const ADS_LIVE = !IS_EXPO_GO && Platform.OS !== 'web';

/** Shows a simulated ad; set by `TestAdHost` (test mode only). */
let showTestAd: (() => Promise<boolean>) | null = null;

/** Called by `TestAdHost` so test-mode ads can be shown. */
export function registerTestAdHost(show: (() => Promise<boolean>) | null): void {
  showTestAd = show;
}

let initialized = false;

/**
 * Shows one rewarded ad.
 * @returns `true` if the user watched it to the end (give the reward), else `false`.
 */
export async function showRewardedAd(): Promise<boolean> {
  if (!ADS_LIVE) return showTestAd ? showTestAd() : true;

  // Loaded only when needed, so Expo Go / web never touch the native module.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ads: AdsModule = require('react-native-google-mobile-ads');
  try {
    // Consent (EU): shows Google's form only when needed, then remembers the answer.
    const consent = await ads.AdsConsent.gatherConsent();
    if (!consent.canRequestAds) return false;
    if (!initialized) {
      await ads.default().initialize();
      initialized = true;
    }
  } catch {
    // Consent or start-up failed — try anyway; the SDK falls back to limited ads.
  }

  const ownUnit = Platform.OS === 'ios' ? PLAN_CONFIG.admob.rewardedIos : PLAN_CONFIG.admob.rewardedAndroid;
  const ad = ads.RewardedAd.createForAdRequest(ownUnit || ads.TestIds.REWARDED);

  return new Promise<boolean>((resolve) => {
    let earned = false;
    const unsubscribe = [
      ad.addAdEventListener(ads.RewardedAdEventType.LOADED, () => void ad.show()),
      ad.addAdEventListener(ads.RewardedAdEventType.EARNED_REWARD, () => {
        earned = true;
      }),
      ad.addAdEventListener(ads.AdEventType.CLOSED, () => finish()),
      ad.addAdEventListener(ads.AdEventType.ERROR, () => finish()),
    ];
    function finish() {
      unsubscribe.forEach((stop) => stop());
      resolve(earned);
    }
    ad.load();
  });
}
