/**
 * **Zone details** (design: "Detalj zone").
 *
 * Map with the zone and "240 m from you · 4 min walk", the name, type, address,
 * radius and trigger, the checklist "Do on the way" (ticking saves at once) or
 * the note, the on/off card, "Show the way" (opens Google Maps walking directions),
 * **Share zone / Send update** (own zones), and the buttons **Edit zone** / **Delete zone**.
 *
 * A **received** zone (shared by someone else) is read-only: its owner updates
 * it. Here you can pause it, choose notification / alarm, or "Make it my own". The back arrow (top left)
 * returns to where you came from (map or list).
 *
 * Route: `src/app/(tabs)/zones/[id].tsx` (inside the "My zones" tab, so the tab bar stays visible).
 *
 * @module features/zones/ZoneDetailScreen
 * @category Feature: Zones
 */
import { router, useLocalSearchParams, type Href } from "expo-router";
import { Linking, Pressable, StyleSheet, Switch, View } from "react-native";

import { SheetScreen } from "@/components/SheetScreen";
import { AppText, Icon, ListGroup, ListItem, Pill } from "@/components/ui";
import { usePlanStore } from "@/features/plan/planStore";
import { ShareButton } from "@/features/share/components/ShareButton";
import {
  makeOwnCopy,
  setReceivedAlertStyle,
} from "@/features/share/shareActions";
import { usePosition } from "@/hooks/usePosition";
import { useT } from "@/i18n/useT";
import { useAppStore, useZone } from "@/store/useAppStore";
import { radius, spacing, useTheme } from "@/theme";
import { distanceMeters, formatDistance, formatRadius } from "@/utils/geo";

import { ChecklistEditor } from "./components/ChecklistEditor";
import { confirmDeleteZone, editZone } from "./zoneActions";
import { toMapZone, walkMinutes } from "./zoneVisuals";

export default function ZoneDetailScreen() {
  const t = useT();
  const { colors, shadows } = useTheme();
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  const zone = useZone(id);
  const position = usePosition();
  const setZoneActive = useAppStore((state) => state.setZoneActive);
  const updateChecklist = useAppStore((state) => state.updateChecklist);

  const edit = (
    <Pressable
      onPress={() => editZone(id)}
      hitSlop={10}
      accessibilityRole="button"
      style={[
        styles.editPill,
        { backgroundColor: colors.surface },
        shadows.floating,
      ]}
    >
      <AppText variant="button" color="text">
        {t.common.edit}
      </AppText>
    </Pressable>
  );

  const received = zone?.share?.role === "received";

  if (!zone) {
    return (
      <SheetScreen backLabel={t.zoneDetail.title} headerRight={null}>
        <AppText color="textSecondary">{t.zoneDetail.missing}</AppText>
      </SheetScreen>
    );
  }

  const distance = position ? distanceMeters(position, zone) : null;
  const done = zone.checklist.filter((item) => item.done).length;
  const total = zone.checklist.length;
  const showList = zone.contentMode === "list" && total > 0;
  const showNote =
    zone.note.trim().length > 0 && (zone.contentMode === "note" || total === 0);

  /** After deleting: back to where the user came from (map or list). */
  function leaveAfterDelete() {
    if (from) router.navigate(from as Href);
    else if (router.canGoBack()) router.back();
    else router.replace("/zones");
  }

  /** "Make it my own": a received zone becomes an own zone (counts toward the plan). */
  function ownCopy() {
    if (!zone) return;
    if (!usePlanStore.getState().canCreateZone()) {
      router.push({ pathname: "/pro", params: { reason: "zones" } });
      return;
    }
    void makeOwnCopy(zone);
  }

  function openDirections() {
    if (!zone) return;
    void Linking.openURL(
      `https://www.google.com/maps/dir/?api=1&destination=${zone.latitude},${zone.longitude}&travelmode=walking`,
    );
  }

  return (
    <SheetScreen
      backLabel={t.zoneDetail.title}
      headerRight={received ? null : edit}
      mapHeight={250}
      map={{
        zones: [toMapZone(zone, colors.primary)],
        user: position,
        view: {
          key: `zone-${zone.id}-${zone.radius}`,
          center: { lat: zone.latitude, lng: zone.longitude },
          zoom: zone.radius > 400 ? 14 : 16,
        },
      }}
      mapOverlay={
        distance !== null ? (
          <View
            style={[styles.distanceChip, { backgroundColor: colors.surface }]}
          >
            <Icon name="footsteps-outline" size={14} color="primary" />
            <AppText variant="caption" style={{ fontWeight: "600" }}>
              {t.zoneDetail.fromYou(
                formatDistance(distance),
                walkMinutes(distance),
              )}
            </AppText>
          </View>
        ) : undefined
      }
    >
      {/* Name, type, address */}
      <View style={{ gap: spacing.sm }}>
        <View style={styles.titleRow}>
          <AppText variant="display" style={{ flex: 1 }}>
            {zone.name}
          </AppText>
          <Pill label={t.kinds[zone.kind]} tone="primary" />
        </View>
        {zone.address ? (
          <AppText variant="body" color="textSecondary">
            {zone.address}
          </AppText>
        ) : null}
        <View style={styles.facts}>
          <View style={styles.fact}>
            <Icon name="scan-outline" size={16} color="textSecondary" />
            <AppText variant="caption" color="textSecondary">
              {t.zoneDetail.radius(formatRadius(zone.radius))}
            </AppText>
          </View>
          <View style={styles.fact}>
            <Icon
              name={TRIGGER_ICONS[zone.trigger]}
              size={16}
              color="textSecondary"
            />
            <AppText variant="caption" color="textSecondary">
              {zone.trigger === "enter"
                ? t.zoneDetail.onEnter
                : zone.trigger === "exit"
                  ? t.zoneDetail.onExit
                  : t.zoneDetail.onBoth}
            </AppText>
          </View>
          <View style={styles.fact}>
            <Icon
              name={
                zone.alertStyle === "alarm"
                  ? "alarm-outline"
                  : "notifications-outline"
              }
              size={16}
              color="textSecondary"
            />
            <AppText variant="caption" color="textSecondary">
              {zone.alertStyle === "alarm"
                ? t.zoneEditor.alarm
                : t.zoneEditor.notification}
            </AppText>
          </View>
        </View>
        {zone.share ? (
          <View style={styles.fact}>
            <Icon
              name={received ? "download-outline" : "share-social-outline"}
              size={16}
              color="primary"
            />
            <AppText
              variant="caption"
              color="primary"
              style={{ fontWeight: "600" }}
            >
              {received
                ? t.share.fromBadge(zone.share.ownerName)
                : t.share.ownerBadge}{" "}
              · {t.share.version(zone.share.version)}
            </AppText>
          </View>
        ) : null}
      </View>

      {/* Received zone: who manages it, and what you can change */}
      {received && zone.share ? (
        <View style={[styles.locked, { backgroundColor: colors.surfaceMuted }]}>
          <View style={styles.titleRow}>
            <Icon name="lock-closed-outline" size={18} color="textSecondary" />
            <AppText
              variant="caption"
              color="textSecondary"
              style={{ flex: 1 }}
            >
              {t.share.lockedNote(zone.share.ownerName)}
            </AppText>
          </View>
          <View style={styles.choice}>
            {(["notification", "alarm"] as const).map((style) => {
              const selected = zone.alertStyle === style;
              return (
                <Pressable
                  key={style}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    // Alarm is Pro (and promo); a zone that already rings may keep it.
                    if (
                      style === "alarm" &&
                      zone.alertStyle !== "alarm" &&
                      !usePlanStore.getState().canUseAlarm()
                    ) {
                      router.push({
                        pathname: "/pro",
                        params: { reason: "alarm" },
                      });
                      return;
                    }
                    void setReceivedAlertStyle(zone, style);
                  }}
                  style={[
                    styles.choiceItem,
                    {
                      borderColor: selected ? colors.primary : colors.border,
                      backgroundColor: selected
                        ? colors.primarySoft
                        : colors.surface,
                    },
                  ]}
                >
                  <Icon
                    name={
                      style === "alarm"
                        ? "alarm-outline"
                        : "notifications-outline"
                    }
                    size={16}
                    color={selected ? "primary" : "textSecondary"}
                  />
                  <AppText
                    variant="caption"
                    color={selected ? "primary" : "text"}
                    style={{ fontWeight: "600" }}
                  >
                    {style === "alarm"
                      ? t.zoneEditor.alarm
                      : t.zoneEditor.notification}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* Checklist or note */}
      {showList ? (
        <View style={{ gap: spacing.sm }}>
          <View style={styles.titleRow}>
            <AppText variant="headline" style={{ flex: 1 }}>
              {t.zoneDetail.alongTheWay}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              {t.zoneDetail.progress(done, total)}
            </AppText>
          </View>
          <View
            style={[styles.track, { backgroundColor: colors.surfaceMuted }]}
          >
            <View
              style={[
                styles.fill,
                {
                  backgroundColor: colors.primary,
                  width: `${Math.round((done / total) * 100)}%`,
                },
              ]}
            />
          </View>
          <ChecklistEditor
            items={zone.checklist}
            onChange={(items) => void updateChecklist(zone.id, items)}
            look="plain"
            readOnlyItems
          />
        </View>
      ) : null}
      {showNote ? (
        <View style={{ gap: spacing.xs }}>
          <AppText variant="headline">{t.zoneDetail.note}</AppText>
          <AppText variant="body">{zone.note}</AppText>
        </View>
      ) : null}
      {!showList && !showNote ? (
        <AppText variant="body" color="textSecondary">
          {t.zoneDetail.emptyContent}
        </AppText>
      ) : null}

      {/* Reminder on/off · directions · own copy — one quiet list */}
      <ListGroup footnote={received ? t.share.makeCopyHint : undefined}>
        <ListItem
          icon={
            zone.alertStyle === "alarm"
              ? "alarm-outline"
              : "notifications-outline"
          }
          iconColor={zone.active ? "primary" : "textTertiary"}
          title={
            zone.active ? t.zoneDetail.activeTitle : t.zoneDetail.pausedTitle
          }
          detail={
            zone.active
              ? t.zoneDetail.activeText(
                  zone.trigger,
                  zone.repeat,
                  zone.alertStyle === "alarm",
                )
              : t.zoneDetail.pausedText
          }
          right={
            <Switch
              value={zone.active}
              onValueChange={(active) => void setZoneActive(zone.id, active)}
              trackColor={{ true: colors.primary, false: colors.border }}
              thumbColor={colors.onPrimary}
              accessibilityLabel={
                zone.active
                  ? t.zoneDetail.activeTitle
                  : t.zoneDetail.pausedTitle
              }
            />
          }
        />
        <ListItem
          icon="navigate-outline"
          title={t.zoneDetail.directions}
          onPress={openDirections}
        />
        {received ? (
          <ListItem
            icon="copy-outline"
            title={t.share.makeCopy}
            onPress={ownCopy}
          />
        ) : null}
      </ListGroup>

      {/* The one main action: share (or send the update) */}
      {received ? null : <ShareButton zone={zone} variant="primary" />}

      <Pressable
        accessibilityRole="button"
        onPress={() => confirmDeleteZone(zone, t, leaveAfterDelete)}
        hitSlop={8}
        style={({ pressed }) => [styles.delete, { opacity: pressed ? 0.5 : 1 }]}
      >
        <AppText variant="body" color="danger" style={{ fontWeight: "500" }}>
          {t.zoneDetail.deleteZone}
        </AppText>
      </Pressable>
    </SheetScreen>
  );
}

/** Icon for each trigger. */
const TRIGGER_ICONS = {
  enter: "enter-outline",
  exit: "exit-outline",
  both: "swap-horizontal-outline",
} as const;

const styles = StyleSheet.create({
  delete: { alignSelf: "center", paddingVertical: spacing.sm },
  editPill: {
    height: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    justifyContent: "center",
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  facts: { flexDirection: "row", flexWrap: "wrap", gap: spacing.lg },
  fact: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  track: { height: 4, borderRadius: 2, overflow: "hidden" },
  fill: { height: 4, borderRadius: 2 },
  locked: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg },
  choice: { flexDirection: "row", gap: spacing.sm },
  choiceItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  distanceChip: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
});
