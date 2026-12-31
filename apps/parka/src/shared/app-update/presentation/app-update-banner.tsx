import { RefreshCw, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import {
  returnFloatingFocus,
  watchFloatingFocus,
} from '@/shared/ui/floating-focus';
import { useAppUpdate } from './use-app-update';

const HOST_ID = 'app-update-host';

/** Body-level host: outside the app root, so a modal's inert/pointer lock misses it. */
const getHost = (): HTMLElement => {
  const existing = document.getElementById(HOST_ID);
  if (existing) return existing;
  const host = document.createElement('div');
  host.id = HOST_ID;
  // A live region is skipped when a modal hides the rest of the page.
  host.setAttribute('aria-live', 'polite');
  // An open modal sets pointer-events none on body; the banner stays clickable.
  host.style.pointerEvents = 'auto';
  // First in body: on a shared layer, popovers and toasts paint over it.
  document.body.insertBefore(host, document.body.firstChild);
  watchFloatingFocus(host);
  return host;
};

/**
 * Floating notice (overlays, so it never shifts the layout) offering a reload
 * when a newer version of the app has been deployed. Over a modal, Tab reaches
 * its buttons (see `floating-focus`). It sits on the popover layer, under
 * popovers; while a popup (dictation, calculator) covers the page it moves to
 * the toast layer, above the popup backdrop.
 */
export const AppUpdateBanner = () => {
  const { outdated, dismiss } = useAppUpdate();
  if (!outdated) return null;

  return createPortal(
    <div
      role="status"
      data-e2e="app-update:banner"
      // Keep an open modal from treating the banner as an outside click/focus.
      onPointerDown={(e) => e.stopPropagation()}
      onFocus={(e) => e.stopPropagation()}
      className="fixed top-4 left-1/2 z-(--z-popover) flex w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 animate-item-in items-center gap-3 rounded-3xl border border-line bg-card p-3 shadow-popover motion-reduce:animate-none sm:p-4 [body:has([data-popup])_&]:z-(--z-toast)"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
        <RefreshCw className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">
          Dostępna nowa wersja Parki
        </p>
        <p className="text-sm text-ink-soft">
          Odśwież stronę, aby korzystać z najnowszej wersji.
        </p>
      </div>
      <button
        type="button"
        onClick={() => window.location.reload()}
        data-e2e="app-update:refresh"
        className="cta shadow-cta shrink-0 rounded-full px-4 py-2 text-sm font-semibold hover:bg-brand-dark"
      >
        Odśwież
      </button>
      <button
        type="button"
        onClick={() => {
          if (getHost().contains(document.activeElement)) returnFloatingFocus();
          dismiss();
        }}
        aria-label="Zamknij informację o nowej wersji"
        data-e2e="app-update:dismiss"
        className="shrink-0 rounded-full p-1 text-ink-soft hover:text-ink"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>,
    getHost(),
  );
};
