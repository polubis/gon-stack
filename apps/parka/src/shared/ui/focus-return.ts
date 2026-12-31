import { useState } from 'react';

const DIALOG = '[role="dialog"], [role="alertdialog"]';

/** Dialogs under another modal are hidden from assistive tech: skip them. */
export const topDialog = (): HTMLElement | undefined =>
  Array.from(document.querySelectorAll<HTMLElement>(DIALOG))
    .filter((el) => !el.closest('[aria-hidden="true"], [inert]'))
    .at(-1);

/** Back to `origin` while it is usable, else into the top modal. */
export const focusBack = (origin: Element | null): void => {
  const usable =
    origin instanceof HTMLElement &&
    origin !== document.body &&
    origin.isConnected &&
    !origin.matches(':disabled') &&
    !origin.closest('[aria-hidden="true"], [inert]');
  // No scroll: a saved list row may be scrolling into view right now.
  (usable ? origin : topDialog())?.focus({ preventScroll: true });
};

/** A menu item leaves with its menu: the menu's trigger is the opener then. */
const openerOf = (active: Element | null): Element | null => {
  const popover = active
    ?.closest('[role="menu"]')
    ?.closest('[role="dialog"][id]');
  const trigger =
    popover && document.querySelector(`[aria-controls="${popover.id}"]`);
  return trigger ?? active;
};

/**
 * `onCloseAutoFocus` for a dialog with no `Dialog.Trigger` (URL modals), which
 * Radix would leave on the page body. Remembers what was focused on mount.
 */
export const useFocusReturn = () => {
  const [opener] = useState(() => openerOf(document.activeElement));
  return (event: Event) => {
    event.preventDefault();
    focusBack(opener);
  };
};
