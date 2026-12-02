/**
 * Subscriptions through **RevenueCat** (Google Play / App Store billing).
 *
 * Two tiers, each monthly or yearly: **Plus** and **Pro** (see `planConfig.ts`).
 * While no API key is set — or in Expo Go / web — everything runs in **test
 * mode**: prices come from `PLAN_CONFIG.testPrices` and a purchase simply works.
 *
 * @module features/plan/billing
 * @category Feature: Plan
 */
import { Platform } from 'react-native';

import { IS_EXPO_GO } from '@/utils/runtime';

import { PLAN_CONFIG, type Period, type Tier } from './planConfig';

type PurchasesModule = typeof import('react-native-purchases');

/** One subscription option shown on the paywall. */
export interface PlanPackage {
  tier: Tier;
  period: Period;
  /** Localized price from the store, e.g. "179,00 RSD". */
  price: string;
  /** The same price as a number (to work out "Save 44%"). */
  amount: number;
}

/** Result of a purchase or restore. A tier = that subscription is now active. */
export type PurchaseResult = Tier | 'cancelled' | 'failed' | 'nothing-to-restore';

function apiKey(): string {
  return Platform.OS === 'ios' ? PLAN_CONFIG.revenueCat.iosApiKey : PLAN_CONFIG.revenueCat.androidApiKey;
}

/** True when real purchases are possible (key set, real build). */
export const BILLING_LIVE = !IS_EXPO_GO && Platform.OS !== 'web' && apiKey().length > 0;

let configured = false;

/** The RevenueCat SDK, configured on first use. */
function purchases(): PurchasesModule['default'] {
  // Loaded only when needed, so Expo Go / web never touch the native module.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const module: PurchasesModule = require('react-native-purchases');
  if (!configured) {
    module.default.configure({ apiKey: apiKey() });
    configured = true;
  }
  return module.default;
}

/** The best active tier in RevenueCat customer info (Pro wins over Plus). */
function activeTier(info: { entitlements: { active: Record<string, unknown> } }): Tier | null {
  const { entitlements } = PLAN_CONFIG.revenueCat;
  if (info.entitlements.active[entitlements.pro] !== undefined) return 'pro';
  if (info.entitlements.active[entitlements.plus] !== undefined) return 'plus';
  return null;
}

/** Asks the store which tier is active. `undefined` = could not check (offline / test mode). */
export async function fetchTier(): Promise<Tier | null | undefined> {
  if (!BILLING_LIVE) return undefined;
  try {
    return activeTier(await purchases().getCustomerInfo());
  } catch {
    return undefined;
  }
}

/** The subscription options with store prices (test prices in test mode). */
export async function fetchPackages(): Promise<PlanPackage[]> {
  const all: PlanPackage[] = (['plus', 'pro'] as Tier[]).flatMap((tier) =>
    (['monthly', 'yearly'] as Period[]).map((period) => {
      const price = PLAN_CONFIG.testPrices[tier][period];
      return { tier, period, price, amount: parseFloat(price.replace(',', '.')) };
    }),
  );
  if (!BILLING_LIVE) return all;
  try {
    const offering = (await purchases().getOfferings()).current;
    return all.flatMap((item) => {
      const pkg = offering?.availablePackages.find((p) => p.identifier === PLAN_CONFIG.revenueCat.packages[item.tier][item.period]);
      return pkg ? [{ ...item, price: pkg.product.priceString, amount: pkg.product.price }] : [];
    });
  } catch {
    return [];
  }
}

/** Buys one subscription. In test mode it just succeeds. */
export async function buyPackage(tier: Tier, period: Period): Promise<PurchaseResult> {
  if (!BILLING_LIVE) return tier;
  try {
    const offering = (await purchases().getOfferings()).current;
    const pkg = offering?.availablePackages.find((p) => p.identifier === PLAN_CONFIG.revenueCat.packages[tier][period]);
    if (!pkg) return 'failed';
    const { customerInfo } = await purchases().purchasePackage(pkg);
    return activeTier(customerInfo) ?? 'failed';
  } catch (error) {
    return (error as { userCancelled?: boolean })?.userCancelled ? 'cancelled' : 'failed';
  }
}

/** Restores a subscription bought earlier (new phone, reinstall). */
export async function restorePurchases(): Promise<PurchaseResult> {
  if (!BILLING_LIVE) return 'nothing-to-restore';
  try {
    return activeTier(await purchases().restorePurchases()) ?? 'nothing-to-restore';
  } catch {
    return 'failed';
  }
}
