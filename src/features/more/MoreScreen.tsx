/**
 * **More** — the last tab (design: "Više").
 *
 * The plan card, then two quiet lists: Settings and Add a shared zone;
 * Help, About, Terms and Privacy. At the bottom, the promise that zones
 * stay on the phone, and the version.
 *
 * Route: `src/app/(tabs)/more.tsx`.
 *
 * @module features/more/MoreScreen
 * @category Feature: More
 */
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ZoneMark } from '@/components/Logo';
import { TabPage } from '@/components/TabPage';
import { AppText, Icon, ListGroup, ListItem } from '@/components/ui';
import { usePlanTexts } from '@/features/plan/usePlanTexts';
import { useT } from '@/i18n/useT';
import { radius, spacing, useTheme } from '@/theme';
import { APP_VERSION } from '@/utils/runtime';

export default function MoreScreen() {
  const t = useT();
  const { colors } = useTheme();
  const plan = usePlanTexts();

  return (
    <TabPage title={t.more.title}>
      {/* Plan card */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={plan.statusName}
        onPress={() => router.navigate('/plan')}
        style={({ pressed }) => [styles.plan, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.8 : 1 }]}>
        <View style={{ flex: 1, gap: spacing.xs }}>
          <AppText variant="overline" color="primary">
            {t.plan.title}
          </AppText>
          <AppText variant="title">{plan.statusName}</AppText>
          <AppText variant="caption" color="textSecondary">
            {plan.shortText}
          </AppText>
        </View>
        <Icon name="chevron-forward" size={18} color="textTertiary" />
      </Pressable>

      <ListGroup>
        <ListItem icon="options-outline" title={t.features.settings.title} onPress={() => router.navigate('/settings')} />
        <ListItem icon="download-outline" title={t.share.paste} detail={t.share.pasteHint} onPress={() => router.push('/share')} />
      </ListGroup>

      <ListGroup>
        <ListItem icon="help-circle-outline" title={t.about.help} onPress={() => router.push('/help')} />
        <ListItem icon="information-circle-outline" title={t.about.title} onPress={() => router.push('/about')} />
        <ListItem icon="document-text-outline" title={t.about.terms} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'terms' } })} />
        <ListItem icon="lock-closed-outline" title={t.about.privacy} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacy' } })} />
      </ListGroup>

      <View style={styles.footer}>
        <ZoneMark size={22} />
        <AppText variant="caption" color="textTertiary" center>
          {t.more.footer}
        </AppText>
        <AppText variant="caption" color="textTertiary" center style={{ fontSize: 11.5 }}>
          GeoNotice {APP_VERSION}
        </AppText>
      </View>
    </TabPage>
  );
}

const styles = StyleSheet.create({
  plan: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.xl, borderRadius: radius.xl, borderWidth: StyleSheet.hairlineWidth },
  footer: { alignItems: 'center', gap: spacing.sm, paddingTop: spacing.md },
});
