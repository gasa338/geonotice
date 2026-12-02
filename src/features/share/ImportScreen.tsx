/**
 * **Shared zone** — what a link would add or update, before anything changes.
 *
 * Opened two ways:
 * - tapping a link `geonotice://share?z=…` (param `z`);
 * - "Paste a shared zone" in Shared (no param → reads the copied text).
 *
 * Shows the zone, who sent it and what will happen: New zone · Update v2 → v3 ·
 * Already up to date · Not from the owner. One button applies it.
 *
 * Route: `src/app/share.tsx`.
 *
 * @module features/share/ImportScreen
 * @category Feature: Share
 */
import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, Icon, IconTile } from '@/components/ui';
import { ZONE_KINDS } from '@/features/zones/zoneVisuals';
import { useT } from '@/i18n/useT';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, useTheme } from '@/theme';
import { formatRadius } from '@/utils/geo';

import { parseShareText, parseShareToken, type ParsedShare } from './codec';
import { applyImport, checkImport } from './shareActions';

export default function ImportScreen() {
  const t = useT();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { z } = useLocalSearchParams<{ z?: string }>();
  const zones = useAppStore((state) => state.zones);
  const [parsed, setParsed] = useState<ParsedShare | null>(z ? parseShareToken(z) : null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  // No link in the address → look in the copied text.
  useEffect(() => {
    if (z) return;
    void Clipboard.getStringAsync()
      .then((text) => setParsed(parseShareText(text ?? '')))
      .catch(() => setParsed({ ok: false, reason: 'not-found' }));
  }, [z]);

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  async function apply() {
    if (!parsed?.ok) return;
    setBusy(true);
    const before = checkImport(parsed.payload, zones).status;
    const zone = await applyImport(parsed.payload);
    setBusy(false);
    setDone(before === 'new' ? t.share.added : t.share.updated);
    if (zone) router.replace({ pathname: '/zones/[id]', params: { id: zone.id } });
  }

  // ---- Not a valid link ---------------------------------------------------
  if (parsed && !parsed.ok) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top + spacing.xxl }]}>
        <IconTile name="alert-circle-outline" tone="warning" size={56} />
        <AppText variant="title">{t.share.importTitle}</AppText>
        <AppText variant="body" color="textSecondary">
          {parsed.reason === 'not-found' ? t.share.notFound : parsed.reason === 'bad-signature' ? t.share.statusOtherOwner : t.share.invalid}
        </AppText>
        <Button title={t.common.back} variant="secondary" onPress={close} />
      </View>
    );
  }
  if (!parsed) return <View style={{ flex: 1, backgroundColor: colors.background }} />;

  const { payload } = parsed;
  const check = checkImport(payload, zones);
  const kind = ZONE_KINDS[payload.z.k] ?? ZONE_KINDS.personal;
  const statusText = {
    new: t.share.statusNew,
    update: check.status === 'update' ? t.share.statusUpdate(check.from, payload.ver) : '',
    'up-to-date': t.share.statusUpToDate,
    older: t.share.statusOlder,
    'other-owner': t.share.statusOtherOwner,
    own: t.share.statusOwn,
  }[check.status];
  const canApply = check.status === 'new' || check.status === 'update';

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xxl }]}>
        <AppText variant="overline" color="primary">
          {t.share.fromBadge(payload.own)}
        </AppText>
        <AppText variant="display">{payload.z.n}</AppText>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.row}>
            <IconTile name={kind.icon} color={kind.color ?? undefined} size={44} />
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="headline">{payload.z.a ?? `${payload.z.la.toFixed(5)}, ${payload.z.lo.toFixed(5)}`}</AppText>
              <AppText variant="caption" color="textSecondary">
                {t.share.radius(formatRadius(payload.z.r))}
                {payload.z.cm === 'list' ? ` · ${t.share.items(payload.z.cl.length)}` : ''}
              </AppText>
            </View>
          </View>
          {payload.z.cm === 'note' && payload.z.no ? (
            <AppText variant="body" color="textSecondary">
              {payload.z.no}
            </AppText>
          ) : null}
          {payload.z.cm === 'list'
            ? payload.z.cl.slice(0, 6).map(([id, text]) => (
                <View key={id} style={styles.row}>
                  <Icon name="ellipse-outline" size={14} color="textTertiary" />
                  <AppText variant="body">{text}</AppText>
                </View>
              ))
            : null}
        </View>

        <View style={[styles.status, { backgroundColor: canApply ? colors.primarySoft : colors.surfaceMuted }]}>
          <Icon name={canApply ? 'sparkles-outline' : 'information-circle-outline'} size={18} color={canApply ? 'primary' : 'textSecondary'} />
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="body" style={{ fontWeight: '600' }} color={canApply ? 'primary' : 'text'}>
              {statusText}
            </AppText>
            {check.status === 'update' ? (
              <AppText variant="caption" color="textSecondary">
                {t.share.keepsYours}
              </AppText>
            ) : null}
          </View>
        </View>

        {done ? (
          <AppText variant="body" color="success">
            {done}
          </AppText>
        ) : null}

        <View style={{ gap: spacing.sm }}>
          {canApply ? (
            <Button title={check.status === 'new' ? t.share.add : t.share.update} icon="checkmark" loading={busy} onPress={() => void apply()} />
          ) : 'zone' in check ? (
            <Button title={t.share.open} onPress={() => router.replace({ pathname: '/zones/[id]', params: { id: check.zone.id } })} />
          ) : null}
          <Button title={t.common.cancel} variant="ghost" onPress={close} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: spacing.screen, gap: spacing.lg },
  content: { paddingHorizontal: spacing.screen, gap: spacing.xl },
  card: { borderRadius: radius.xl, borderWidth: StyleSheet.hairlineWidth * 2, padding: spacing.lg, gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  status: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: radius.lg, padding: spacing.lg },
});
