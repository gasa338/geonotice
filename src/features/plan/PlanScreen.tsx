/**
 * **Your plan** — where you are (Promo · Free · Plus · Pro), what you used,
 * and the free way to get one more (a short ad the user chooses to watch).
 *
 * Route: `src/app/(tabs)/plan.tsx` (opened from "More").
 *
 * @module features/plan/PlanScreen
 * @category Feature: Plan
 */
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { TabPage } from '@/components/TabPage';
import { AppText, Button } from '@/components/ui';
import { DEV_TOOLS } from '@/config/devTools';
import { useT } from '@/i18n/useT';
import { radius, spacing, useTheme } from '@/theme';

import { RewardedButton } from './components/RewardedButton';
import { UsageMeter } from './components/UsageMeter';
import { usePlanStore, usePlanSummary } from './planStore';
import { usePlanTexts } from './usePlanTexts';

export default function PlanScreen() {
  const t = useT();
  const { colors } = useTheme();
  const summary = usePlanSummary();
  const texts = usePlanTexts();
  const testEndPromo = usePlanStore((state) => state.testEndPromo);
  const testSetTier = usePlanStore((state) => state.testSetTier);

  return (
    <TabPage title={t.plan.title} back>
      {/* Where you are */}
      <View style={[styles.hero, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="overline" color="primary">
          {texts.statusName}
        </AppText>
        {summary.status === 'promo' ? <AppText variant="title">{t.plan.promoDays(summary.promoDaysLeft)}</AppText> : null}
        <AppText variant="body" color="textSecondary">
          {texts.statusText}
        </AppText>
        <View style={[styles.meters, { borderTopColor: colors.border }]}>
          <UsageMeter label={t.plan.zones} used={summary.ownZones} max={summary.maxZones} />
          <UsageMeter label={t.plan.shares} used={summary.sharesToday} max={summary.maxSharesToday} />
        </View>
      </View>

      {/* One more, for free */}
      {summary.adsAvailable ? (
        <View style={{ gap: spacing.sm }}>
          <AppText variant="overline" color="textTertiary">
            {t.plan.orFree}
          </AppText>
          <RewardedButton reward="zone" />
          <RewardedButton reward="share" />
        </View>
      ) : null}

      {summary.status !== 'pro' ? <Button title={t.plan.seePlans} onPress={() => router.push('/pro')} /> : null}

      {/* Test tools (test mode + developer build only) */}
      {DEV_TOOLS && summary.testMode ? (
        <View style={{ gap: spacing.sm }}>
          <AppText variant="overline" color="warning">
            {t.plan.testTools}
          </AppText>
          <AppText variant="caption" color="textSecondary">
            {t.plan.testMode}
          </AppText>
          <View style={styles.tools}>
            <Button
              title={summary.promoDaysLeft > 0 ? t.plan.testEndPromo : t.plan.testRestartPromo}
              size="small"
              variant="secondary"
              onPress={() => void testEndPromo(summary.promoDaysLeft > 0)}
            />
            {summary.status === 'plus' || summary.status === 'pro' ? (
              <Button title={t.plan.testRemoveTier} size="small" variant="secondary" onPress={() => void testSetTier(null)} />
            ) : null}
          </View>
        </View>
      ) : null}
    </TabPage>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.xl, borderWidth: StyleSheet.hairlineWidth, padding: spacing.xl, gap: spacing.sm },
  meters: { gap: spacing.md, marginTop: spacing.sm, paddingTop: spacing.lg, borderTopWidth: StyleSheet.hairlineWidth },
  tools: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
