/**
 * **Simulated rewarded ad** (test mode only: Expo Go, web, or no AdMob).
 * Mounted once in the root layout; `ads.ts → showRewardedAd()` opens it.
 * Counts down 5 seconds, then gives the reward — like a real rewarded ad.
 *
 * @module features/plan/components/TestAdHost
 * @category Feature: Plan
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useT } from '@/i18n/useT';
import { radius, spacing, useTheme } from '@/theme';

import { ADS_LIVE, registerTestAdHost } from '../ads';

const SECONDS = 5;

export function TestAdHost() {
  const t = useT();
  const { colors } = useTheme();
  const [request, setRequest] = useState<{ resolve: (watched: boolean) => void } | null>(null);
  const [left, setLeft] = useState(SECONDS);

  useEffect(() => {
    if (ADS_LIVE) return;
    registerTestAdHost(
      () =>
        new Promise<boolean>((resolve) => {
          setLeft(SECONDS);
          setRequest({ resolve });
        }),
    );
    return () => registerTestAdHost(null);
  }, []);

  // Count down one second at a time; after the last second the ad "ends" with the reward.
  useEffect(() => {
    if (!request) return;
    const timer = setTimeout(() => {
      if (left <= 1) {
        request.resolve(true);
        setRequest(null);
      } else {
        setLeft(left - 1);
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [request, left]);

  function skip() {
    request?.resolve(false);
    setRequest(null);
  }

  return (
    <Modal visible={request !== null} animationType="fade" onRequestClose={skip} statusBarTranslucent>
      <View style={[styles.screen, { backgroundColor: '#0B0C0E' }]}>
        <Pressable onPress={skip} style={styles.close} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.plan.testAdSkip}>
          <Ionicons name="close" size={26} color="#F2EFE8" />
        </Pressable>
        <View style={[styles.card, { borderColor: colors.primary }]}>
          <AppText variant="overline" style={{ color: '#D7BA7D' }}>
            {t.plan.testAdTitle}
          </AppText>
          <AppText variant="body" center style={{ color: '#F2EFE8' }}>
            {t.plan.testAdText}
          </AppText>
          <AppText variant="title" style={{ color: '#F2EFE8' }}>
            {t.plan.testAdCloses(left)}
          </AppText>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.screen },
  close: { position: 'absolute', top: 56, right: 24 },
  card: { borderWidth: 1, borderRadius: radius.xl, padding: spacing.xxl, gap: spacing.md, alignItems: 'center', width: '100%' },
});
