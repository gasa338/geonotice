/**
 * A thin usage bar: "Zones  3 / 5".
 *
 * @module features/plan/components/UsageMeter
 * @category Feature: Plan
 */
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useT } from '@/i18n/useT';
import { spacing, useTheme } from '@/theme';

export function UsageMeter({ label, used, max }: { label: string; used: number; max: number }) {
  const t = useT();
  const { colors } = useTheme();
  const unlimited = !Number.isFinite(max);
  const share = unlimited ? 0 : Math.min(1, used / Math.max(1, max));
  const full = !unlimited && used >= max;
  return (
    <View style={{ gap: spacing.xs }}>
      <View style={styles.row}>
        <AppText variant="caption" color="textSecondary">
          {label}
        </AppText>
        <AppText variant="caption" color={full ? 'warning' : 'text'} style={{ fontWeight: '600' }}>
          {unlimited ? t.plan.unlimited : t.plan.usage(used, max)}
        </AppText>
      </View>
      {!unlimited ? (
        <View style={[styles.track, { backgroundColor: colors.surfaceMuted }]}>
          <View style={[styles.fill, { width: `${share * 100}%`, backgroundColor: full ? colors.warning : colors.primary }]} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  track: { height: 4, borderRadius: 2, overflow: 'hidden' },
  fill: { height: 4, borderRadius: 2 },
});
