/**
 * **Shared** — zones you shared (with "Send update" when you changed them)
 * and zones others sent you, plus "Paste a shared zone".
 *
 * Route: `src/app/(tabs)/shared.tsx` (section "shared").
 *
 * @module features/share/SharedScreen
 * @category Feature: Share
 */
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { SheetScreen } from '@/components/SheetScreen';
import { AppText, Divider, Icon, IconTile } from '@/components/ui';
import type { Zone } from '@/data/types';
import { ZONE_KINDS } from '@/features/zones/zoneVisuals';
import { formatDateTime } from '@/i18n/dictionaries';
import { useLanguage, useT } from '@/i18n/useT';
import { isInTabBar } from '@/navigation/features';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, useTheme } from '@/theme';

import { ShareButton } from './components/ShareButton';

/** One zone row: icon · name · "v3 · last sent …" / "From Dragan · v3". */
function SharedRow({ zone }: { zone: Zone }) {
  const t = useT();
  const language = useLanguage();
  const { colors } = useTheme();
  const share = zone.share!;
  const kind = ZONE_KINDS[zone.kind];
  const unsent = share.role === 'owner' && (share.sentVersion ?? 0) < share.version;
  const detail =
    share.role === 'owner'
      ? [t.share.version(share.version), share.lastLinkAt ? t.share.lastSent(formatDateTime(share.lastLinkAt, language)) : null].filter(Boolean).join(' · ')
      : `${t.share.fromBadge(share.ownerName)} · ${t.share.version(share.version)}`;

  return (
    <View style={{ gap: spacing.sm, paddingVertical: spacing.md }}>
      <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/zones/[id]', params: { id: zone.id } })} style={styles.row}>
        <IconTile name={kind.icon} color={kind.color ?? undefined} size={44} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="headline" numberOfLines={1}>
            {zone.name}
          </AppText>
          <AppText variant="caption" color="textSecondary" numberOfLines={1}>
            {detail}
          </AppText>
        </View>
        {unsent ? <View style={[styles.dot, { backgroundColor: colors.primary }]} /> : null}
        <Icon name="chevron-forward" size={18} color="textTertiary" />
      </Pressable>
      {unsent ? <ShareButton zone={zone} size="small" variant="primary" /> : null}
    </View>
  );
}

export default function SharedScreen() {
  const t = useT();
  const { colors } = useTheme();
  const zones = useAppStore((state) => state.zones);
  const tabBar = useAppStore((state) => state.settings.tabBar);
  const mine = zones.filter((zone) => zone.share?.role === 'owner');
  const received = zones.filter((zone) => zone.share?.role === 'received');

  return (
    <SheetScreen backLabel={isInTabBar(tabBar, 'shared') ? undefined : t.more.back} mapHeight={150}>
      <View style={{ gap: spacing.xs }}>
        <AppText variant="display">{t.share.title}</AppText>
        <AppText variant="body" color="textSecondary">
          {t.share.subtitle}
        </AppText>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/share')}
        style={({ pressed }) => [styles.paste, { borderColor: colors.primary, opacity: pressed ? 0.8 : 1 }]}>
        <Icon name="clipboard-outline" size={22} color="primary" />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="headline" color="primary">
            {t.share.paste}
          </AppText>
          <AppText variant="caption" color="textSecondary">
            {t.share.pasteHint}
          </AppText>
        </View>
      </Pressable>

      {mine.length === 0 && received.length === 0 ? (
        <View style={{ gap: spacing.sm }}>
          <AppText variant="title">{t.share.emptyTitle}</AppText>
          <AppText variant="body" color="textSecondary">
            {t.share.emptyText}
          </AppText>
        </View>
      ) : null}

      {mine.length > 0 ? (
        <View>
          <AppText variant="overline" color="textSecondary">
            {t.share.byMe}
          </AppText>
          {mine.map((zone, index) => (
            <View key={zone.id}>
              {index > 0 ? <Divider /> : null}
              <SharedRow zone={zone} />
            </View>
          ))}
        </View>
      ) : null}

      {received.length > 0 ? (
        <View>
          <AppText variant="overline" color="textSecondary">
            {t.share.received}
          </AppText>
          {received.map((zone, index) => (
            <View key={zone.id}>
              {index > 0 ? <Divider /> : null}
              <SharedRow zone={zone} />
            </View>
          ))}
        </View>
      ) : null}
    </SheetScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  dot: { width: 8, height: 8, borderRadius: 4 },
  paste: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed', padding: spacing.lg },
});
