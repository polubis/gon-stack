import { useEffect, useSyncExternalStore } from 'react';
import { pushUrl, replaceUrl } from './navigation';

/**
 * Open modals live in the URL as repeated `modal` params, bottom first:
 * `?modal=expenses&modal=expense:e-1`. Opening pushes a history entry, so
 * Back closes only the topmost modal; loading the URL restores the stack.
 */
const PARAM = 'modal';
const CHANGE_EVENT = 'modal-stack:change';
const EMPTY: readonly string[] = [];

let cachedSearch = '';
let cachedStack: readonly string[] = EMPTY;
/** Leading modals that already finished mounting (see `view`). */
let settled: readonly string[] = EMPTY;
let cachedView: readonly string[] = EMPTY;
/** Modal whose Back is in flight: closing it twice must not step back twice. */
let closing: string | null = null;

const sharedPrefix = (a: readonly string[], b: readonly string[]): number => {
  let length = 0;
  while (length < a.length && a[length] === b[length]) length++;
  return length;
};

const read = (): readonly string[] => {
  const search = window.location.search;
  if (search !== cachedSearch) {
    cachedSearch = search;
    const ids = new URLSearchParams(search).getAll(PARAM);
    cachedStack = ids.length > 0 ? ids : EMPTY;
    settled = settled.slice(0, sharedPrefix(cachedStack, settled));
    closing = null;
  }
  return cachedStack;
};

/**
 * What the UI renders: the settled modals plus the next one. A URL that
 * opens several at once mounts them bottom-up, one commit apart, so each
 * Radix dialog hides (aria-hidden) only the ones beneath it, never itself.
 */
const view = (): readonly string[] => {
  const stack = read();
  const length = Math.min(stack.length, sharedPrefix(stack, settled) + 1);
  if (
    cachedView.length !== length ||
    cachedView.some((id, i) => id !== stack[i])
  )
    cachedView = length === 0 ? EMPTY : stack.slice(0, length);
  return cachedView;
};

let subscribers = 0;

const subscribe = (notify: () => void) => {
  subscribers++;
  window.addEventListener('popstate', notify);
  window.addEventListener(CHANGE_EVENT, notify);
  return () => {
    window.removeEventListener('popstate', notify);
    window.removeEventListener(CHANGE_EVENT, notify);
    // Nothing on screen any more: the next stack mounts from scratch.
    if (--subscribers === 0) {
      cachedSearch = '';
      cachedStack = EMPTY;
      cachedView = EMPTY;
      settled = EMPTY;
    }
  };
};

const hrefWith = (stack: readonly string[]): string => {
  const url = new URL(window.location.href);
  url.searchParams.delete(PARAM);
  stack.forEach((id) => url.searchParams.append(PARAM, id));
  return url.pathname + url.search + url.hash;
};

const notify = () => window.dispatchEvent(new Event(CHANGE_EVENT));

/** History entries pushed by `openModal` remember the stack size they made. */
const pushedDepth = (): number | null => {
  const state = window.history.state as { modalDepth?: number } | null;
  return state?.modalDepth ?? null;
};

/** Pushes `id` on top of the open modals. Opening an open modal is a no-op. */
export const openModal = (id: string): void => {
  if (typeof window === 'undefined') return;
  const stack = read();
  if (stack.includes(id)) return;
  const next = [...stack, id];
  pushUrl(hrefWith(next), { modalDepth: next.length });
  notify();
};

const pathOf = (url: URL): string => url.pathname + url.search + url.hash;

/**
 * Stepping Back drops the URL the modal was opened from over any query change
 * made while it was open (e.g. a period picked in a popover that then closes).
 * Re-applies those changes once Back has settled.
 */
const keepQueryAcrossBack = (): void => {
  queueMicrotask(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete(PARAM);
    const target = pathOf(url);
    const base = window.location.pathname;
    window.addEventListener(
      'popstate',
      () => {
        const now = new URL(window.location.href);
        if (now.pathname !== base) return;
        const wanted = new URL(target, window.location.origin);
        now.searchParams
          .getAll(PARAM)
          .forEach((id) => wanted.searchParams.append(PARAM, id));
        if (pathOf(now) !== pathOf(wanted))
          replaceUrl(pathOf(wanted), window.history.state);
      },
      // Capture: run before the app's own popstate readers see the old URL.
      { once: true, capture: true },
    );
  });
};

const close = (id: string, keepQuery: boolean): void => {
  const stack = read();
  const index = stack.lastIndexOf(id);
  if (index === -1) return;
  if (index === stack.length - 1 && pushedDepth() === stack.length) {
    if (closing === id) return;
    closing = id;
    if (keepQuery) keepQueryAcrossBack();
    window.history.back();
    return;
  }
  replaceUrl(hrefWith(stack.filter((_, i) => i !== index)));
  notify();
};

/**
 * Closes a modal. The topmost one opened by a push steps Back (same as the
 * browser button); a deep-linked or buried one just leaves the URL.
 */
export const closeModal = (id: string): void => {
  if (typeof window === 'undefined') return;
  close(id, true);
};

/**
 * Swaps the open modal `from` for `to` in place: no history step, so an
 * in-flight Back can never undo `to`. Falls back to a plain open when
 * `from` is not on the stack.
 */
export const replaceModal = (from: string, to: string): void => {
  if (typeof window === 'undefined') return;
  const stack = read();
  const index = stack.lastIndexOf(from);
  if (index === -1) return openModal(to);
  if (stack.includes(to)) return closeModal(from);
  const next = stack.map((id, i) => (i === index ? to : id));
  replaceUrl(hrefWith(next), window.history.state as Record<string, unknown>);
  notify();
};

/**
 * Closes a modal, then runs `then` once the URL has settled. Stepping Back
 * is async, so URL writes made before it would be undone by it.
 */
export const closeModalThen = (id: string, then: () => void): void => {
  if (typeof window === 'undefined') return;
  const stack = read();
  const goesBack =
    stack.lastIndexOf(id) === stack.length - 1 &&
    pushedDepth() === stack.length &&
    closing !== id;
  if (goesBack) window.addEventListener('popstate', then, { once: true });
  close(id, false);
  if (!goesBack) then();
};

export const useModalStack = (): readonly string[] =>
  useSyncExternalStore(subscribe, view, () => EMPTY);

/**
 * Marks a modal as on screen, which lets the modal above it mount (see
 * `view`). Components use `useModalMounted`; plain-DOM modals call this.
 */
export const settleModal = (id: string): void => {
  const stack = read();
  const index = stack.indexOf(id);
  if (index === -1 || settled.length > index) return;
  settled = stack.slice(0, index + 1);
  notify();
};

/**
 * Call from the component that renders a modal, once it is on screen:
 * lets the modal above it mount (see `view`).
 */
export const useModalMounted = (id: string, active = true): void => {
  useEffect(() => {
    if (!active) return;
    settleModal(id);
  }, [id, active]);
};

/** Non-React reads for plain-DOM modals: whether `id` is on the stack, and change notifications. */
export const isModalOpen = (id: string): boolean =>
  typeof window !== 'undefined' && read().includes(id);

export const subscribeToModals = subscribe;

/** One modal's visibility, driven by the URL. */
export const useModal = (id: string) => {
  const stack = useModalStack();
  return {
    isOpen: stack.includes(id),
    open: () => openModal(id),
    close: () => closeModal(id),
  };
};
