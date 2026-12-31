import { useEffect, useEffectEvent, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@repo/react-kit/cn';
import { useModal, useModalMounted } from '@/shared/router/modal-stack';

/**
 * URL-modal state for a small field popup (dictation, calculator): `open`
 * follows the URL, so native Back closes only it. When it closes by any route
 * (Back, Esc, reload, deep link) `onClosed` runs once; a modal found open on
 * mount (reload / deep link) is dropped through `drop`.
 */
export const useOverlayModal = (
  modal: string,
  drop: () => void,
  onClosed: () => void,
): boolean => {
  const { isOpen: open } = useModal(modal);
  useModalMounted(modal, open);

  const wasOpen = useRef(false);
  const settle = useEffectEvent((isOpen: boolean, mounting: boolean) => {
    if (isOpen && mounting) return drop();
    if (isOpen) return void (wasOpen.current = true);
    if (!wasOpen.current) return;
    wasOpen.current = false;
    onClosed();
  });
  const mounted = useRef(false);
  useEffect(() => {
    settle(open, !mounted.current);
    mounted.current = true;
  }, [open]);

  return open;
};

/**
 * Blocking centered popup card over a dimmed backdrop. Esc cancels (captured
 * before any dialog beneath it). Shared by the dictation and calculator popups.
 * Sits on the popover layer: its field may live in a popover, and as the later
 * portal it then paints over that popover.
 */
export const OverlayDialog = ({
  label,
  onCancel,
  className,
  children,
}: {
  label: string;
  onCancel: () => void;
  className?: string;
  children: ReactNode;
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        onCancel();
      }
    };
    // window capture runs before any document-level handler (e.g. a Radix dialog's Escape).
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onCancel]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      // Lifts the update banner above the backdrop.
      data-popup=""
      className="pointer-events-auto fixed inset-0 z-(--z-popover) grid place-items-center bg-ink/40 p-4 backdrop-blur-sm animate-overlay-in motion-reduce:animate-none"
    >
      <div
        className={cn(
          'flex w-full max-w-xs flex-col items-center gap-4 rounded-3xl bg-card p-6 shadow-popover animate-voice-card-in motion-reduce:animate-none',
          className,
        )}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
};
