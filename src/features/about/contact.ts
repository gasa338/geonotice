/**
 * Opening e-mail, the store and links from the About screens.
 *
 * @module features/about/contact
 * @category Feature: About
 */
import { Alert, Linking } from 'react-native';

import type { Dictionary } from '@/i18n/en';

import { APP_INFO } from './appInfo';

/** Opens the e-mail app with a feedback message (or shows the address if there is none). */
export async function sendFeedback(t: Dictionary): Promise<void> {
  const subject = encodeURIComponent(t.about.feedbackSubject(APP_INFO.version));
  const url = `mailto:${APP_INFO.supportEmail}?subject=${subject}`;
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert(t.about.feedback, `${t.about.noMailApp}\n${APP_INFO.supportEmail}`);
  }
}

/** Opens a web link in the phone's browser. */
export function openLink(url: string): void {
  void Linking.openURL(url).catch(() => undefined);
}
