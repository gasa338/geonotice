/**
 * **Settings** (design: "Podešavanja") — only what a person really changes:
 *
 * 1. Look — Device / Light / Dark
 * 2. Language — English / Srpski
 * 3. Your name for sharing (shown to people who receive your zones)
 * 4. Location & notifications · Data & privacy
 *
 * Route: `src/app/(tabs)/settings.tsx` (opened from "More").
 *
 * @module features/settings/SettingsScreen
 * @category Feature: Settings
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { TabPage } from '@/components/TabPage';
import { AppText, ListGroup, ListItem, SegmentedControl } from '@/components/ui';
import type { Language, ThemeMode } from '@/data/types';
import { usePermissions } from '@/hooks/usePermissions';
import { getDictionary, LANGUAGES } from '@/i18n/dictionaries';
import { useLanguage, useT } from '@/i18n/useT';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useTheme } from '@/theme';

/** The three look options, in order. */
const THEME_OPTIONS: ThemeMode[] = ['system', 'light', 'dark'];

export default function SettingsScreen() {
  const t = useT();
  const language = useLanguage();
  const { colors } = useTheme();
  const { permissions } = usePermissions();
  const settings = useAppStore((state) => state.settings);
  const setThemeMode = useAppStore((state) => state.setThemeMode);
  const setLanguage = useAppStore((state) => state.setLanguage);
  const setDisplayName = useAppStore((state) => state.setDisplayName);
  const [displayName, setDisplayNameDraft] = useState(settings.displayName);

  const themeLabels: Record<ThemeMode, string> = { system: t.settings.device, light: t.settings.light, dark: t.settings.dark };

  // "Always · notifications on" — or what is missing.
  const allGood = permissions?.background === 'granted' && permissions.notifications === 'granted';
  const locationValue = allGood ? t.settings.allSet : t.settings.needsAttention;

  return (
    <TabPage title={t.settings.title} back>
      {/* 1. Look */}
      <View style={styles.block}>
        <AppText variant="overline" color="textTertiary">
          {t.settings.appearance}
        </AppText>
        <SegmentedControl
          value={settings.themeMode}
          options={THEME_OPTIONS.map((mode) => ({ value: mode, label: themeLabels[mode] }))}
          onChange={(value) => void setThemeMode(value as ThemeMode)}
        />
      </View>

      {/* 2. Language */}
      <View style={styles.block}>
        <AppText variant="overline" color="textTertiary">
          {t.settings.language}
        </AppText>
        <SegmentedControl
          value={language}
          options={LANGUAGES.map((code) => ({ value: code, label: getDictionary(code).languageName }))}
          onChange={(value) => void setLanguage(value as Language)}
        />
      </View>

      {/* 3. Name for sharing */}
      <View style={styles.block}>
        <AppText variant="overline" color="textTertiary">
          {t.settings.displayName}
        </AppText>
        <TextInput
          value={displayName}
          onChangeText={setDisplayNameDraft}
          onEndEditing={() => void setDisplayName(displayName.trim())}
          placeholder={t.share.namePlaceholder}
          placeholderTextColor={colors.textTertiary}
          maxLength={40}
          style={[styles.input, typography.body, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border }]}
        />
        <AppText variant="caption" color="textTertiary">
          {t.share.nameText}
        </AppText>
      </View>

      {/* 4. More settings */}
      <ListGroup>
        <ListItem icon="location-outline" title={t.settings.locationRow} value={locationValue} onPress={() => router.push('/permissions')} />
        <ListItem icon="shield-outline" title={t.about.data} onPress={() => router.push('/data')} />
      </ListGroup>
    </TabPage>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.sm },
  input: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.lg, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
});
