/**
 * The name and one-line description of the current plan, in the app language.
 * Used by the Plan screen and the plan card on "More".
 *
 * @module features/plan/usePlanTexts
 * @category Feature: Plan
 */
import { useT } from '@/i18n/useT';

import { usePlanSummary } from './planStore';

export function usePlanTexts() {
  const t = useT();
  const summary = usePlanSummary();
  const statusName = {
    promo: t.plan.statusPromo,
    free: t.plan.statusFree,
    plus: t.plan.statusPlus,
    pro: t.plan.statusPro,
  }[summary.status];
  const statusText = {
    promo: t.plan.promoText,
    free: t.plan.freeText,
    plus: t.plan.plusText,
    pro: t.plan.proText,
  }[summary.status];
  /** Short line for the "More" card: "4 days of promo left" / "Zones 2 / 3". */
  const shortText =
    summary.status === 'promo'
      ? t.plan.promoDays(summary.promoDaysLeft)
      : summary.status === 'pro'
        ? t.plan.allUnlocked
        : `${t.plan.zones} ${t.plan.usage(summary.ownZones, summary.maxZones)}`;
  return { statusName, statusText, shortText };
}
