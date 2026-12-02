/**
 * **Data & privacy** — export the zones, or delete everything.
 *
 * Route: `src/app/data.tsx`. Opened from Settings and About.
 *
 * @module features/about/DataPrivacyScreen
 * @category Feature: About
 */
import { router } from 'expo-router';
import { Alert, Share, View } from 'react-native';

import { PageScreen } from '@/components/PageScreen';
import { AppText, Card, Divider, Notice } from '@/components/ui';
import { deleteAllData } from '@/data/resetAll';
import { zoneToDTO } from '@/data/api/mappers';
import { useT } from '@/i18n/useT';
import { useAppStore } from '@/store/useAppStore';
import { spacing } from '@/theme';

import { APP_INFO } from './appInfo';
import { LinkRow } from './components/LinkRow';

export default function DataPrivacyScreen() {
  const t = useT();
  const zones = useAppStore((state) => state.zones);
  const reload = useAppStore((state) => state.reload);

  /** Shares the zones as JSON (same shape the future server will use). */
  async function exportZones() {
    const data = { app: APP_INFO.name, version: APP_INFO.version, exportedAt: new Date().toISOString(), zones: zones.map((zone) => ({ id: zone.id, ...zoneToDTO(zone) })) };
    await Share.share({ title: 'blizu-zones.json', message: JSON.stringify(data, null, 2) });
  }

  function confirmDeleteAll() {
    Alert.alert(t.dataPrivacy.deleteTitle, t.dataPrivacy.deleteText, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.dataPrivacy.deleteConfirm,
        style: 'destructive',
        onPress: async () => {
          await deleteAllData();
          await reload();
          router.dismissAll();
          router.replace('/welcome');
        },
      },
    ]);
  }

  return (
    <PageScreen title={t.dataPrivacy.title}>
      <View style={{ gap: spacing.sm }}>
        <Notice tone="info" text={t.dataPrivacy.intro} />
        <AppText variant="caption" color="textSecondary">
          {t.dataPrivacy.zonesCount(zones.length)}
        </AppText>
      </View>

      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <LinkRow icon="share-outline" title={t.dataPrivacy.export} hint={t.dataPrivacy.exportHint} onPress={() => void exportZones()} />
        <Divider />
        <LinkRow
          icon="shield-checkmark-outline"
          title={t.about.privacy}
          onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacy' } })}
        />
      </Card>

      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <LinkRow icon="trash-outline" title={t.dataPrivacy.deleteAll} hint={t.dataPrivacy.deleteAllHint} danger onPress={confirmDeleteAll} />
      </Card>
    </PageScreen>
  );
}
