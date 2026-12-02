/**
 * **Choose your plan** — GeoNotice Plus and GeoNotice Pro, monthly or yearly.
 *
 * Opened from the Plan screen, or when a limit is reached
 * (`/pro?reason=zones|shares|alarm`). Then it also says why, promises that
 * nothing is deleted, and offers the free way: a short ad (+1).
 *
 * Route: `src/app/pro.tsx` (modal).
 *
 * @module features/plan/PaywallScreen
 * @category Feature: Plan
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, Icon, SegmentedControl } from '@/components/ui';
import { useT } from '@/i18n/useT';
import { radius, spacing, useTheme } from '@/theme';

import { fetchPackages, type PlanPackage } from './billing';
import { RewardedButton } from './components/RewardedButton';
import { PLAN_CONFIG, type Period, type Tier } from './planConfig';
import { usePlanStore, usePlanSummary } from './planStore';

type Reason = 'zones' | 'shares' | 'alarm';

export default function PaywallScreen() {
  const t = useT();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { reason } = useLocalSearchParams<{ reason?: Reason }>();
  const summary = usePlanSummary();
  const buy = usePlanStore((state) => state.buy);
  const restore = usePlanStore((state) => state.restore);

  const [packages, setPackages] = useState<PlanPackage[]>([]);
  const [period, setPeriod] = useState<Period>('yearly');
  // Alarm is Pro-only, so then Pro is pre-selected; otherwise Pro too (the recommended one).
  const [tier, setTier] = useState<Tier>('pro');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void fetchPackages().then(setPackages);
  }, []);

  const price = (forTier: Tier, forPeriod: Period) => packages.find((p) => p.tier === forTier && p.period === forPeriod);

  // "Save 44%" — yearly vs. twelve months (Pro prices).
  const monthlyPro = price('pro', 'monthly');
  const yearlyPro = price('pro', 'yearly');
  const savePercent = monthlyPro && yearlyPro ? Math.round((1 - yearlyPro.amount / (monthlyPro.amount * 12)) * 100) : 0;

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  async function subscribe() {
    setBusy(true);
    const result = await buy(tier, period);
    setBusy(false);
    if (result === 'plus' || result === 'pro') {
      Alert.alert(t.plan.purchaseDone(t.plan.tiers[result].name));
      close();
    } else if (result === 'failed') Alert.alert(t.plan.purchaseFailed);
  }

  async function restorePurchase() {
    setBusy(true);
    const result = await restore();
    setBusy(false);
    if (result === 'plus' || result === 'pro') {
      Alert.alert(t.plan.purchaseDone(t.plan.tiers[result].name));
      close();
    } else Alert.alert(result === 'failed' ? t.plan.purchaseFailed : t.plan.restoreNone);
  }

  const reasonText =
    reason === 'zones'
      ? t.plan.reasonZones(summary.maxZones)
      : reason === 'shares'
        ? t.plan.reasonShares(summary.maxSharesToday)
        : reason === 'alarm'
          ? t.plan.reasonAlarm
          : null;

  const perks: Record<Tier, string[]> = {
    plus: t.plan.tiers.plus.perks(PLAN_CONFIG.limits.plus.zones, PLAN_CONFIG.limits.plus.sharesPerDay),
    pro: t.plan.tiers.pro.perks,
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxl }]}>
        <Pressable onPress={close} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.common.close} style={styles.close}>
          <Icon name="close" size={24} color="textSecondary" />
        </Pressable>

        <View style={{ gap: spacing.sm }}>
          <AppText variant="display">{t.plan.paywallTitle}</AppText>
          <AppText variant="body" color="textSecondary">
            {t.plan.paywallTagline}
          </AppText>
        </View>

        {reasonText ? (
          <View style={[styles.reason, { backgroundColor: colors.surfaceMuted }]}>
            <AppText variant="body" style={{ fontWeight: '600' }}>
              {reasonText}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              {t.plan.keepNote}
            </AppText>
          </View>
        ) : null}

        <SegmentedControl
          value={period}
          options={[
            { value: 'monthly', label: t.plan.monthly },
            { value: 'yearly', label: savePercent > 0 ? `${t.plan.yearly} · −${savePercent}%` : t.plan.yearly },
          ]}
          onChange={(value) => setPeriod(value as Period)}
        />

        {/* The two tiers */}
        <View style={{ gap: spacing.md }}>
          {(['pro', 'plus'] as Tier[]).map((option) => {
            const selected = tier === option;
            const current = summary.status === option;
            const pkg = price(option, period);
            return (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => setTier(option)}
                style={[
                  styles.tier,
                  { backgroundColor: colors.surface, borderColor: selected ? colors.primary : colors.border, borderWidth: selected ? 1.5 : StyleSheet.hairlineWidth },
                ]}>
                <View style={styles.tierHead}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={styles.nameRow}>
                      <AppText variant="title">{t.plan.tiers[option].name}</AppText>
                      {option === 'pro' ? (
                        <AppText variant="overline" color="primary">
                          {t.plan.recommended}
                        </AppText>
                      ) : null}
                      {current ? (
                        <AppText variant="overline" color="success">
                          {t.plan.current}
                        </AppText>
                      ) : null}
                    </View>
                    <AppText variant="caption" color="textSecondary">
                      {t.plan.tiers[option].tagline}
                    </AppText>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <AppText variant="headline">{pkg?.price ?? '—'}</AppText>
                    <AppText variant="caption" color="textTertiary">
                      {period === 'monthly' ? t.plan.perMonthShort : t.plan.perYearShort}
                    </AppText>
                  </View>
                </View>
                <View style={{ gap: spacing.xs }}>
                  {perks[option].map((perk) => (
                    <View key={perk} style={styles.perk}>
                      <Icon name="checkmark" size={16} color="primary" />
                      <AppText variant="caption">{perk}</AppText>
                    </View>
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={{ gap: spacing.sm }}>
          <Button
            title={t.plan.subscribeTo(t.plan.tiers[tier].name)}
            loading={busy}
            disabled={summary.status === tier || !price(tier, period)}
            onPress={() => void subscribe()}
          />
          <AppText variant="caption" color="textTertiary" center>
            {t.plan.cancelAnytime}
          </AppText>
          {summary.testMode ? (
            <AppText variant="caption" color="warning" center>
              {t.plan.testMode}
            </AppText>
          ) : null}
        </View>

        {/* The free way */}
        {(reason === 'zones' || reason === 'shares') && summary.adsAvailable ? (
          <View style={{ gap: spacing.sm }}>
            <AppText variant="overline" color="textTertiary">
              {t.plan.orFree}
            </AppText>
            <RewardedButton reward={reason === 'zones' ? 'zone' : 'share'} onRewarded={close} />
          </View>
        ) : null}

        <View style={styles.links}>
          <Pressable onPress={() => void restorePurchase()} hitSlop={8} accessibilityRole="button">
            <AppText variant="caption" color="textSecondary">
              {t.plan.restore}
            </AppText>
          </Pressable>
          <AppText variant="caption" color="textTertiary">
            ·
          </AppText>
          <Pressable onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'terms' } })} hitSlop={8} accessibilityRole="link">
            <AppText variant="caption" color="textSecondary">
              {t.about.terms}
            </AppText>
          </Pressable>
          <AppText variant="caption" color="textTertiary">
            ·
          </AppText>
          <Pressable onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacy' } })} hitSlop={8} accessibilityRole="link">
            <AppText variant="caption" color="textSecondary">
              {t.about.privacy}
            </AppText>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.screen, gap: spacing.xl },
  close: { alignSelf: 'flex-end', width: 40, height: 40, alignItems: 'flex-end', justifyContent: 'center' },
  reason: { borderRadius: radius.lg, padding: spacing.lg, gap: spacing.xs },
  tier: { borderRadius: radius.xl, padding: spacing.lg, gap: spacing.md },
  tierHead: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  nameRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm, flexWrap: 'wrap' },
  perk: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  links: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
});
