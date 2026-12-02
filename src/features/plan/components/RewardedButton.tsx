/**
 * "+1 zone — watch a short ad" / "+1 share today — watch a short ad".
 * Shows how many ads are left today; disabled when none.
 *
 * @module features/plan/components/RewardedButton
 * @category Feature: Plan
 */
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon } from '@/components/ui';
import { useT } from '@/i18n/useT';
import { radius, spacing, useTheme } from '@/theme';

import { usePlanStore, usePlanSummary, type AdReward } from '../planStore';

export function RewardedButton({ reward, onRewarded }: { reward: AdReward; onRewarded?: () => void }) {
  const t = useT();
  const { colors } = useTheme();
  const summary = usePlanSummary();
  const watchAdFor = usePlanStore((state) => state.watchAdFor);
  const [busy, setBusy] = useState(false);

  const blocked = summary.adsLeftToday <= 0 || (reward === 'zone' && !summary.canEarnZone);
  const hint = summary.adsLeftToday <= 0 ? t.plan.noAdsLeft : reward === 'zone' && !summary.canEarnZone ? t.plan.zonesMaxed : `${t.plan.watchAdHint} · ${t.plan.adsLeft(summary.adsLeftToday).toLowerCase()}`;

  async function watch() {
    setBusy(true);
    const rewarded = await watchAdFor(reward);
    setBusy(false);
    if (rewarded) onRewarded?.();
    else Alert.alert(t.plan.adFailed);
  }

  return (
    <Pressable
      accessibilityRole="button"
      disabled={blocked || busy}
      onPress={() => void watch()}
      style={({ pressed }) => [styles.button, { borderColor: colors.border, opacity: blocked ? 0.5 : pressed || busy ? 0.7 : 1 }]}>
      <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
        <Icon name="play" size={16} color="primary" />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="headline" style={{ fontSize: 15 }}>
          {reward === 'zone' ? t.plan.watchAdZone : t.plan.watchAdShare}
        </AppText>
        <AppText variant="caption" color="textSecondary">
          {hint}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth * 2 },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
