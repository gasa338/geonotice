/**
 * **App information** — one place for everything shown on About, Terms,
 * Privacy and Help. Change these before publishing.
 *
 * @module features/about/appInfo
 * @category Feature: About
 */
import { APP_VERSION } from '@/utils/runtime';

export const APP_INFO = {
  name: 'GeoNotice',
  version: APP_VERSION,
  /** Who publishes the app (shown in Terms, Privacy and the © line). */
  publisher: 'Fluxio System',
  /** TODO before publishing: a real support address. */
  supportEmail: 'podrska@example.com',
  /** TODO before publishing: website (or null to hide the row). */
  website: null as string | null,
  /** Google Play page — set after the app is published (null hides "Rate the app"). */
  storeUrl: null as string | null,
  /** Date shown as "Last updated" on Terms and Privacy (YYYY-MM-DD). */
  legalUpdated: '2026-12-02',
  /**
   * While true, Terms and Privacy show a "draft" note. The texts are a solid
   * starting point but must be checked by a lawyer before publishing.
   */
  legalIsDraft: true,
} as const;
