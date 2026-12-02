/**
 * **Location & notifications** — everything needed to make reminders work,
 * and to find out why one did not pop up.
 *
 For everyone:
 * 1. "Is GeoNotice working?" — the app health card (`features/health/HealthCard`).
 * 2. Permissions (location, "all the time", notifications).
 * 3. Keep GeoNotice awake: reliable mode (Android) and wake-up calls
 *    (when needed / every day / off — `features/health/healthCheck.ts`).
 *    Battery, "pause when unused" and Autostart steps show in the health card.
 *
 * Developer tools (only when `DEV_TOOLS` is on — see `config/devTools.ts`):
 * battery measurements, tracking status / refresh / test notification / test
 * alarm, "Arrive at …" for every zone, live distance, and the activity log.
 *
 * Route: `src/app/permissions.tsx`.
 *
 * @module features/settings/PermissionsScreen
 * @category Feature: Settings
 */
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Platform, Pressable, Switch, View } from "react-native";

import { TabPage } from "@/components/TabPage";
import {
  AppText,
  Button,
  Card,
  Icon,
  InfoRow,
  ListGroup,
  ListItem,
  Notice,
  Section,
  SegmentedControl,
} from "@/components/ui";
import { DEV_TOOLS } from "@/config/devTools";
import {
  addLogEntry,
  clearLog,
  readLog,
  type LogEntry,
} from "@/data/activityLog";
import type { AlertStyle, CheckInMode } from "@/data/types";
import {
  openAppSettings,
  requestBackgroundLocation,
  requestForegroundLocation,
  requestNotifications,
  type PermStatus,
} from "@/geo/permissions";
import { BatteryCard } from "@/features/battery/BatteryCard";
import { HealthCard } from "@/features/health/HealthCard";
import { handleGeofenceEvent } from "@/geo/reminderEngine";
import { usePermissions } from "@/hooks/usePermissions";
import { describeStatus } from "@/hooks/useTrackingStatus";
import { formatDateTime } from "@/i18n/dictionaries";
import { useLanguage, useT } from "@/i18n/useT";
import { showTestNotification } from "@/notifications/notifications";
import { useAppStore } from "@/store/useAppStore";
import { spacing, useTheme } from "@/theme";
import { IS_EXPO_GO } from "@/utils/runtime";

import { LiveDistances } from "./components/LiveDistances";

export default function PermissionsScreen() {
  const t = useT();
  const language = useLanguage();
  const { colors } = useTheme();
  const { permissions, refresh: refreshPermissions } = usePermissions();
  const zones = useAppStore((state) => state.zones);
  const geofence = useAppStore((state) => state.geofence);
  const syncGeofences = useAppStore((state) => state.syncGeofences);
  const reload = useAppStore((state) => state.reload);
  const trackingMode = useAppStore((state) => state.settings.trackingMode);
  const checkIn = useAppStore((state) => state.settings.checkIn);
  const setCheckIn = useAppStore((state) => state.setCheckIn);
  const setTrackingMode = useAppStore((state) => state.setTrackingMode);
  const [refreshing, setRefreshing] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([]);

  const activeZones = zones.filter((zone) => zone.active);

  const loadLog = useCallback(() => {
    void readLog().then(setLog);
  }, []);
  useFocusEffect(loadLog);

  // ---- Actions ---------------------------------------------------------------

  async function afterPermissionChange() {
    await refreshPermissions();
    await syncGeofences();
    loadLog();
  }

  /** If a permission was denied before, the system will not ask again — open settings instead. */
  async function askOrOpenSettings(ask: () => Promise<PermStatus>) {
    const result = await ask();
    if (result !== "granted") await openAppSettings();
    await afterPermissionChange();
  }

  async function askForBackground() {
    const result = await requestBackgroundLocation();
    if (result !== "granted") {
      Alert.alert(
        t.permissions.alwaysAlertTitle,
        t.permissions.alwaysAlertText,
        [
          { text: t.common.cancel, style: "cancel" },
          {
            text: t.common.openSettings,
            onPress: () => void openAppSettings(),
          },
        ],
      );
    }
    await afterPermissionChange();
  }

  async function sendTest(alertStyle: AlertStyle) {
    try {
      await showTestNotification(alertStyle);
      void addLogEntry("fired", `Test ${alertStyle} sent.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      void addLogEntry("error", `Test ${alertStyle} failed: ${message}`);
      Alert.alert(t.permissions.testFailedTitle, message);
    }
    loadLog();
  }

  async function simulateArrival(zoneId: string) {
    await handleGeofenceEvent(zoneId, "enter", "test");
    await reload();
    loadLog();
  }

  /** Right side of a permission row: a quiet check, or an "Allow" button. */
  function permissionAction(
    status: PermStatus | undefined,
    onPress: () => void,
  ) {
    if (status === "granted")
      return <Icon name="checkmark-circle" size={22} color="success" />;
    return (
      <Button
        title={t.common.allow}
        size="small"
        variant="secondary"
        onPress={onPress}
      />
    );
  }

  const status = permissions
    ? describeStatus(permissions, geofence, t.status)
    : null;
  const logColors = {
    fired: colors.success,
    skipped: colors.warning,
    info: colors.textTertiary,
    error: colors.danger,
  };

  return (
    <TabPage title={t.permissions.title} subtitle={t.permissions.subtitle} back>
      {/* Is GeoNotice working? — the one thing a user needs to look at here */}
      <HealthCard />

      {/* Permissions */}
      {permissions && !permissions.locationServicesOn ? (
        <Notice tone="warning" text={t.permissions.locationServicesOff} />
      ) : null}
      <ListGroup title={t.permissions.sectionPermissions}>
        <ListItem
          icon="location-outline"
          title={t.permissions.location}
          detail={t.permissions.locationHint}
          right={permissionAction(
            permissions?.foreground,
            () => void askOrOpenSettings(requestForegroundLocation),
          )}
        />
        {!IS_EXPO_GO ? (
          <ListItem
            icon="navigate-outline"
            title={t.permissions.always}
            detail={t.permissions.alwaysHint}
            right={permissionAction(
              permissions?.background,
              () => void askForBackground(),
            )}
          />
        ) : null}
        <ListItem
          icon="notifications-outline"
          title={t.permissions.notifications}
          detail={t.permissions.notificationsHint}
          right={permissionAction(
            permissions?.notifications,
            () => void askOrOpenSettings(requestNotifications),
          )}
        />
      </ListGroup>

      {/* Keep GeoNotice awake: reliable mode + wake-up calls */}
      {!IS_EXPO_GO ? (
        <View style={{ gap: spacing.sm }}>
          {Platform.OS === "android" ? (
            <ListGroup
              title={t.permissions.keepAwakeTitle}
              footnote={
                Platform.OS === "android" ? t.battery.modeHint : undefined
              }
            >
              <ListItem
                icon="flash-outline"
                title={t.battery.modeTitle}
                detail={
                  trackingMode === "reliable"
                    ? t.battery.modeReliable
                    : t.battery.modeSaver
                }
                right={
                  <Switch
                    value={trackingMode === "reliable"}
                    onValueChange={(on) =>
                      void setTrackingMode(on ? "reliable" : "saver")
                    }
                    trackColor={{ true: colors.primary, false: colors.border }}
                    thumbColor={colors.onPrimary}
                  />
                }
              />
            </ListGroup>
          ) : (
            <AppText variant="overline" color="textTertiary">
              {t.permissions.keepAwakeTitle}
            </AppText>
          )}
          <AppText
            variant="overline"
            color="textTertiary"
            style={{ marginTop: Platform.OS === "android" ? spacing.md : 0 }}
          >
            {t.permissions.checkInTitle}
          </AppText>
          <SegmentedControl
            value={checkIn}
            options={[
              { value: "smart", label: t.permissions.checkInSmart },
              { value: "daily", label: t.permissions.checkInDaily },
              { value: "off", label: t.permissions.checkInOff },
            ]}
            onChange={(value) => void setCheckIn(value as CheckInMode)}
          />
          <AppText variant="caption" color="textTertiary">
            {t.permissions.checkInHint[checkIn]}
          </AppText>
        </View>
      ) : null}

      {/* ---------------- Developer tools (hidden in the store build) ---------------- */}
      {DEV_TOOLS ? (
        <View style={{ gap: spacing.section }}>
          <AppText variant="overline" color="warning">
            {t.permissions.devTitle}
          </AppText>

          <BatteryCard />

          <Section title={t.permissions.sectionTracking}>
            <Card style={{ gap: spacing.md }}>
              {status ? (
                <InfoRow
                  icon={status.icon}
                  iconTone={status.ok ? "success" : "warning"}
                  title={
                    geofence?.state === "active"
                      ? t.status.watching(geofence.total)
                      : status.ok
                        ? t.status.idle
                        : status.text
                  }
                  subtitle={status.ok ? status.text : geofence?.error}
                />
              ) : null}
              <AppText variant="caption" color="textSecondary">
                {IS_EXPO_GO
                  ? t.permissions.testMode
                  : t.permissions.backgroundDelay}
              </AppText>
              {geofence?.usesRefreshRegion ? (
                <AppText variant="caption" color="textSecondary">
                  {t.permissions.refreshRegionHint}
                </AppText>
              ) : null}
              {geofence?.updatedAt ? (
                <AppText variant="caption" color="textTertiary">
                  {t.permissions.lastRefresh(
                    formatDateTime(geofence.updatedAt, language),
                  )}
                </AppText>
              ) : null}
              <Button
                title={t.permissions.refresh}
                variant="secondary"
                icon="refresh-outline"
                loading={refreshing}
                onPress={async () => {
                  setRefreshing(true);
                  await syncGeofences();
                  setRefreshing(false);
                  loadLog();
                }}
              />
              <Button
                title={t.permissions.testNotification}
                variant="ghost"
                icon="paper-plane-outline"
                onPress={() => void sendTest("notification")}
              />
              <Button
                title={t.permissions.testAlarm}
                variant="ghost"
                icon="alarm-outline"
                onPress={() => void sendTest("alarm")}
              />
            </Card>
          </Section>

          {activeZones.length > 0 ? (
            <Section
              title={t.permissions.sectionTesting}
              description={t.permissions.testingHint}
            >
              {activeZones.map((zone) => (
                <Button
                  key={zone.id}
                  title={t.permissions.simulateArrival(zone.name)}
                  variant="secondary"
                  icon="enter-outline"
                  onPress={() => void simulateArrival(zone.id)}
                />
              ))}
              <Card style={{ gap: spacing.md }}>
                <AppText variant="headline">
                  {t.permissions.liveDistance}
                </AppText>
                <LiveDistances zones={activeZones} />
              </Card>
            </Section>
          ) : null}

          <Section
            title={t.permissions.sectionLog}
            description={t.permissions.logHint}
            right={
              log.length > 0 ? (
                <Pressable
                  onPress={() => void clearLog().then(loadLog)}
                  hitSlop={8}
                  accessibilityRole="button"
                >
                  <AppText
                    variant="caption"
                    color="primary"
                    style={{ fontWeight: "600" }}
                  >
                    {t.permissions.clearLog}
                  </AppText>
                </Pressable>
              ) : undefined
            }
          >
            <Card style={{ gap: spacing.sm }}>
              {log.length === 0 ? (
                <AppText variant="caption" color="textSecondary">
                  {t.permissions.logEmpty}
                </AppText>
              ) : (
                log.map((entry, index) => (
                  <View
                    key={`${entry.time}-${index}`}
                    style={{ flexDirection: "row", gap: spacing.sm }}
                  >
                    <View
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        marginTop: 6,
                        backgroundColor: logColors[entry.kind],
                      }}
                    />
                    <View style={{ flex: 1 }}>
                      <AppText
                        variant="caption"
                        color="textTertiary"
                        style={{ fontSize: 11 }}
                      >
                        {formatDateTime(entry.time, language)}
                      </AppText>
                      <AppText variant="caption">{entry.message}</AppText>
                    </View>
                  </View>
                ))
              )}
            </Card>
          </Section>
        </View>
      ) : null}
    </TabPage>
  );
}
