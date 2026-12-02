/**
 * **Delete all data** — removes everything GeoNotice saved on the phone.
 *
 * @module data/resetAll
 * @category Data
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

import { refreshGeofences } from '@/geo/geofenceManager';

/**
 * Deletes every saved key that starts with `geonote:` (zones, settings, logs…),
 * cancels scheduled notifications and stops all location watching.
 * After this, reload the store and show the welcome screen.
 */
export async function deleteAllData(): Promise<void> {
  const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith('geonote:'));
  await AsyncStorage.multiRemove(keys);
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);
  await Notifications.dismissAllNotificationsAsync().catch(() => undefined);
  // No zones any more → stops system geofencing and the background tracker.
  await refreshGeofences().catch(() => undefined);
}
