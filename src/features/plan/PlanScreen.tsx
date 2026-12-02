/**
 * **Your plan** — promo / free / Pro, today's usage, the free extras
 * (rewarded ads) and the way to Pro. In test mode: tools to try every state.
 *
 * Route: `src/app/(tabs)/plan.tsx` (section "plan").
 *
 * @module features/plan/PlanScreen
 * @category Feature: Plan
 */
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { SheetScreen } from '@/components/SheetScreen';
import { AppText, Button, Card, Icon } from '@/components/ui';
import { useT } from '@/i18n/useT';
import { isInTabBar } from '@/navigation/features';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, useTheme } from '@/theme';

import { RewardedButton } from './components/RewardedButton';
import { UsageMeter } from './components/UsageMeter';
import { usePlanStore, usePlanSummary } from './planStore';

export default function PlanScreen() {
  const t = useT();
  const { colors } = useTheme();
  const tabBar = useAppStore((state) => state.settings.tabBar);
  const summary = usePlanSummary();
  const testEndTrial = usePlanStore((state) => state.testEndTrial);
  const testSetPro = usePlanStore((state) => state.testSetPro);

  const statusLabel = summary.status === 'pro' ? t.plan.statusPro : summary.status === 'trial' ? t.plan.statusTrial : t.plan.statusFree;
  const statusText = summary.status === 'pro' ? t.plan.proText : summary.status === 'trial' ? t.plan.trialText : t.plan.freeText;

  return (
    <SheetScreen backLabel={isInTabBar(tabBar, 'plan') ? undefined : t.more.back} mapHeight={150}>
      <AppText variant="display">{t.plan.title}</AppText>

      {/* Status */}
      <View style={[styles.status, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
        <View style={styles.statusHeader}>
          <Icon name="diamond-outline" size={20} color="primary" />
          <AppText variant="overline" color="primary">
            {statusLabel}
          </AppText>
        </View>
        {summary.status === 'trial' ? <AppText variant="title">{t.plan.trialDays(summary.trialDaysLeft)}</AppText> : null}
        <AppText variant="body" color="textSecondary">
          {statusText}
        </AppText>
      </View>

      {/* Usage */}
      <Card style={{ gap: spacing.lg }}>
        <UsageMeter label={t.plan.zones} used={summary.ownZones} max={summary.maxZones} />
        <UsageMeter label={t.plan.shares} used={summary.sharesToday} max={summary.maxSharesToday} />
      </Card>

      {/* Free extras (only on the free plan) */}
      {summary.status === 'free' ? (
        <View style={{ gap: spacing.sm }}>
          <RewardedButton reward="zone" />
          <RewardedButton reward="share" />
        </View>
      ) : null}

      {summary.status !== 'pro' ? <Button title={t.plan.seePro} icon="diamond-outline" onPress={() => router.push('/pro')} /> : null}

      {/* Test tools */}
      {summary.testMode ? (
        <View style={{ gap: spacing.sm }}>
          <AppText variant="overline" color="warning">
            {t.plan.testTools}
          </AppText>
          <AppText variant="caption" color="textSecondary">
            {t.plan.testMode}
          </AppText>
          <View style={styles.testRow}>
            <View style={{ flex: 1 }}>
              <Button
                title={summary.trialDaysLeft > 0 ? t.plan.testEndTrial : t.plan.testRestartTrial}
                size="small"
                variant="secondary"
                onPress={() => void testEndTrial(summary.trialDaysLeft > 0)}
              />
            </View>
            {summary.status === 'pro' ? (
              <View style={{ flex: 1 }}>
                <Button title={t.plan.testRemovePro} size="small" variant="secondary" onPress={() => void testSetPro(false)} />
              </View>
            ) : null}
          </View>
        </View>
      ) : null}
    </SheetScreen>
  );
}

const styles = StyleSheet.create({
  status: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.xl, gap: spacing.sm },
  statusHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  testRow: { flexDirection: 'row', gap: spacing.sm },
});
