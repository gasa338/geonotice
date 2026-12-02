/**
 * How much one zone can hold. Keeps shared links short enough for every chat
 * app (a full zone stays around 1–2 thousand characters — see
 * `features/share/README.md`).
 *
 * @module features/zones/zoneLimits
 * @category Feature: Zones
 */
export const ZONE_LIMITS = {
  /** Zone name. */
  name: 60,
  /** Note text. */
  note: 1000,
  /** Items in a task list. */
  items: 50,
  /** One list item. */
  itemText: 100,
} as const;
