/**
 * What the plan remembers on the phone: when the promo started, what was used
 * today, extra zones earned with ads, and the last known subscription.
 *
 * @module features/plan/planState
 * @category Feature: Plan
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Tier } from './planConfig';

const STORAGE_KEY = 'geonote:plan:v1';

/** Stored plan data. Daily counters are keyed by local day ("2026-12-02"). */
export interface PlanData {
  /** First start of the app = start of the promo. */
  firstOpenAt: string;
  /** Zones earned with ads (kept forever). */
  extraZones: number;
  /** Shares made per day. */
  sharesByDay: Record<string, number>;
  /** Extra shares earned with ads per day. */
  adSharesByDay: Record<string, number>;
  /** Ads watched per day. */
  adsByDay: Record<string, number>;
  /** Last subscription RevenueCat reported (used offline). */
  tierCached: Tier | null;
  /** Test mode: simulated subscription. */
  testTier: Tier | null;
  /** Test mode: promo ended early. */
  testPromoEnded: boolean;
}

/** Local day key, e.g. "2026-12-02". */
export function dayKey(time = Date.now()): string {
  const date = new Date(time);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function fresh(): PlanData {
  return {
    firstOpenAt: new Date().toISOString(),
    extraZones: 0,
    sharesByDay: {},
    adSharesByDay: {},
    adsByDay: {},
    tierCached: null,
    testTier: null,
    testPromoEnded: false,
  };
}

/** Reads the plan data. The very first call starts the promo. */
export async function readPlanData(): Promise<PlanData> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    if (json) {
      const old = JSON.parse(json) as Partial<PlanData> & { proCached?: boolean; testPro?: boolean; testTrialEnded?: boolean };
      // Data from the first GeoNotice build (one "Pro" tier) is upgraded here.
      return {
        ...fresh(),
        ...old,
        tierCached: old.tierCached ?? (old.proCached ? 'pro' : null),
        testTier: old.testTier ?? (old.testPro ? 'pro' : null),
        testPromoEnded: old.testPromoEnded ?? old.testTrialEnded ?? false,
      };
    }
  } catch {
    // Broken data → start fresh below.
  }
  const data = fresh();
  await savePlanData(data);
  return data;
}

/** Saves the plan data (daily counters older than a week are dropped). */
export async function savePlanData(data: PlanData): Promise<void> {
  const week = dayKey(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const keep = (map: Record<string, number>) => Object.fromEntries(Object.entries(map).filter(([day]) => day >= week));
  const trimmed = { ...data, sharesByDay: keep(data.sharesByDay), adSharesByDay: keep(data.adSharesByDay), adsByDay: keep(data.adsByDay) };
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
}
