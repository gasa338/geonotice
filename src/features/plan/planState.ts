/**
 * Saved plan data (AsyncStorage key `geonote:plan:v1`).
 *
 * @module features/plan/planState
 * @category Feature: Plan
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'geonote:plan:v1';

export interface PlanData {
  /** First start of the app (ISO) — the promo counts from here. */
  firstOpenAt: string;
  /** Zones earned with rewarded ads (permanent). */
  extraZones: number;
  /** Shares used per day: `{ "2026-12-02": 2 }`. */
  sharesByDay: Record<string, number>;
  /** Extra shares earned with ads per day. */
  adSharesByDay: Record<string, number>;
  /** Rewarded ads watched per day. */
  adsByDay: Record<string, number>;
  /** Last known Pro status (so the app knows it offline). */
  proCached: boolean;
  /** Test mode only: simulated Pro. */
  testPro: boolean;
  /** Test mode only: act as if the promo ended. */
  testTrialEnded: boolean;
}

/** "2026-12-02" in local time. */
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
    proCached: false,
    testPro: false,
    testTrialEnded: false,
  };
}

/** Reads the plan data; the first call ever starts the promo. */
export async function readPlanData(): Promise<PlanData> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    if (json) return { ...fresh(), ...(JSON.parse(json) as Partial<PlanData>) };
  } catch {
    // fall through
  }
  const data = fresh();
  await savePlanData(data);
  return data;
}

/** Saves the plan data, keeping only the last 7 days of daily counters. */
export async function savePlanData(data: PlanData): Promise<void> {
  const keep = (map: Record<string, number>) => {
    const week = dayKey(Date.now() - 7 * 24 * 60 * 60 * 1000);
    return Object.fromEntries(Object.entries(map).filter(([day]) => day >= week));
  };
  const trimmed = { ...data, sharesByDay: keep(data.sharesByDay), adSharesByDay: keep(data.adSharesByDay), adsByDay: keep(data.adsByDay) };
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
}
