/**
 * **GeoNotice Pro** — the plans screen (modal).
 *
 * Opened from the Plan tab, or when a free limit is reached
 * (`/pro?reason=zones` or `/pro?reason=shares`). Then it first explains the
 * limit kindly, says that nothing is deleted, and offers the free way out:
 * a short rewarded ad.
 *
 * Route: `src/app/pro.tsx`.
 *
 * @module features/plan/PaywallScreen
 * @category Feature: Plan
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, Icon } from '@/components/ui';
import { useT } from '@/i18n/useT';
import { radius, spacing, useTheme } from '@/theme';

import { fetchPackages, type ProPackage } from './billing';
import { RewardedButton } from './components/RewardedButton';
import { PLAN_CONFIG } from './planConfig';
import { usePlanStore, usePlanSummary } from './planStore';

export default function PaywallScreen() {
  const t = useT();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { reason } = useLocalSearchParams<{ reason?: 'zones' | 'shares' }>();
  const summary = usePlanSummary();
  const buy = usePlanStore((state) => state.buy);
  const restore = usePlanStore((state) => state.restore);

  const [packages, setPackages] = useState<ProPackage[]>([]);
  const [selected, setSelected] = useState<ProPackage['id']>('yearly');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void fetchPackages().then(setPackages);
  }, []);

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  async function subscribe() {
    setBusy(true);
    const result = await buy(selected);
    setBusy(false);
    if (result === 'pro') {
      Alert.alert(t.plan.purchaseDone);
      close();
    } else if (result === 'failed') Alert.alert(t.plan.purchaseFailed);
  }

  async function restorePurchase() {
    setBusy(true);
    const result = await restore();
    setBusy(false);
    if (result === 'pro') {
      Alert.alert(t.plan.purchaseDone);
      close();
    } else Alert.alert(result === 'failed' ? t.plan.purchaseFailed : t.plan.restoreNone);
  }

  const reasonText = reason === 'zones' ? t.plan.reasonZones(PLAN_CONFIG.free.maxZones) : reason === 'shares' ? t.plan.reasonShares(PLAN_CONFIG.free.sharesPerDay) : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xxl }]}>
        <Pressable onPress={close} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.common.cancel} style={styles.close}>
          <Icon name="close" size={26} color="textSecondary" />
        </Pressable>

        {/* Crest */}
        <View style={{ alignItems: 'center', gap: spacing.md }}>
          <View style={[styles.crest, { borderColor: colors.primary }]}>
            <Icon name="diamond-outline" size={30} color="primary" />
          </View>
          <AppText variant="display" center>
            {t.plan.title}
          </AppText>
          <AppText variant="body" color="textSecondary" center>
            {t.plan.tagline}
          </AppText>
        </View>

        {/* Why this screen opened (a free limit) */}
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

        {/* Perks */}
        <View style={{ gap: spacing.md }}>
          {t.plan.perks.map((perk) => (
            <View key={perk} style={styles.perk}>
              <Icon name="checkmark" size={18} color="primary" />
              <AppText variant="body">{perk}</AppText>
            </View>
          ))}
        </View>

        {/* Plans */}
        <View style={{ gap: spacing.sm }}>
          {packages.map((pkg) => {
            const isSelected = pkg.id === selected;
            return (
              <Pressable
                key={pkg.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}
                onPress={() => setSelected(pkg.id)}
                style={[styles.option, { borderColor: isSelected ? colors.primary : colors.border, backgroundColor: colors.surface }]}>
                <View style={[styles.radio, { borderColor: isSelected ? colors.primary : colors.border }]}>
                  {isSelected ? <View style={[styles.radioDot, { backgroundColor: colors.primary }]} /> : null}
                </View>
                <View style={{ flex: 1 }}>
                  <AppText variant="headline">{pkg.id === 'yearly' ? t.plan.yearly : t.plan.monthly}</AppText>
                  <AppText variant="caption" color="textSecondary">
                    {pkg.id === 'yearly' ? t.plan.perYear(pkg.price) : t.plan.perMonth(pkg.price)}
                  </AppText>
                </View>
                {pkg.id === 'yearly' ? (
                  <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                    <AppText variant="overline" style={{ color: colors.onPrimary, fontSize: 10 }}>
                      {t.plan.bestValue}
                    </AppText>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>

        <View style={{ gap: spacing.sm }}>
          <Button title={t.plan.subscribe} onPress={() => void subscribe()} loading={busy} />
          <AppText variant="caption" color="textTertiary" center>
            {t.plan.cancelAnytime}
          </AppText>
          {summary.testMode ? (
            <AppText variant="caption" color="warning" center>
              {t.plan.testMode}
            </AppText>
          ) : null}
        </View>

        {/* The free way: a short rewarded ad */}
        {reason ? (
          <View style={{ gap: spacing.sm }}>
            <AppText variant="overline" color="textSecondary">
              {t.plan.orFree}
            </AppText>
            <RewardedButton reward={reason === 'zones' ? 'zone' : 'share'} onRewarded={() => {
              Alert.alert(t.plan.rewarded);
              close();
            }} />
          </View>
        ) : null}

        <View style={styles.links}>
          <Pressable onPress={() => void restorePurchase()} hitSlop={8} accessibilityRole="button">
            <AppText variant="caption" color="textSecondary" style={{ fontWeight: '600' }}>
              {t.plan.restore}
            </AppText>
          </Pressable>
          <AppText variant="caption" color="textTertiary">·</AppText>
          <Pressable onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'terms' } })} hitSlop={8} accessibilityRole="link">
            <AppText variant="caption" color="textSecondary">{t.about.terms}</AppText>
          </Pressable>
          <AppText variant="caption" color="textTertiary">·</AppText>
          <Pressable onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacy' } })} hitSlop={8} accessibilityRole="link">
            <AppText variant="caption" color="textSecondary">{t.about.privacy}</AppText>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.screen, gap: spacing.xxl },
  close: { alignSelf: 'flex-end' },
  crest: { width: 72, height: 72, borderRadius: 36, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  reason: { borderRadius: radius.lg, padding: spacing.lg, gap: spacing.xs },
  perk: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1.5 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 12, height: 12, borderRadius: 6 },
  badge: { borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 3 },
  links: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
});
