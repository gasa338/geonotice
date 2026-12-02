/**
 * **Sharing and importing zones** — plain functions used by the screens.
 *
 * Sending: {@link shareZone} (counts toward the daily share limit).
 * Receiving: {@link checkImport} tells what a link would do, {@link applyImport} does it.
 *
 * Rules on the receiving side:
 * - unknown `shareId` → a **new** zone (marked "From <name>");
 * - known `shareId`, same owner key, newer version → the zone is **updated**
 *   (place, name, radius, note, list, trigger, repeat). The receiver's own
 *   choices stay: paused or not, notification or alarm, ticked list items;
 * - an older or equal version → nothing to do;
 * - a different key → refused (only the person who shared it can update it).
 *
 * @module features/share/shareActions
 * @category Feature: Share
 */
import { Share } from 'react-native';

import type { ChecklistItem, Zone, ZoneShare } from '@/data/types';
import * as zonesStorage from '@/data/zones';
import type { Dictionary } from '@/i18n/en';
import { useAppStore } from '@/store/useAppStore';
import { usePlanStore } from '@/features/plan/planStore';

import { encodeShareLink, zoneToContent, type SharePayload } from './codec';
import { getMyKeys } from './keys';
import { SHARE_CONFIG } from './shareConfig';

/** What happened when the user tapped "Share". */
export type ShareResult = 'shared' | 'cancelled' | 'needs-name' | 'limit';

/** A random id like "k3f9x2…" (not secret, only unique). */
function randomId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

/** Saves the zone's share info and refreshes the app state. */
async function saveShare(zoneId: string, share: ZoneShare): Promise<void> {
  await zonesStorage.updateZone(zoneId, { share });
  await useAppStore.getState().reload();
}

/**
 * Shares a zone: makes the signed link and opens the phone's share sheet.
 * The first share turns the zone into a shared zone (version 1); every later
 * share sends the current version, which updates the receivers' copies.
 */
export async function shareZone(zone: Zone, t: Dictionary): Promise<ShareResult> {
  const settings = useAppStore.getState().settings;
  if (!settings.displayName.trim()) return 'needs-name';
  if (zone.share?.role === 'received') return 'cancelled';
  if (!usePlanStore.getState().canShare()) return 'limit';

  const { publicKey, secretKey } = await getMyKeys();
  const share: ZoneShare = zone.share ?? {
    shareId: randomId(),
    role: 'owner',
    version: 1,
    ownerKey: publicKey,
    ownerName: settings.displayName.trim(),
    lastLinkAt: null,
  };
  // The name may have changed since the first share.
  share.ownerName = settings.displayName.trim();

  const payload: SharePayload = {
    v: SHARE_CONFIG.formatVersion,
    sid: share.shareId,
    ver: share.version,
    own: share.ownerName,
    key: publicKey,
    at: Math.floor(Date.now() / 1000),
    z: zoneToContent(zone),
  };
  const link = encodeShareLink(payload, secretKey);
  const result = await Share.share({ message: t.share.message(share.ownerName, zone.name, link) });
  if (result.action === Share.dismissedAction) return 'cancelled';

  await saveShare(zone.id, { ...share, lastLinkAt: new Date().toISOString(), sentVersion: share.version });
  await usePlanStore.getState().recordShare();
  return 'shared';
}

/** What a link would do on this phone. */
export type ImportCheck =
  | { status: 'new' }
  | { status: 'update'; zone: Zone; from: number }
  | { status: 'up-to-date' | 'older' | 'other-owner' | 'own'; zone: Zone };

export function checkImport(payload: SharePayload, zones: Zone[]): ImportCheck {
  const existing = zones.find((zone) => zone.share?.shareId === payload.sid);
  if (!existing?.share) return { status: 'new' };
  if (existing.share.role === 'owner') return { status: 'own', zone: existing };
  if (existing.share.ownerKey !== payload.key) return { status: 'other-owner', zone: existing };
  if (payload.ver === existing.share.version) return { status: 'up-to-date', zone: existing };
  if (payload.ver < existing.share.version) return { status: 'older', zone: existing };
  return { status: 'update', zone: existing, from: existing.share.version };
}

/** List from the link; items the receiver already ticked stay ticked. */
function mergeChecklist(incoming: [string, string][], current: ChecklistItem[]): ChecklistItem[] {
  return incoming.map(([id, text]) => ({ id, text, done: current.find((item) => item.id === id)?.done ?? false }));
}

/** Adds or updates the zone from a checked link. Returns the zone on this phone. */
export async function applyImport(payload: SharePayload): Promise<Zone | null> {
  const store = useAppStore.getState();
  const check = checkImport(payload, store.zones);
  const z = payload.z;
  const share: ZoneShare = {
    shareId: payload.sid,
    role: 'received',
    version: payload.ver,
    ownerKey: payload.key,
    ownerName: payload.own,
    lastLinkAt: new Date().toISOString(),
  };
  const content = {
    name: z.n,
    address: z.a,
    latitude: z.la,
    longitude: z.lo,
    radius: z.r,
    kind: z.k,
    contentMode: z.cm,
    note: z.no,
    trigger: z.t,
    repeat: z.rp,
    resetChecklistOnTrigger: z.rs,
  };

  if (check.status === 'new') {
    const created = await zonesStorage.createZone({
      ...content,
      checklist: mergeChecklist(z.cl, []),
      alertStyle: z.as,
      active: true,
    });
    await zonesStorage.updateZone(created.id, { share });
    await store.reload();
    await store.syncGeofences();
    return useAppStore.getState().zones.find((zone) => zone.id === created.id) ?? null;
  }

  if (check.status === 'update') {
    await zonesStorage.updateZone(check.zone.id, { ...content, checklist: mergeChecklist(z.cl, check.zone.checklist), share });
    await store.reload();
    await store.syncGeofences();
    return useAppStore.getState().zones.find((zone) => zone.id === check.zone.id) ?? null;
  }

  return check.zone;
}

/**
 * Turns a received zone into the user's own zone: it can be edited and shared,
 * and no longer receives updates. (It now counts as an own zone.)
 */
export async function makeOwnCopy(zone: Zone): Promise<void> {
  await zonesStorage.updateZone(zone.id, { share: null });
  await useAppStore.getState().reload();
}

/**
 * Changes how a received zone reminds you (notification / alarm). The receiver
 * may change this; it is kept when the owner sends an update.
 */
export async function setReceivedAlertStyle(zone: Zone, alertStyle: Zone['alertStyle']): Promise<void> {
  await zonesStorage.updateZone(zone.id, { alertStyle });
  await useAppStore.getState().reload();
  await useAppStore.getState().syncGeofences();
}
