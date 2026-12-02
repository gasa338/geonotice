/**
 * **About the app** — logo, version, and links to Help, feedback, Terms,
 * Privacy, Data & privacy and open-source licenses.
 *
 * Route: `src/app/about.tsx`. Opened from Settings and from More.
 *
 * @module features/about/AboutScreen
 * @category Feature: About
 */
import { router } from 'expo-router';
import { View } from 'react-native';

import { Logo } from '@/components/Logo';
import { PageScreen } from '@/components/PageScreen';
import { AppText, Card, Divider } from '@/components/ui';
import { useT } from '@/i18n/useT';
import { spacing } from '@/theme';

import { APP_INFO } from './appInfo';
import { LinkRow } from './components/LinkRow';
import { openLink, sendFeedback } from './contact';

export default function AboutScreen() {
  const t = useT();

  return (
    <PageScreen title={t.about.title}>
      {/* Logo + version */}
      <View style={{ alignItems: 'center', gap: spacing.sm, paddingTop: spacing.lg }}>
        <Logo size={44} />
        <AppText variant="body" color="textSecondary" style={{ textAlign: 'center' }}>
          {t.about.tagline}
        </AppText>
        <AppText variant="caption" color="textTertiary">
          {t.about.version(APP_INFO.version)} · {t.about.madeBy(APP_INFO.publisher)}
        </AppText>
      </View>

      {/* Help and contact */}
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <LinkRow icon="help-buoy-outline" title={t.about.help} onPress={() => router.push('/help')} />
        <Divider />
        <LinkRow icon="chatbubble-ellipses-outline" title={t.about.feedback} hint={t.about.feedbackHint} onPress={() => void sendFeedback(t)} />
        {APP_INFO.storeUrl ? (
          <>
            <Divider />
            <LinkRow icon="star-outline" title={t.about.rate} onPress={() => openLink(APP_INFO.storeUrl as string)} />
          </>
        ) : null}
        {APP_INFO.website ? (
          <>
            <Divider />
            <LinkRow icon="globe-outline" title={t.about.website} onPress={() => openLink(APP_INFO.website as string)} />
          </>
        ) : null}
      </Card>

      {/* Legal */}
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <LinkRow icon="document-text-outline" title={t.about.terms} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'terms' } })} />
        <Divider />
        <LinkRow icon="shield-checkmark-outline" title={t.about.privacy} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacy' } })} />
        <Divider />
        <LinkRow icon="server-outline" title={t.about.data} onPress={() => router.push('/data')} />
        <Divider />
        <LinkRow icon="code-slash-outline" title={t.about.licenses} onPress={() => router.push('/licenses')} />
      </Card>

      <AppText variant="caption" color="textTertiary" style={{ textAlign: 'center' }}>
        {t.about.copyright(new Date().getFullYear(), APP_INFO.publisher)}
      </AppText>
    </PageScreen>
  );
}
