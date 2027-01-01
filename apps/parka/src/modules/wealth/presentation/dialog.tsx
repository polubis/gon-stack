import type { ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { E2eId } from '@/__e2e__/selectors';
import { useModalMounted } from '@/shared/router/modal-stack';
import { ModalFooter, MODAL_PADDING } from '@/shared/ui/modal-footer';
import { useFocusReturn } from '@/shared/ui/focus-return';

/** Footer of every wealth popup: cancel and confirm on the right. */
export const DialogActions = ({ children }: { children: ReactNode }) => (
  <ModalFooter className="flex flex-wrap items-center justify-end gap-2">
    {children}
  </ModalFooter>
);

export const ICON_BUTTON =
  'grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-soft transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50';

/** Popup shell of the wealth forms and lists (same look as finance). */
export const WealthDialog = ({
  modal,
  title,
  description,
  badge,
  actions,
  onClose,
  children,
  'data-e2e': dataE2e,
}: {
  /** Its id in the URL modal stack. */
  modal: string;
  title: string;
  description: string;
  badge?: ReactNode;
  /** Icon buttons beside the close button. */
  actions?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  'data-e2e': E2eId;
}) => {
  useModalMounted(modal);
  const returnFocus = useFocusReturn();
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-(--z-modal) bg-overlay" />
        <Dialog.Content
          data-e2e={dataE2e}
          onCloseAutoFocus={returnFocus}
          onOpenAutoFocus={(e) => {
            // Focus the dialog itself: no input grabs focus, so no mobile keyboard pops up.
            e.preventDefault();
            if (e.target instanceof HTMLElement) e.target.focus();
          }}
          className={`fixed inset-x-4 bottom-[calc(var(--kb-inset,0rem)+1rem)] z-(--z-modal) mx-auto max-h-[calc(100dvh-var(--kb-inset,0rem)-2rem)] max-w-md animate-pop-in overflow-y-auto scroll-in-radius rounded-4xl border border-line bg-card ${MODAL_PADDING} shadow-popover focus:outline-none motion-reduce:animate-none lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2`}
        >
          <div className="mb-3 flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <Dialog.Title className="truncate text-base font-semibold">
                {title}
              </Dialog.Title>
              <Dialog.Description className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
                {badge}
                {description}
              </Dialog.Description>
            </div>
            {actions}
            <Dialog.Close aria-label="Zamknij" className={ICON_BUTTON}>
              <X className="h-4 w-4" aria-hidden="true" />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
