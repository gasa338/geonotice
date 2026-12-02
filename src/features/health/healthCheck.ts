/**
 * **Is GeoNotice still able to remind me?** — the app watches itself.
 *
 * How it works (all plain functions):
 *
 * 1. **Check** ({@link runHealthCheck}) — permissions, location on/off, is the
 *    phone still watching the zones (restarts it if not), battery optimization,
 *    power saver. Runs when the app opens, from the periodic background check
 *    (`healthTask.ts`, about every hour) and after zone events.
 * 2. **Sign of life** — every check saves "alive at …" and moves the
 *    **wake-up calls** ({@link HEALTH_CONFIG.wakeUp}) forward. If the phone puts
 *    the app to sleep, nobody moves them and the phone itself shows "Tap to keep
 *    your zones watched", a few times a day — the only message that works even
 *    when the app cannot run at all. Tapping it opens the app = awake again.
 * 3. **Sleep gap** ({@link onAppOpened}) — opening the app after a long silence
 *    shows "GeoNotice was asleep from … to …".
 * 4. **Caught late** ({@link recordLateCatch}) — the GPS found you inside a zone
 *    right after opening the app, but the system never reported the arrival:
 *    proof that background reminders were blocked.
 *
 * New serious problems found in the background are announced with a quiet
 * notification (at most once per day per problem). Everything is also written
 * to the activity log.
 *
 * @module features/health/healthCheck
 * @category Feature: Health
 */
import * as BackgroundTask from "expo-background-task";
import * as Battery from "expo-battery";
import * as Device from "expo-device";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { addLogEntry } from "@/data/activityLog";
import { getSettings } from "@/data/settings";
import { getAllZones } from "@/data/zones";
import { GEOFENCE_TASK } from "@/geo/constants";
import { sampleBattery } from "@/features/battery/batteryLog";
import { isTrackerRunning } from "@/geo/backgroundTracker";
import { refreshGeofences } from "@/geo/geofenceManager";
import { getDictionary } from "@/i18n/dictionaries";
import {
  cancelScheduledNotification,
  scheduleWakeUpNotification,
  showStatusNotification,
} from "@/notifications/notifications";
import { IS_EXPO_GO } from "@/utils/runtime";

import { HEALTH_CONFIG } from "./healthConfig";
import {
  readHealthState,
  updateHealthState,
  type AliveSource,
  type ConfirmedStep,
  type HealthProblem,
  type HealthReport,
  type SleepGap,
} from "./healthState";

/** Ids of the scheduled wake-up calls: `wake-0`, `wake-1`, … */
const WAKE_PREFIX = "wake-";
/** How many wake-up calls can be scheduled at once. */
const WAKE_MAX = HEALTH_CONFIG.wakeUp.hours.length * HEALTH_CONFIG.wakeUp.days;
/** Id of the optional daily "still watching" notification. */
const DAILY_ID = "wake-daily";
/** Id used by the first GeoNotice builds (one 12-hour watchdog) — cancelled once. */
const OLD_WATCHDOG_ID = "health-watchdog";
/** Id of the "reminders may not pop up" notification. */
const PROBLEM_NOTICE_ID = "health-problem";

const HOUR_MS = 60 * 60 * 1000;

/** When the app was last opened (in memory; used by {@link wasJustOpened}). */
let openedAt = 0;

// ---- 1. Check -------------------------------------------------------------------

/** Looks at everything reminders depend on and returns the problems found. */
async function findProblems(
  activeZones: number,
  source: AliveSource,
): Promise<HealthProblem[]> {
  const problems: HealthProblem[] = [];

  if (!(await safe(() => Location.hasServicesEnabledAsync(), true)))
    problems.push({ id: "location-off", severity: "error" });
  const foreground = await safe(
    () => Location.getForegroundPermissionsAsync(),
    null,
  );
  if (foreground?.status !== "granted")
    problems.push({ id: "no-location", severity: "error" });
  const notifications = await safe(
    () => Notifications.getPermissionsAsync(),
    null,
  );
  if (notifications?.status !== "granted")
    problems.push({ id: "no-notifications", severity: "error" });

  // Expo Go cannot work in the background at all, so the rest does not apply.
  if (IS_EXPO_GO) return problems;

  const background = await safe(
    () => Location.getBackgroundPermissionsAsync(),
    null,
  );
  if (background?.status !== "granted") {
    problems.push({ id: "no-background", severity: "error" });
  } else if (activeZones > 0) {
    // The phone should be watching the zones. If it stopped, try to start it again.
    let watching = await safe(
      () => Location.hasStartedGeofencingAsync(GEOFENCE_TASK),
      true,
    );
    if (!watching) {
      void addLogEntry(
        "info",
        "Health check: zone watching had stopped — starting it again.",
      );
      await safe(() => refreshGeofences({ fromBackground: true }), null);
      watching = await safe(
        () => Location.hasStartedGeofencingAsync(GEOFENCE_TASK),
        true,
      );
    }
    // Reliable mode (Android): the background tracker should be running too.
    if (
      watching &&
      Platform.OS === "android" &&
      (await getSettings()).trackingMode === "reliable" &&
      !(await isTrackerRunning())
    ) {
      await safe(
        () => refreshGeofences({ fromBackground: source !== "app" }),
        null,
      );
      if (!(await isTrackerRunning()))
        problems.push({
          id: "reliable-stopped",
          severity: source === "app" ? "error" : "warning",
        });
    }
    if (!watching) problems.push({ id: "tracking-stopped", severity: "error" });
  }

  const taskStatus = await safe(() => BackgroundTask.getStatusAsync(), null);
  if (taskStatus === BackgroundTask.BackgroundTaskStatus.Restricted)
    problems.push({ id: "background-restricted", severity: "warning" });

  // Steps Android cannot report: asked once, until the user did them.
  if (Platform.OS === "android") {
    const { confirmedSteps } = await readHealthState();
    if (
      !confirmedSteps.includes("unused-apps") &&
      Number(Platform.Version) >= 30
    )
      problems.push({ id: "unused-apps", severity: "warning" });
    if (!confirmedSteps.includes("autostart") && needsAutostartStep())
      problems.push({ id: "autostart", severity: "warning" });
  }

  if (
    Platform.OS === "android" &&
    (await safe(() => Battery.isBatteryOptimizationEnabledAsync(), false))
  ) {
    problems.push({ id: "battery-optimized", severity: "warning" });
  }
  if (await safe(() => Battery.isLowPowerModeEnabledAsync(), false))
    problems.push({ id: "power-saver", severity: "warning" });

  return problems;
}

/**
 * Runs the full check, saves it as a sign of life, moves the wake-up calls and
 * (from the background) announces new serious problems.
 */
export async function runHealthCheck(
  source: AliveSource,
): Promise<HealthReport> {
  const zones = await safe(() => getAllZones(), []);
  const activeZones = zones.filter((zone) => zone.active).length;
  const problems =
    activeZones > 0 ? await findProblems(activeZones, source) : [];
  void sampleBattery();
  const now = new Date().toISOString();

  // Problems remembered from earlier (sleep gap, late catches) stay visible until the user saw them.
  const previous = await readHealthState();
  if (previous.lastGap && activeZones > 0)
    problems.push({ id: "was-asleep", severity: "warning" });
  if (previous.lateCatches.length > 0 && activeZones > 0)
    problems.push({ id: "caught-late", severity: "warning" });

  const report: HealthReport = {
    checkedAt: now,
    source,
    activeZones,
    problems,
  };
  await updateHealthState((state) => ({
    ...state,
    report,
    lastAliveAt: now,
    lastAliveSource: source,
    lastBackgroundCheckAt:
      source === "background-check" ? now : state.lastBackgroundCheckAt,
  }));

  await armWakeUps(activeZones);
  if (source !== "app") await announceNewProblems(problems);
  return report;
}

/** A zone event from the system is also a sign of life (cheap: no full check). */
export async function markZoneEventAlive(): Promise<void> {
  const now = new Date().toISOString();
  await updateHealthState((state) => ({
    ...state,
    lastAliveAt: now,
    lastAliveSource: "zone-event",
  }));
  const zones = await safe(() => getAllZones(), []);
  await armWakeUps(zones.filter((zone) => zone.active).length);
}

// ---- 2. Wake-up calls -----------------------------------------------------------

/**
 * The times when wake-up calls may appear: the configured hours of the next
 * days, but only after {@link HEALTH_CONFIG.wakeUp.silentHours} of silence.
 *
 * Example (now 10:00, silent 4 h, hours 9/13/18, 3 days): today 18:00,
 * tomorrow 9:00, 13:00, 18:00, the day after 9:00, 13:00, 18:00 …
 */
export function wakeUpTimes(now = Date.now()): Date[] {
  const { silentHours, hours, days } = HEALTH_CONFIG.wakeUp;
  const earliest = now + silentHours * HOUR_MS;
  const times: Date[] = [];
  for (let day = 0; times.length < WAKE_MAX && day <= days + 1; day++) {
    for (const hour of hours) {
      const at = new Date(now);
      at.setDate(at.getDate() + day);
      at.setHours(hour, 0, 0, 0);
      if (at.getTime() >= earliest && times.length < WAKE_MAX) times.push(at);
    }
  }
  return times;
}

/**
 * Moves every wake-up call forward from now (a sign of life), or removes them
 * all when nothing is watched or the user turned them off.
 */
async function armWakeUps(activeZones: number): Promise<void> {
  const ids = [
    OLD_WATCHDOG_ID,
    DAILY_ID,
    ...Array.from({ length: WAKE_MAX }, (_, index) => `${WAKE_PREFIX}${index}`),
  ];
  await Promise.all(ids.map((id) => cancelScheduledNotification(id)));
  if (IS_EXPO_GO || activeZones === 0) return;

  const { language, checkIn } = await getSettings();
  if (checkIn === "off") return;
  const t = getDictionary(language).health;

  const times = wakeUpTimes();
  await Promise.all(
    times.map((at, index) =>
      safe(
        () =>
          scheduleWakeUpNotification(
            `${WAKE_PREFIX}${index}`,
            t.wakeTitle,
            t.wakeBody(activeZones),
            at,
          ),
        null,
      ),
    ),
  );
  if (checkIn === "daily") {
    const { dailyHour, dailyMinute } = HEALTH_CONFIG.wakeUp;
    await safe(
      () =>
        scheduleWakeUpNotification(
          DAILY_ID,
          t.dailyTitle,
          t.dailyBody(activeZones),
          { hour: dailyHour, minute: dailyMinute },
        ),
      null,
    );
  }
}

/** Re-plans the wake-up calls now (after the user changed the setting or the zones). */
export async function rearmWakeUps(): Promise<void> {
  const zones = await safe(() => getAllZones(), []);
  await armWakeUps(zones.filter((zone) => zone.active).length);
}

/** True on phone brands that stop background apps unless "Autostart" is allowed. */
export function needsAutostartStep(): boolean {
  const brand = (Device.manufacturer ?? "").toLowerCase();
  return (HEALTH_CONFIG.strictBrands as readonly string[]).includes(brand);
}

/** The user did a setup step in the phone settings (Android cannot report these). */
export async function confirmStep(step: ConfirmedStep): Promise<void> {
  await updateHealthState((state) => ({
    ...state,
    confirmedSteps: [...new Set([...state.confirmedSteps, step])],
  }));
  await runHealthCheck("app");
}

// ---- 3. Announce problems ------------------------------------------------------------

/** Shows one quiet notification for serious problems not announced in the last day. */
async function announceNewProblems(problems: HealthProblem[]): Promise<void> {
  const state = await readHealthState();
  const now = Date.now();
  const fresh = problems.filter((problem) => {
    if (problem.severity !== "error") return false;
    const last = state.notifiedAt[problem.id];
    return (
      !last ||
      now - Date.parse(last) > HEALTH_CONFIG.repeatProblemNoticeHours * HOUR_MS
    );
  });
  if (fresh.length === 0) return;

  // Without notification permission we cannot tell the user anything.
  if (fresh.some((problem) => problem.id === "no-notifications")) return;

  const { language } = await getSettings();
  const t = getDictionary(language).health;
  await safe(
    () =>
      showStatusNotification(
        PROBLEM_NOTICE_ID,
        t.problemNoticeTitle,
        fresh.map((problem) => t.problems[problem.id].title).join("\n"),
      ),
    null,
  );
  void addLogEntry(
    "error",
    `Health check: ${fresh.map((problem) => problem.id).join(", ")} — the user was notified.`,
  );

  const nowIso = new Date(now).toISOString();
  await updateHealthState((current) => {
    const notifiedAt = { ...current.notifiedAt };
    fresh.forEach((problem) => (notifiedAt[problem.id] = nowIso));
    return { ...current, notifiedAt };
  });
}

// ---- 4. Opening the app --------------------------------------------------------------

/**
 * Call when the app opens or returns to the foreground.
 * Finds a sleep gap (before this sign of life is saved), then runs the check.
 *
 * @returns The sleep gap, if the app was asleep (show it to the user), else `null`.
 */
export async function onAppOpened(): Promise<SleepGap | null> {
  openedAt = Date.now();
  let gap: SleepGap | null = null;

  if (!IS_EXPO_GO) {
    const state = await readHealthState();
    const zones = await safe(() => getAllZones(), []);
    const lastAlive = state.lastAliveAt ? Date.parse(state.lastAliveAt) : null;
    if (
      lastAlive &&
      zones.some((zone) => zone.active) &&
      openedAt - lastAlive > HEALTH_CONFIG.sleepGapHours * HOUR_MS
    ) {
      gap = {
        from: state.lastAliveAt as string,
        to: new Date(openedAt).toISOString(),
      };
      await updateHealthState((current) => ({ ...current, lastGap: gap }));
      void addLogEntry(
        "error",
        `GeoNotice was asleep (no background activity) from ${gap.from} to ${gap.to}.`,
      );
    }
  }

  await runHealthCheck("app");
  return gap;
}

/** True during the first moments after opening the app. */
export function wasJustOpened(): boolean {
  return Date.now() - openedAt < HEALTH_CONFIG.lateCatchWindowMs;
}

/**
 * The GPS found the user inside a zone right after the app opened, and the
 * system had not reported it: the background reminder was missed.
 */
export async function recordLateCatch(zoneName: string): Promise<void> {
  if (IS_EXPO_GO) return;
  void addLogEntry(
    "error",
    `${zoneName}: the system did not report this arrival — caught only after opening the app.`,
  );
  await updateHealthState((state) => ({
    ...state,
    lateCatches: [
      { zoneName, at: new Date().toISOString() },
      ...state.lateCatches,
    ].slice(0, HEALTH_CONFIG.maxLateCatches),
  }));
}

/** "I've seen it": clears the sleep gap and late catches (they stop showing as problems). */
export async function dismissHealthHistory(): Promise<void> {
  await updateHealthState((state) => ({
    ...state,
    lastGap: null,
    lateCatches: [],
  }));
  await runHealthCheck("app");
}

// ---- Helpers ---------------------------------------------------------------------------

/** Runs `action`; on any error returns `fallback` (a failed check must never crash the app). */
async function safe<T>(action: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await action();
  } catch {
    return fallback;
  }
}
