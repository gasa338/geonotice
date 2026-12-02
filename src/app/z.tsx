/**
 * Receives shared web links (`https://<your site>/z#<zone>`) when Android opens
 * them in GeoNotice, and hands the zone to the import screen.
 *
 * The zone is after `#`, so it is read from the full link, not from route params.
 *
 * @module app/z
 * @category Navigation
 */
import * as Linking from 'expo-linking';
import { Redirect } from 'expo-router';

export default function SharedWebLink() {
  const url = Linking.useLinkingURL();
  const token = url ? /#([A-Za-z0-9_-]{40,})/.exec(url)?.[1] : undefined;
  if (!url) return null; // still reading the link
  return token ? <Redirect href={{ pathname: '/share', params: { z: token } }} /> : <Redirect href="/" />;
}
