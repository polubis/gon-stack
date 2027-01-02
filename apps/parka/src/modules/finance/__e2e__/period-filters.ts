import type { Ctx } from '@/__e2e__/test';

type GetByE2e = Ctx['getByE2e'];

/** The period control of the finance sits in its filters panel. */
export const openFilters = async (getByE2e: GetByE2e): Promise<void> => {
  const drawer = getByE2e('finance:filters-drawer');
  if (await drawer.isVisible()) return;
  await getByE2e('finance:filters-open').click();
  await drawer.waitFor();
};

export const closeFilters = async (getByE2e: GetByE2e): Promise<void> => {
  await getByE2e('finance:filters-apply').click();
  await getByE2e('finance:filters-drawer').waitFor({ state: 'hidden' });
};

/** One period step back or forward, then back to the page. */
export const stepPeriod = async (
  getByE2e: GetByE2e,
  step: 'prev' | 'next',
): Promise<void> => {
  await openFilters(getByE2e);
  await getByE2e(`period-control:${step}`).click();
  await closeFilters(getByE2e);
};
