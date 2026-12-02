/**
 * Grouped list: {@link ListGroup} (a quiet card) holding {@link ListItem} rows.
 * Used by More, Settings and Plan — one look for every list in the app.
 *
 * @module components/ui/List
 * @category UI components
 */
import { Children, Fragment, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { radius, spacing, useTheme, type ThemeColors } from '@/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

/** Props of {@link ListGroup}. */
export interface ListGroupProps {
  /** Small uppercase label above the card. */
  title?: string;
  /** Quiet text under the card. */
  footnote?: string;
  children: ReactNode;
}

/** A rounded card with hairlines between its rows. */
export function ListGroup({ title, footnote, children }: ListGroupProps) {
  const { colors } = useTheme();
  const rows = Children.toArray(children).filter(Boolean);
  return (
    <View style={{ gap: spacing.sm }}>
      {title ? (
        <AppText variant="overline" color="textTertiary" style={{ paddingHorizontal: spacing.xs }}>
          {title}
        </AppText>
      ) : null}
      <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {rows.map((row, index) => (
          <Fragment key={index}>
            {index > 0 ? <View style={[styles.hairline, { backgroundColor: colors.border }]} /> : null}
            {row}
          </Fragment>
        ))}
      </View>
      {footnote ? (
        <AppText variant="caption" color="textTertiary" style={{ paddingHorizontal: spacing.xs }}>
          {footnote}
        </AppText>
      ) : null}
    </View>
  );
}

/** Props of {@link ListItem}. */
export interface ListItemProps {
  title: string;
  /** Second line, quieter. */
  detail?: string;
  /** Short value on the right ("Dark", "2 / 6"). */
  value?: string;
  /** Small icon on the left (line icon, no colored tile — keeps it calm). */
  icon?: IconName;
  /** Theme color of the icon (default: primary). */
  iconColor?: keyof ThemeColors;
  /** Custom element on the right instead of value + chevron (e.g. a switch). */
  right?: ReactNode;
  /** Red title (delete actions). */
  destructive?: boolean;
  onPress?: () => void;
}

/** One row: icon · title (+ detail) · value · chevron. */
export function ListItem({ title, detail, value, icon, iconColor = 'primary', right, destructive, onPress }: ListItemProps) {
  const content = (
    <View style={styles.item}>
      {icon ? <Icon name={icon} size={20} color={destructive ? 'danger' : iconColor} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="body" color={destructive ? 'danger' : 'text'} style={{ fontWeight: '500' }}>
          {title}
        </AppText>
        {detail ? (
          <AppText variant="caption" color="textSecondary">
            {detail}
          </AppText>
        ) : null}
      </View>
      {right ?? (
        <>
          {value ? (
            <AppText variant="caption" color="textSecondary">
              {value}
            </AppText>
          ) : null}
          {onPress ? <Icon name="chevron-forward" size={16} color="textTertiary" /> : null}
        </>
      )}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.55 : 1 })}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  hairline: { height: StyleSheet.hairlineWidth, marginLeft: spacing.lg },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 54, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
});
