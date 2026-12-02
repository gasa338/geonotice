/**
 * @module features/about/components/LinkRow
 * @category Feature: About
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon, IconTile, type IconName } from '@/components/ui';
import { spacing, useTheme } from '@/theme';

/** One tappable row: icon · title (+ hint) · arrow. */
export function LinkRow({ icon, title, hint, onPress, danger }: { icon: IconName; title: string; hint?: string; onPress: () => void; danger?: boolean }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? colors.surfaceMuted : 'transparent' }]}>
      <IconTile name={icon} tone={danger ? 'danger' : 'neutral'} size={40} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="headline" color={danger ? 'danger' : 'text'} style={{ fontSize: 16 }}>
          {title}
        </AppText>
        {hint ? (
          <AppText variant="caption" color="textSecondary">
            {hint}
          </AppText>
        ) : null}
      </View>
      <Icon name="chevron-forward" size={20} color="textTertiary" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
});
