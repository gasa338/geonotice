/**
 * Data models used everywhere in the app.
 *
 * The central model is the **Zone**: a circle on the map plus what to remember
 * there (a note or a checklist) and how to remind you. (Older versions had
 * separate "places" and "reminders" — they are converted automatically,
 * see `data/zones.ts → migrateFromV1`.)
 *
 * Field names match the future Django models (camelCase here, snake_case on the
 * server — `data/api/mappers.ts` converts between the two).
 *
 * @module data/types
 * @category Data
 */

/** Every record has a UUID string id, created on the phone. */
export type ID = string;

/** What actually happened at a zone: the user arrived or left. */
export type ZoneEvent = 'enter' | 'exit';

/**
 * When the reminder fires: on entering the zone, on leaving it,
 * or on **both** (arriving and leaving each pop up).
 */
export type TriggerType = ZoneEvent | 'both';

/** `always` fires on every visit, `once` turns itself off after the first time. */
export type RepeatMode = 'always' | 'once';

/**
 * How the reminder gets your attention:
 * - `notification` — a normal pop-up with a short sound.
 * - `alarm` — rings like an alarm clock until you press "Stop".
 */
export type AlertStyle = 'notification' | 'alarm';

/** Zone type — sets the icon and color. Shown in "Additional options". */
export type ZoneKind = 'personal' | 'shopping' | 'task';

/** What the zone remembers: a free note or a checklist. */
export type ContentMode = 'note' | 'list';

/** One line in a zone's checklist (e.g. "milk"). */
export interface ChecklistItem {
  id: ID;
  text: string;
  done: boolean;
}

/** A zone: a place on the map + what to remember there + how to remind you. */
export interface Zone {
  id: ID;
  /** Name shown in the app, e.g. "Kalenić pijaca". */
  name: string;
  /** Human readable address (from reverse geocoding). May be missing. */
  address: string | null;
  latitude: number;
  longitude: number;
  /** Radius of the circle in meters (20 – 1000). */
  radius: number;
  kind: ZoneKind;
  contentMode: ContentMode;
  /** Free text (used when `contentMode` is `note`, also shown as a subtitle). */
  note: string;
  checklist: ChecklistItem[];
  trigger: TriggerType;
  repeat: RepeatMode;
  alertStyle: AlertStyle;
  /** Paused zones are not watched and never fire. */
  active: boolean;
  /** If true, every checklist item is un-ticked each time the zone fires. */
  resetChecklistOnTrigger: boolean;
  /** ISO date of the last time this zone fired, or null. */
  lastTriggeredAt: string | null;
  /**
   * Which event fired last time (`enter`/`exit`). Used with trigger `both`, so
   * leaving soon after arriving still pops up. Missing in old data.
   */
  lastTriggerEvent?: ZoneEvent | null;
  /** Set when the zone was shared by you or received from someone (see {@link ZoneShare}). */
  share?: ZoneShare | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Sharing info of a zone (`src/features/share/`).
 *
 * Every copy of a shared zone — the sender's and each receiver's — has the
 * same `shareId`. The sender raises `version` with every change; a receiver
 * who opens a newer link gets the zone **updated, not duplicated**. Only links
 * signed with the sender's key (`ownerKey`) can update it.
 */
export interface ZoneShare {
  /** Same on every copy of this zone. */
  shareId: string;
  /** `owner` = you shared it (you can update it), `received` = someone shared it with you. */
  role: 'owner' | 'received';
  /** Raised by the owner on every change. */
  version: number;
  /** Public key of the owner (base64) — links must be signed with the matching secret key. */
  ownerKey: string;
  /** Name the owner shares under, e.g. "Dragan". */
  ownerName: string;
  /** Owner: last time a link was sent. Receiver: last time a link was applied. */
  lastLinkAt: string | null;
  /** Owner only: the version that was last sent. Lower than `version` = changes not sent yet. */
  sentVersion?: number;
}

/** Fields the user fills in when creating or editing a zone. */
export type ZoneInput = Omit<Zone, 'id' | 'createdAt' | 'updatedAt' | 'lastTriggeredAt' | 'lastTriggerEvent' | 'share'>;

/** Languages the app supports. English is the default. */
export type Language = 'en' | 'sr';

/** Light or dark look. `system` follows the phone's setting. */
export type ThemeMode = 'system' | 'light' | 'dark';

/** Accent colors the user can pick in Settings (see `theme/index.ts → ACCENTS`). */
export type AccentColor = 'champagne' | 'graphite' | 'sage' | 'bordeaux' | 'navy';

/**
 * Id of one section (feature) of the app.
 * The full list with icons and routes is in `src/navigation/features.ts`.
 */
export type FeatureId = 'map' | 'zones' | 'shared' | 'plan' | 'settings';

/** App-wide settings saved on the phone. */
/**
 * How the app watches zones when it is closed (Android):
 * - `reliable` — a small permanent notification keeps GeoNotice awake and the GPS
 *   checks the zones itself. Reminders come on time, uses a bit more battery.
 * - `saver` — only the phone's own geofencing. Least battery, but the phone may
 *   delay or drop reminders when GeoNotice was not opened for a while.
 */
export type TrackingMode = 'reliable' | 'saver';

export interface AppSettings {
  language: Language;
  themeMode: ThemeMode;
  accentColor: AccentColor;
  /** Sections shown in the bottom tab bar, in order. "More" is always added at the end. */
  tabBar: FeatureId[];
  /** True after the user finished the welcome screen once. */
  onboardingDone: boolean;
  /** Background watching mode (see {@link TrackingMode}). */
  trackingMode: TrackingMode;
  /** Name shown to people you share zones with ("Dragan shared a zone"). Empty = asked on first share. */
  displayName: string;
}
