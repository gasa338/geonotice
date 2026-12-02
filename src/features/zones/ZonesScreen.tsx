/**
 * **My zones** — every zone in one calm list, nearest first, with quiet
 * filters All · Active · Paused and a "+" for a new zone.
 *
 * Route: `src/app/(tabs)/zones/index.tsx`.
 *
 * @module features/zones/ZonesScreen
 * @category Feature: Zones
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ZoneMark } from '@/components/Logo';
import { TabPage } from '@/components/TabPage';
import { AppText, Button, Icon } from '@/components/ui';
import { usePosition } from '@/hooks/usePosition';
import { useT } from '@/i18n/useT';
import { useAppStore } from '@/store/useAppStore';
import { spacing, useTheme } from '@/theme';
import { distanceMeters } from '@/utils/geo';

import { ZoneRow } from './components/ZoneRow';

type Filter = 'all' | 'active' | 'paused';

/** Opens the editor for a new zone. */
function newZone() {
  router.push({ pathname: '/edit-zone/[id]', params: { id: 'new' } });
}

export default function ZonesScreen() {
  const t = useT();
  const { colors } = useTheme();
  const position = usePosition();
  const zones = useAppStore((state) => state.zones);
  const [filter, setFilter] = useState<Filter>('all');

  const filtered = zones
    .filter((zone) => (filter === 'all' ? true : filter === 'active' ? zone.active : !zone.active))
    .sort((a, b) => (position ? distanceMeters(position, a) - distanceMeters(position, b) : 0));

  const filters: { value: Filter; label: string }[] = [
    { value: 'all', label: t.zones.filterAll },
    { value: 'active', label: t.zones.filterActive },
    { value: 'paused', label: t.zones.filterPaused },
  ];

  const addButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.map.newZone}
      onPress={newZone}
      hitSlop={8}
      style={({ pressed }) => [styles.add, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}>
      <Icon name="add" size={24} color="onPrimary" />
    </Pressable>
  );

  // No zones at all: a quiet invitation instead of an empty list.
  if (zones.length === 0) {
    return (
      <TabPage title={t.zones.title}>
        <View style={styles.empty}>
          <ZoneMark size={56} />
          <AppText variant="title" center>
            {t.zones.emptyTitle}
          </AppText>
          <AppText variant="body" color="textSecondary" center>
            {t.zones.emptyText}
          </AppText>
          <Button title={t.map.newZone} icon="add" onPress={newZone} />
        </View>
      </TabPage>
    );
  }

  return (
    <TabPage title={t.zones.title} subtitle={t.zones.subtitle(zones.length)} right={addButton}>
      {/* Quiet text filters */}
      <View style={styles.filters}>
        {filters.map((option) => {
          const selected = filter === option.value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => setFilter(option.value)}
              style={[styles.filter, { borderBottomColor: selected ? colors.primary : 'transparent' }]}>
              <AppText variant="body" color={selected ? 'text' : 'textTertiary'} style={{ fontWeight: selected ? '600' : '500' }}>
                {option.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {filtered.length === 0 ? (
        <AppText variant="body" color="textSecondary">
          {t.zones.emptyFiltered}
        </AppText>
      ) : (
        <View>
          {filtered.map((zone, index) => (
            <View key={zone.id}>
              {index > 0 ? <View style={[styles.hairline, { backgroundColor: colors.border }]} /> : null}
              <ZoneRow zone={zone} position={position} onPress={() => router.push({ pathname: '/zones/[id]', params: { id: zone.id } })} />
            </View>
          ))}
        </View>
      )}
    </TabPage>
  );
}

const styles = StyleSheet.create({
  add: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  filters: { flexDirection: 'row', gap: spacing.xl, marginBottom: -spacing.sm },
  filter: { paddingBottom: spacing.xs, borderBottomWidth: 1.5 },
  hairline: { height: StyleSheet.hairlineWidth },
  empty: { alignItems: 'center', gap: spacing.md, paddingTop: spacing.xxxl, paddingHorizontal: spacing.lg },
});
