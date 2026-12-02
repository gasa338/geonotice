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
   * With a website: the web address of shared links, ending with `#`, e.g.
   * `https://fluxiosystem.com/geonotice/z#`. Web links are clickable in every
   * chat app (Viber, WhatsApp…), while `geonotice://` links often are not.
   * The zone travels after `#`, which browsers never send to the server.
   * Also set `SHARE_WEB` in `app.config.ts` and upload the two files from
   * `docs/share-web/`. `null` = only the app link above.
   */
  webPrefix: null as string | null,
  /** Format version written into every link. */
  formatVersion: 2,
} as const;
