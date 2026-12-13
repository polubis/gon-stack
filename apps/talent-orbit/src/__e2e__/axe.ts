import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

export const expectNoWcagViolations = async (
  { page }: { page: Page },
  /** Rules with a reported, not yet fixed violation on this page. */
  knownIssues: string[] = [],
) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(WCAG_TAGS)
    .disableRules(knownIssues)
    .analyze();

  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
};
