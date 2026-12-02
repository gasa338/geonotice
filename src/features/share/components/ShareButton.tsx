/**
 * "Share zone" / "Send update" — one button that does the whole flow:
 * asks for your name the first time, checks the daily limit (→ GeoNotice Pro
 * with the rewarded-ad option), then opens the phone's share sheet.
 *
 * @module features/share/components/ShareButton
 * @category Feature: Share
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText, Button } from '@/components/ui';
import type { Zone } from '@/data/types';
import { useT } from '@/i18n/useT';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useTheme } from '@/theme';

import { shareZone } from '../shareActions';

export function ShareButton({ zone, size = 'large', variant = 'soft' }: { zone: Zone; size?: 'large' | 'small'; variant?: 'primary' | 'soft' | 'secondary' }) {
  const t = useT();
  const { colors } = useTheme();
  const setDisplayName = useAppStore((state) => state.setDisplayName);
  const [askName, setAskName] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const isUpdate = zone.share?.role === 'owner';

  async function start() {
    setBusy(true);
    const result = await shareZone(zone, t);
    setBusy(false);
    if (result === 'needs-name') setAskName(true);
    if (result === 'limit') router.push({ pathname: '/pro', params: { reason: 'shares' } });
  }

  async function saveName() {
    if (!name.trim()) return;
    await setDisplayName(name.trim());
    setAskName(false);
    await start();
  }

  return (
    <>
      <Button
        title={isUpdate ? t.share.sendUpdate : t.share.shareZone}
        icon={isUpdate ? 'refresh' : 'share-social-outline'}
        variant={variant}
        size={size}
        loading={busy}
        onPress={() => void start()}
      />

      {/* First share: "Your name for sharing" */}
      <Modal visible={askName} transparent animationType="fade" onRequestClose={() => setAskName(false)}>
        <Pressable style={styles.backdrop} onPress={() => setAskName(false)}>
          <Pressable style={[styles.card, { backgroundColor: colors.surface }]} onPress={() => undefined}>
            <AppText variant="title">{t.share.nameTitle}</AppText>
            <AppText variant="body" color="textSecondary">
              {t.share.nameText}
            </AppText>
            <TextInput
              value={name}
              onChangeText={setName}
              autoFocus
              placeholder={t.share.namePlaceholder}
              placeholderTextColor={colors.textTertiary}
              onSubmitEditing={() => void saveName()}
              returnKeyType="done"
              style={[typography.body, styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}
            />
            <View style={{ gap: spacing.sm }}>
              <Button title={t.share.continue} onPress={() => void saveName()} />
              <Button title={t.common.cancel} variant="ghost" onPress={() => setAskName(false)} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(10, 10, 12, 0.55)', justifyContent: 'center', padding: spacing.screen },
  card: { borderRadius: radius.xl, padding: spacing.xl, gap: spacing.md },
  input: { borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
});
