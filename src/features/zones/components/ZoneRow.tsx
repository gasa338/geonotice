/**
 * @module features/zones/components/ZoneRow
 * @category Feature: Zones
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon, IconTile } from '@/components/ui';
import type { Zone } from '@/data/types';
import { useT } from '@/i18n/useT';
import { spacing, useTheme } from '@/theme';
import { distanceMeters, formatDistance, type LatLng } from '@/utils/geo';

import { openZoneMenu } from '../zoneActions';
import { ZONE_KINDS, zoneColor, zoneSubtitle } from '../zoneVisuals';

/** Props of {@link ZoneRow}. */
export interface ZoneRowProps {
  zone: Zone;
  /** The user's position, for the distance on the right (optional). */
  position: LatLng | null;
  onPress: () => void;
  /** Show the "⋯" button (Edit · Delete). Default true. */
  showMenu?: boolean;
}

/**
 * One zone in a list (design: "Tvoja mesta"):
 * type icon · name · (shared badge) subtitle · distance · status ("In zone" / "Active" / "Paused") · "⋯".
 *
 * Tap the row → zone details. Long-press → Edit / Delete.
 */
export function ZoneRow({ zone, position, onPress, showMenu = true }: ZoneRowProps) {
  const t = useT();
  const { colors } = useTheme();
  const color = zoneColor(zone, colors.primary);

  const distance = position ? distanceMeters(position, zone) : null;
  const isInside = distance !== null && distance <= zone.radius;

  // Only say something when it matters: "In zone" or "Paused". Active is the normal state.
  const statusText = !zone.active ? t.zoneRow.paused : isInside ? t.zoneRow.inZone : null;

  return (
    <View style={styles.wrapper}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={zone.name}
        onPress={onPress}
        onLongPress={showMenu ? () => openZoneMenu(zone, t) : undefined}
        style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : zone.active ? 1 : 0.65 }]}>
        <IconTile name={ZONE_KINDS[zone.kind].icon} color={color} size={42} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="headline" numberOfLines={1}>
            {zone.name}
          </AppText>
          <View style={styles.status}>
            {zone.share ? <Icon name={zone.share.role === 'owner' ? 'share-social-outline' : 'download-outline'} size={12} color="primary" /> : null}
            <AppText variant="caption" color="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
              {zone.share?.role === 'received' ? `${t.share.fromBadge(zone.share.ownerName)} · ` : ''}
              {zoneSubtitle(zone, t)}
            </AppText>
          </View>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          {distance !== null ? (
            <AppText variant="caption" color="textSecondary" style={{ fontWeight: '500' }}>
              {formatDistance(distance)}
            </AppText>
          ) : null}
          {statusText ? (
            <AppText variant="caption" color={isInside && zone.active ? 'primary' : 'textTertiary'} style={{ fontSize: 12 }}>
              {statusText}
            </AppText>
          ) : null}
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flexDirection: 'row', alignItems: 'center' },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  status: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});
