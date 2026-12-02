/**
 * **Bottom tab bar** — three calm tabs: Map · My zones · More.
 *
 * - "My zones" is a small stack (list + details), so the tab bar stays visible
 *   on zone details.
 * - Plan and Settings open from "More". They live here too (without a button
 *   in the bar), so the tab bar stays visible on them.
 *
 * Also sends first-time users to the welcome screen.
 *
 * @module app/(tabs)/_layout
 * @category Navigation
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import type { ColorValue } from 'react-native';

import type { IconName } from '@/components/ui';
import { useT } from '@/i18n/useT';
import { useAppStore } from '@/store/useAppStore';
import { FONTS, useTheme } from '@/theme';

/** Returns a tab icon: filled when selected, outline otherwise. */
function tabIcon(filled: IconName, outline: IconName) {
  return function TabIcon({ focused, color }: { focused: boolean; color: ColorValue }) {
    return <Ionicons name={focused ? filled : outline} size={22} color={color as string} />;
  };
}

/** Screens without a button in the bar (opened from "More"). */
const HIDDEN = { tabBarButton: () => null, tabBarItemStyle: { display: 'none' as const } };

export default function TabsLayout() {
  const t = useT();
  const { colors } = useTheme();
  const loaded = useAppStore((state) => state.loaded);
  const onboardingDone = useAppStore((state) => state.settings.onboardingDone);

  // First start: show the welcome screen once.
  if (loaded && !onboardingDone) return <Redirect href="/welcome" />;

  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        // Leaving a tab resets its small stack (e.g. "My zones" shows the list again, not an old detail).
        popToTopOnBlur: true,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarStyle: { backgroundColor: colors.background, borderTopColor: colors.border, elevation: 0 },
        tabBarLabelStyle: { fontSize: 11.5, fontFamily: FONTS.medium, letterSpacing: 0.2 },
        sceneStyle: { backgroundColor: colors.background },
      }}>
      <Tabs.Screen name="index" options={{ title: t.features.map.tabTitle, tabBarIcon: tabIcon('map', 'map-outline') }} />
      <Tabs.Screen name="zones" options={{ title: t.features.zones.tabTitle, tabBarIcon: tabIcon('layers', 'layers-outline') }} />
      <Tabs.Screen name="more" options={{ title: t.more.tabTitle, tabBarIcon: tabIcon('ellipsis-horizontal-circle', 'ellipsis-horizontal-circle-outline') }} />
      <Tabs.Screen name="plan" options={{ title: t.features.plan.title, ...HIDDEN }} />
      <Tabs.Screen name="settings" options={{ title: t.features.settings.title, ...HIDDEN }} />
    </Tabs>
  );
}
