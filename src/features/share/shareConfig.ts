/**
 * **Sharing settings.**
 *
 * @module features/share/shareConfig
 * @category Feature: Share
 */

export const SHARE_CONFIG = {
  /** App link prefix (the `scheme` in app.config.ts). Opening it opens GeoNotice → Import. */
  linkPrefix: 'geonotice://share?z=',
  /**
   * Later, with a website: a web address that forwards to the app, e.g.
   * `https://geonotice.app/z#`. Web links are clickable in every chat app.
   * `null` = only the app link above.
   */
  webPrefix: null as string | null,
  /** Format version written into every link. */
  formatVersion: 1,
} as const;
