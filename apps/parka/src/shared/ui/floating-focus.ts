import { focusBack, topDialog } from './focus-return';

/**
 * Keyboard access to floating layers (toasts, update banner) over a modal. A
 * modal's focus trap only cycles its own elements, so the layer buttons are
 * spliced into the Tab order of the top modal: last element <-> layers <->
 * first element. Without a layer button, or without a dialog, nothing here acts.
 */
const TABBABLE =
  'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]';

/** Where focus was before it entered the layers. */
let origin: HTMLElement | null = null;
const layers = new Set<HTMLElement>();

const inLayers = (node: EventTarget | null): boolean =>
  node instanceof Node &&
  Array.from(layers).some((layer) => layer.contains(node));

const tabbables = (root: HTMLElement): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (el) =>
      el.tabIndex >= 0 &&
      !el.matches(':disabled, [type="hidden"]') &&
      !el.closest('[inert]') &&
      (el.checkVisibility?.({ visibilityProperty: true }) ?? true),
  );

const onTab = (event: KeyboardEvent) => {
  if (event.key !== 'Tab' || event.ctrlKey || event.altKey || event.metaKey)
    return;
  const buttons = Array.from(layers)
    .filter((layer) => layer.isConnected)
    .flatMap(tabbables);
  const dialog = buttons.length > 0 ? topDialog() : undefined;
  const active = document.activeElement;
  if (!dialog || !(active instanceof HTMLElement)) return;

  const back = event.shiftKey;
  const items = tabbables(dialog);
  let next: HTMLElement | undefined;
  if (inLayers(active)) {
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
 * `document`, so a move into a layer stops at `body`.
 */
const onFocusOut = (event: FocusEvent) => {
  if (inLayers(event.relatedTarget)) event.stopPropagation();
};

const onFocusIn = (event: FocusEvent) => {
  const from = event.relatedTarget;
  if (inLayers(from)) return;
  origin = from instanceof HTMLElement ? from : null;
};

export const watchFloatingFocus = (layer: HTMLElement): void => {
  layers.add(layer);
  // Same function references: adding them again is a no-op.
  layer.addEventListener('focusin', onFocusIn);
  document.body.addEventListener('focusout', onFocusOut);
  window.addEventListener('keydown', onTab, true);
};

/** For a layer leaving while focused: back where it came from, else the modal. */
export const returnFloatingFocus = (): void => focusBack(origin);
