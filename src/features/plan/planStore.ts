/**
 * The plan in one store: promo · free · plus · pro, limits, ads and purchases.
 *
 * Screens ask simple questions:
 * - `canCreateZone()`, `canShare()`, `canUseAlarm()` — may the user do this now?
 * - `watchAdFor('zone' | 'share')` — the user chose to watch an ad for +1.
 * - `buy(tier, period)` / `restore()` — subscriptions.
 *
 * All numbers come from `planConfig.ts`.
 *
 * @module features/plan/planStore
 * @category Feature: Plan
 */
import { create } from 'zustand';

import { useAppStore } from '@/store/useAppStore';

import { showRewardedAd } from './ads';
import { BILLING_LIVE, buyPackage, fetchTier, restorePurchases, type PurchaseResult } from './billing';
import { PLAN_CONFIG, type Period, type PlanLimits, type Tier } from './planConfig';
import { dayKey, readPlanData, savePlanData, type PlanData } from './planState';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Where the user is now. */
export type PlanStatus = 'promo' | 'free' | Tier;

/** What an ad gives: +1 zone (kept) or +1 share (today). */
export type AdReward = 'zone' | 'share';

export interface PlanState {
  data: PlanData | null;

  /** Loads the data (starts the promo on the very first start) and asks the store for the subscription. */
  init: () => Promise<void>;
  status: () => PlanStatus;
  /** The active subscription, if any. */
  tier: () => Tier | null;
  promoDaysLeft: () => number;
  /** Base limits of the current status (without ad rewards). */
  limits: () => PlanLimits;
  maxZones: () => number;
  maxSharesToday: () => number;
  sharesToday: () => number;
  adsLeftToday: () => number;
  /** Own zones (received ones do not count). */
  ownZoneCount: () => number;
  canCreateZone: () => boolean;
  canShare: () => boolean;
  /** Alarm-style reminders: Pro (and during the promo). */
  canUseAlarm: () => boolean;
  /** Ads can raise limits on every plan except Pro. */
  adsAvailable: () => boolean;
  canEarnZone: () => boolean;
  recordShare: () => Promise<void>;
  watchAdFor: (reward: AdReward) => Promise<boolean>;
  buy: (tier: Tier, period: Period) => Promise<PurchaseResult>;
  restore: () => Promise<PurchaseResult>;

  // Test mode (DEV_TOOLS) helpers
  testEndPromo: (ended: boolean) => Promise<void>;
  testSetTier: (tier: Tier | null) => Promise<void>;
}

export const usePlanStore = create<PlanState>((set, get) => {
  /** Changes the data, keeps it in the store and saves it. */
  async function update(change: (data: PlanData) => PlanData) {
    const current = get().data ?? (await readPlanData());
    const next = change(current);
    set({ data: next });
    await savePlanData(next);
  }

  const today = () => dayKey();

  /** Applies a purchase / restore result to the saved data. */
  async function remember(result: PurchaseResult) {
    if (result !== 'plus' && result !== 'pro') return;
    await update((data) => (BILLING_LIVE ? { ...data, tierCached: result } : { ...data, testTier: result }));
  }

  return {
    data: null,

    init: async () => {
      const data = await readPlanData();
      set({ data });
      const live = await fetchTier();
      if (live !== undefined && live !== data.tierCached) await update((current) => ({ ...current, tierCached: live }));
    },

    tier: () => {
      const data = get().data;
      if (!data) return null;
      return BILLING_LIVE ? data.tierCached : data.testTier;
    },

    status: () => get().tier() ?? (get().promoDaysLeft() > 0 ? 'promo' : 'free'),

    promoDaysLeft: () => {
      const data = get().data;
      if (!data) return PLAN_CONFIG.promoDays;
      if (data.testPromoEnded) return 0;
      const ends = Date.parse(data.firstOpenAt) + PLAN_CONFIG.promoDays * DAY_MS;
      return Math.max(0, Math.ceil((ends - Date.now()) / DAY_MS));
    },

    limits: () => PLAN_CONFIG.limits[get().status()],

    maxZones: () => get().limits().zones + (get().adsAvailable() ? (get().data?.extraZones ?? 0) : 0),

    maxSharesToday: () => get().limits().sharesPerDay + (get().adsAvailable() ? (get().data?.adSharesByDay[today()] ?? 0) : 0),

    sharesToday: () => get().data?.sharesByDay[today()] ?? 0,

    adsLeftToday: () => Math.max(0, PLAN_CONFIG.rewards.adsPerDay - (get().data?.adsByDay[today()] ?? 0)),

    ownZoneCount: () => useAppStore.getState().zones.filter((zone) => zone.share?.role !== 'received').length,

    canCreateZone: () => get().ownZoneCount() < get().maxZones(),

    canShare: () => get().sharesToday() < get().maxSharesToday(),

    canUseAlarm: () => get().status() === 'pro' || get().status() === 'promo',

    adsAvailable: () => get().status() !== 'pro',

    canEarnZone: () => (get().data?.extraZones ?? 0) < PLAN_CONFIG.rewards.maxExtraZones,

    recordShare: async () => {
      await update((data) => ({ ...data, sharesByDay: { ...data.sharesByDay, [today()]: (data.sharesByDay[today()] ?? 0) + 1 } }));
    },

    watchAdFor: async (reward) => {
      if (!get().adsAvailable() || get().adsLeftToday() <= 0) return false;
      if (reward === 'zone' && !get().canEarnZone()) return false;
      const watched = await showRewardedAd();
      if (!watched) return false;
      await update((data) => {
        const day = today();
        const next = { ...data, adsByDay: { ...data.adsByDay, [day]: (data.adsByDay[day] ?? 0) + 1 } };
        if (reward === 'zone') next.extraZones = data.extraZones + 1;
        else next.adSharesByDay = { ...data.adSharesByDay, [day]: (data.adSharesByDay[day] ?? 0) + 1 };
        return next;
      });
      return true;
    },

    buy: async (tier, period) => {
      const result = await buyPackage(tier, period);
      await remember(result);
      return result;
    },

    restore: async () => {
      const result = await restorePurchases();
      await remember(result);
      return result;
    },

    testEndPromo: async (ended) => update((data) => ({ ...data, testPromoEnded: ended })),
    testSetTier: async (tier) => update((data) => ({ ...data, testTier: tier })),
  };
});

/** Everything a screen shows about the plan, kept up to date. */
export function usePlanSummary() {
  // Subscribing to these makes the component update when they change.
  usePlanStore((state) => state.data);
  useAppStore((state) => state.zones);
  const plan = usePlanStore.getState();
  return {
    status: plan.status(),
    promoDaysLeft: plan.promoDaysLeft(),
    maxZones: plan.maxZones(),
    ownZones: plan.ownZoneCount(),
    sharesToday: plan.sharesToday(),
    maxSharesToday: plan.maxSharesToday(),
    adsAvailable: plan.adsAvailable(),
    adsLeftToday: plan.adsLeftToday(),
    canEarnZone: plan.canEarnZone(),
    canUseAlarm: plan.canUseAlarm(),
    testMode: !BILLING_LIVE,
  };
}
