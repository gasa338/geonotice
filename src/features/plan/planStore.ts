/**
 * **Plan state**: promo / free / Pro, limits, today's usage — and the actions
 * that change them (buy, restore, rewarded ad, count a share).
 *
 * Use it in two ways:
 * - in screens: `usePlanStore((state) => …)` and {@link usePlanSummary};
 * - in plain functions (sharing, zone editor): `usePlanStore.getState().canShare()`.
 *
 * @module features/plan/planStore
 * @category Feature: Plan
 */
import { create } from 'zustand';

import { useAppStore } from '@/store/useAppStore';

import { showRewardedAd } from './ads';
import { BILLING_LIVE, buyPackage, fetchProStatus, restorePurchases, type ProPackage, type PurchaseResult } from './billing';
import { PLAN_CONFIG } from './planConfig';
import { dayKey, readPlanData, savePlanData, type PlanData } from './planState';

const DAY_MS = 24 * 60 * 60 * 1000;

/** `trial` = promo period, `free` = after the promo, `pro` = subscribed. */
export type PlanStatus = 'trial' | 'free' | 'pro';

/** What a rewarded ad gives. */
export type AdReward = 'zone' | 'share';

export interface PlanState {
  data: PlanData | null;

  /** Reads the saved data and (live) checks the subscription. Call once at start. */
  init: () => Promise<void>;
  status: () => PlanStatus;
  /** Days of promo left (0 when over). */
  trialDaysLeft: () => number;
  /** Max own zones (Infinity in promo / Pro). */
  maxZones: () => number;
  /** Max shares today (Infinity in promo / Pro). */
  maxSharesToday: () => number;
  sharesToday: () => number;
  adsLeftToday: () => number;
  /** Own zones = zones you made (received zones are free). */
  ownZoneCount: () => number;
  canCreateZone: () => boolean;
  canShare: () => boolean;
  /** Counts one share (call after the share sheet was used). */
  recordShare: () => Promise<void>;
  /** Shows a rewarded ad; on success adds the reward. Returns true if rewarded. */
  watchAdFor: (reward: AdReward) => Promise<boolean>;
  canEarnZone: () => boolean;
  buy: (id: ProPackage['id']) => Promise<PurchaseResult>;
  restore: () => Promise<PurchaseResult>;

  /** Test mode tools (Plan screen). */
  testEndTrial: (ended: boolean) => Promise<void>;
  testSetPro: (pro: boolean) => Promise<void>;
}

export const usePlanStore = create<PlanState>((set, get) => {
  /** Changes the saved data and the state together. */
  async function update(change: (data: PlanData) => PlanData) {
    const current = get().data ?? (await readPlanData());
    const next = change(current);
    set({ data: next });
    await savePlanData(next);
  }

  const today = () => dayKey();

  return {
    data: null,

    init: async () => {
      const data = await readPlanData();
      set({ data });
      const live = await fetchProStatus();
      if (live !== null && live !== data.proCached) await update((current) => ({ ...current, proCached: live }));
    },

    status: () => {
      const data = get().data;
      if (!data) return 'trial';
      if (BILLING_LIVE ? data.proCached : data.testPro) return 'pro';
      return get().trialDaysLeft() > 0 ? 'trial' : 'free';
    },

    trialDaysLeft: () => {
      const data = get().data;
      if (!data || data.testTrialEnded) return data ? 0 : PLAN_CONFIG.trialDays;
      const ends = Date.parse(data.firstOpenAt) + PLAN_CONFIG.trialDays * DAY_MS;
      return Math.max(0, Math.ceil((ends - Date.now()) / DAY_MS));
    },

    maxZones: () => (get().status() === 'free' ? PLAN_CONFIG.free.maxZones + (get().data?.extraZones ?? 0) : Infinity),

    maxSharesToday: () =>
      get().status() === 'free' ? PLAN_CONFIG.free.sharesPerDay + (get().data?.adSharesByDay[today()] ?? 0) : Infinity,

    sharesToday: () => get().data?.sharesByDay[today()] ?? 0,

    adsLeftToday: () => Math.max(0, PLAN_CONFIG.rewards.adsPerDay - (get().data?.adsByDay[today()] ?? 0)),

    ownZoneCount: () => useAppStore.getState().zones.filter((zone) => zone.share?.role !== 'received').length,

    canCreateZone: () => get().ownZoneCount() < get().maxZones(),

    canShare: () => get().sharesToday() < get().maxSharesToday(),

    canEarnZone: () => (get().data?.extraZones ?? 0) < PLAN_CONFIG.rewards.maxExtraZones,

    recordShare: async () => {
      await update((data) => ({ ...data, sharesByDay: { ...data.sharesByDay, [today()]: (data.sharesByDay[today()] ?? 0) + 1 } }));
    },

    watchAdFor: async (reward) => {
      if (get().adsLeftToday() <= 0) return false;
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

    buy: async (id) => {
      const result = await buyPackage(id);
      if (result === 'pro') await update((data) => (BILLING_LIVE ? { ...data, proCached: true } : { ...data, testPro: true }));
      return result;
    },

    restore: async () => {
      const result = await restorePurchases();
      if (result === 'pro') await update((data) => ({ ...data, proCached: true }));
      return result;
    },

    testEndTrial: async (ended) => update((data) => ({ ...data, testTrialEnded: ended })),
    testSetPro: async (pro) => update((data) => ({ ...data, testPro: pro })),
  };
});

/** Everything the plan screens show, recomputed when the plan data or the zones change. */
export function usePlanSummary() {
  // Subscribing to these makes the component update when they change.
  usePlanStore((state) => state.data);
  useAppStore((state) => state.zones);
  const plan = usePlanStore.getState();
  return {
    status: plan.status(),
    trialDaysLeft: plan.trialDaysLeft(),
    maxZones: plan.maxZones(),
    ownZones: plan.ownZoneCount(),
    sharesToday: plan.sharesToday(),
    maxSharesToday: plan.maxSharesToday(),
    adsLeftToday: plan.adsLeftToday(),
    canEarnZone: plan.canEarnZone(),
    testMode: !BILLING_LIVE,
  };
}
