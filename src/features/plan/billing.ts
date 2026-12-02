/**
 * **Subscriptions** through RevenueCat (which talks to Google Play / App Store).
 *
 * Test mode (no RevenueCat key, or Expo Go): nothing is charged — "buying"
 * just turns on a simulated Pro, so the whole flow can be tried.
 *
 * The SDK is loaded only when it is really used (`require` inside functions),
 * so Expo Go, which does not contain it, keeps working.
 *
 * @module features/plan/billing
 * @category Feature: Plan
 */
import { Platform } from 'react-native';

import { IS_EXPO_GO } from '@/utils/runtime';

import { PLAN_CONFIG } from './planConfig';

type PurchasesModule = typeof import('react-native-purchases');

/** One plan the user can buy. */
export interface ProPackage {
  id: 'monthly' | 'yearly';
  /** Price as Google Play shows it, e.g. "2,99 €". */
  price: string;
}

/** Result of a purchase or restore. */
export type PurchaseResult = 'pro' | 'cancelled' | 'failed' | 'nothing-to-restore';

function apiKey(): string {
  return Platform.OS === 'ios' ? PLAN_CONFIG.revenueCat.iosApiKey : PLAN_CONFIG.revenueCat.androidApiKey;
}

/** True when real payments are used. */
export const BILLING_LIVE = !IS_EXPO_GO && Platform.OS !== 'web' && apiKey().length > 0;

let configured = false;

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

function hasPro(info: { entitlements: { active: Record<string, unknown> } }): boolean {
  return info.entitlements.active[PLAN_CONFIG.revenueCat.entitlement] !== undefined;
}

/** Is Pro active right now? `null` = could not check (offline) or test mode. */
export async function fetchProStatus(): Promise<boolean | null> {
  if (!BILLING_LIVE) return null;
  try {
    return hasPro(await purchases().getCustomerInfo());
  } catch {
    return null;
  }
}

/** The plans with their store prices. */
export async function fetchPackages(): Promise<ProPackage[]> {
  if (!BILLING_LIVE) {
    return [
      { id: 'monthly', price: PLAN_CONFIG.testPrices.monthly },
      { id: 'yearly', price: PLAN_CONFIG.testPrices.yearly },
    ];
  }
  try {
    const offering = (await purchases().getOfferings()).current;
    const result: ProPackage[] = [];
    if (offering?.monthly) result.push({ id: 'monthly', price: offering.monthly.product.priceString });
    if (offering?.annual) result.push({ id: 'yearly', price: offering.annual.product.priceString });
    return result;
  } catch {
    return [];
  }
}

/** Buys a plan (opens the Google Play sheet). */
export async function buyPackage(id: ProPackage['id']): Promise<PurchaseResult> {
  if (!BILLING_LIVE) return 'pro'; // test mode: simulated
  try {
    const offering = (await purchases().getOfferings()).current;
    const pkg = id === 'monthly' ? offering?.monthly : offering?.annual;
    if (!pkg) return 'failed';
    const { customerInfo } = await purchases().purchasePackage(pkg);
    return hasPro(customerInfo) ? 'pro' : 'failed';
  } catch (error) {
    return (error as { userCancelled?: boolean })?.userCancelled ? 'cancelled' : 'failed';
  }
}

/** Restores an earlier purchase (new phone, reinstall). */
export async function restorePurchases(): Promise<PurchaseResult> {
  if (!BILLING_LIVE) return 'nothing-to-restore';
  try {
    return hasPro(await purchases().restorePurchases()) ? 'pro' : 'nothing-to-restore';
  } catch {
    return 'failed';
  }
}
