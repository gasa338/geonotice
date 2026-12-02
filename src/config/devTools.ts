/**
 * **Developer tools on/off** — one switch for everything that helps while
 * building and testing, but means nothing to a normal user:
 *
 * - activity log (why a reminder did / did not fire),
 * - tracking details, test notification / alarm, "Arrive at …", live distance,
 * - battery measurements,
 * - plan test tools (end the promo, simulate Pro).
 *
 * On in development and in the **preview** APK (`eas.json → preview → env`).
 * Off in the **production** build for the store — nothing to remove by hand.
 *
 * @module config/devTools
 * @category Config
 */
export const DEV_TOOLS = __DEV__ || process.env.EXPO_PUBLIC_DEV_TOOLS === '1';
