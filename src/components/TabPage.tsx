/**
 * @module components/TabPage
 * @category App components
 */
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n/useT';
import { spacing, useTheme } from '@/theme';

import { AppText, Icon } from './ui';

/** Props of {@link TabPage}. */
export interface TabPageProps {
  /** Big serif title ("My zones", "Settings"). */
  title: string;
  /** One quiet line under the title. */
  subtitle?: string;
  /** Show a "←" back button above the title (screens opened from "More"). */
  back?: boolean;
  /** Small element on the right of the title (e.g. a counter or a "+" button). */
  right?: ReactNode;
  /** Fixed bar at the bottom (e.g. "New zone"). */
  footer?: ReactNode;
  children: ReactNode;
}

/**
 * The calm page used by list and settings screens: no map, lots of air,
 * a big serif title and the content under it.
 *
 * ```
 *  ←                        (only with `back`)
 *  My zones            3
 *  quiet subtitle
 *
 *  content (scrolls)
 * ─────────────────────────
 *  footer (optional)
 * ```
 *
 * The map lives only where it matters (the Map tab, zone details and the
 * zone editor), so these screens stay light and easy to read.
 */
export function TabPage({ title, subtitle, back, right, footer, children }: TabPageProps) {
  const t = useT();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/more');
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + spacing.lg, paddingHorizontal: spacing.screen, paddingBottom: spacing.xxxl, gap: spacing.xxl }}>
        <View style={{ gap: spacing.sm }}>
          {back ? (
            <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.common.back} style={styles.back}>
              <Icon name="chevron-back" size={24} color="text" />
            </Pressable>
          ) : null}
          <View style={styles.titleRow}>
            <AppText variant="display" style={{ flex: 1 }}>
              {title}
            </AppText>
            {right}
          </View>
          {subtitle ? (
            <AppText variant="body" color="textSecondary">
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {children}
      </ScrollView>
      {footer ? <View style={[styles.footer, { borderTopColor: colors.border, backgroundColor: colors.background }]}>{footer}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  back: { width: 40, height: 40, marginLeft: -8, justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  footer: { paddingHorizontal: spacing.screen, paddingVertical: spacing.md, borderTopWidth: StyleSheet.hairlineWidth },
});
