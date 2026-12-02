/**
 * **Help & FAQ** — short answers to the most common questions, plus "contact us".
 *
 * Route: `src/app/help.tsx`. Questions and answers are in `help.items` in `i18n/en.ts` / `sr.ts`.
 *
 * @module features/about/HelpScreen
 * @category Feature: About
 */
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PageScreen } from '@/components/PageScreen';
import { AppText, Button, Card, Divider, Icon } from '@/components/ui';
import { useT } from '@/i18n/useT';
import { spacing } from '@/theme';

import { sendFeedback } from './contact';

export default function HelpScreen() {
  const t = useT();
  /** Which question is open (index), or null. */
  const [open, setOpen] = useState<number | null>(0);

  return (
    <PageScreen title={t.help.title}>
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        {t.help.items.map((item, index) => {
          const isOpen = open === index;
          return (
            <View key={item.q}>
              {index > 0 ? <Divider /> : null}
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                onPress={() => setOpen(isOpen ? null : index)}
                style={styles.question}>
                <AppText variant="headline" style={{ flex: 1, fontSize: 16 }}>
                  {item.q}
                </AppText>
                <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color="textSecondary" />
              </Pressable>
              {isOpen ? (
                <AppText variant="body" color="textSecondary" style={styles.answer}>
                  {item.a}
                </AppText>
              ) : null}
            </View>
          );
        })}
      </Card>

      <View style={{ gap: spacing.md }}>
        <AppText variant="headline">{t.help.contactTitle}</AppText>
        <Button title={t.about.feedback} icon="mail-outline" variant="soft" onPress={() => void sendFeedback(t)} />
      </View>
    </PageScreen>
  );
}

const styles = StyleSheet.create({
  question: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  answer: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, lineHeight: 22 },
});
