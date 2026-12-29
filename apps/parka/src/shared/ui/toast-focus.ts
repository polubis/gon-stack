/**
 * Keyboard access to toasts over a modal. A modal's focus trap only cycles its
 * own elements, so the toast buttons are spliced into the Tab order of the top
 * modal: last element <-> toasts <-> first element. Without a toast, or without
 * a dialog, nothing here acts.
 */
const DIALOG = '[role="dialog"], [role="alertdialog"]';
const TABBABLE =
  'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]';

/** Where focus was before it entered the toasts. */
let origin: HTMLElement | null = null;
let stack: HTMLElement | null = null;

const tabbables = (root: HTMLElement): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (el) =>
      el.tabIndex >= 0 &&
      !el.matches(':disabled, [type="hidden"]') &&
      !el.closest('[inert]') &&
      (el.checkVisibility?.({ visibilityProperty: true }) ?? true),
  );

/** Dialogs under another modal are hidden from assistive tech: skip them. */
const topDialog = (): HTMLElement | undefined =>
  Array.from(document.querySelectorAll<HTMLElement>(DIALOG))
    .filter((el) => !el.closest('[aria-hidden="true"], [inert]'))
    .at(-1);

const onTab = (event: KeyboardEvent) => {
  if (event.key !== 'Tab' || event.ctrlKey || event.altKey || event.metaKey)
    return;
  const buttons = stack ? tabbables(stack) : [];
  const dialog = buttons.length > 0 ? topDialog() : undefined;
  const active = document.activeElement;
  if (!dialog || !(active instanceof HTMLElement)) return;

  const back = event.shiftKey;
  const items = tabbables(dialog);
  let next: HTMLElement | undefined;
  if (stack?.contains(active)) {
    next =
      buttons[buttons.indexOf(active) + (back ? -1 : 1)] ??
      (back ? items.at(-1) : items[0]) ??
      dialog;
  } else if (dialog.contains(active)) {
    const atEdge = back
      ? active === dialog || active === items[0]
      : items.length === 0 || active === items.at(-1);
    if (atEdge) next = back ? buttons.at(-1) : buttons[0];
  }
  if (!next) return;
  event.preventDefault();
  event.stopPropagation();
  next.focus();
};

/**
 * A focus trap pulls focus back as soon as it leaves its dialog. It listens on
 * `document`, so a move into the toasts stops at `body`.
 */
const onFocusOut = (event: FocusEvent) => {
  if (
    event.relatedTarget instanceof Node &&
    stack?.contains(event.relatedTarget)
  )
    event.stopPropagation();
};

const onFocusIn = (event: FocusEvent) => {
  const from = event.relatedTarget;
  if (from instanceof Node && stack?.contains(from)) return;
  origin = from instanceof HTMLElement ? from : null;
};

export const watchToastFocus = (toasts: HTMLElement): void => {
  stack = toasts;
  toasts.addEventListener('focusin', onFocusIn);
  // Same function references: adding them again is a no-op.
  document.body.addEventListener('focusout', onFocusOut);
  window.addEventListener('keydown', onTab, true);
};

/** For a toast leaving while focused: back where it came from, else the modal. */
export const returnToastFocus = (): void => {
  const usable =
    origin?.isConnected &&
    !origin.matches(':disabled') &&
    !origin.closest('[aria-hidden="true"], [inert]');
  (usable ? origin : topDialog())?.focus();
};
