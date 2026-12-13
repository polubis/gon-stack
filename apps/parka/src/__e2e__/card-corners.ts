import type { Locator } from '@playwright/test';

/**
 * Whether the "show all" footer of `toggle` paints outside the rounded bottom
 * corners of its card: hit test just inside the footer's own two corners.
 */
export const footerLeaksOutOfCard = (toggle: Locator): Promise<boolean> =>
  toggle.evaluate((button) => {
    const footer = button.parentElement!;
    let card = footer.parentElement!;
    // Only the card rounds its top: the footer box rounds bottom corners at most.
    while (parseFloat(getComputedStyle(card).borderTopLeftRadius) === 0)
      card = card.parentElement!;
    // The card, not the footer: scrolling to the footer would shift the clipped box.
    card.scrollIntoView({ block: 'center', behavior: 'instant' });
    const { left, right, bottom } = footer.getBoundingClientRect();
    return [left + 0.25, right - 0.25].some((x) =>
      footer.contains(document.elementFromPoint(x, bottom - 0.25)),
    );
  });
