/**
 * @module components/PageScreen
 * @category App components
 */
import { Stack } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing, useTheme } from '@/theme';

/**
 * A plain reading page: the normal top bar with a back arrow and a title,
 * then scrolling content. Used for About, Terms, Privacy, Help, Licenses…
 * (screens with a lot of text, where the map design would only get in the way).
 */
export function PageScreen({ title, children }: { title: string; children: ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <>
      <Stack.Screen options={{ title, headerShown: true }} />
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{ padding: spacing.screen, paddingBottom: insets.bottom + spacing.xxxl, gap: spacing.section }}>
        {children}
      </ScrollView>
    </>
  );
}
