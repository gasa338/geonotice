/**
 * **Terms of use** / **Privacy policy** — one screen for both documents.
 *
 * Route: `src/app/legal/[doc].tsx` (`/legal/terms`, `/legal/privacy`).
 * The texts are in `legalTexts.ts`.
 *
 * @module features/about/LegalScreen
 * @category Feature: About
 */
import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { PageScreen } from '@/components/PageScreen';
import { AppText, Notice } from '@/components/ui';
import { useLanguage, useT } from '@/i18n/useT';
import { spacing } from '@/theme';

import { APP_INFO } from './appInfo';
import { getLegalDoc, type LegalDocId } from './legalTexts';

export default function LegalScreen() {
  const t = useT();
  const language = useLanguage();
  const params = useLocalSearchParams<{ doc: string }>();
  const doc: LegalDocId = params.doc === 'privacy' ? 'privacy' : 'terms';
  const sections = getLegalDoc(doc, language);

  return (
    <PageScreen title={doc === 'privacy' ? t.about.privacy : t.about.terms}>
      <View style={{ gap: spacing.sm }}>
        <AppText variant="caption" color="textTertiary">
          {t.legal.lastUpdated(APP_INFO.legalUpdated)}
        </AppText>
        {APP_INFO.legalIsDraft ? <Notice tone="warning" text={t.legal.draft} /> : null}
      </View>

      {sections.map((section) => (
        <View key={section.title} style={{ gap: spacing.sm }}>
          <AppText variant="headline">{section.title}</AppText>
          {section.paragraphs.map((paragraph) => (
            <AppText key={paragraph} variant="body" color="textSecondary" style={{ lineHeight: 22 }}>
              {paragraph}
            </AppText>
          ))}
        </View>
      ))}
    </PageScreen>
  );
}
