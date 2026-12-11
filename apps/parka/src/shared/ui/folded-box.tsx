import type { ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useModal, useModalMounted } from '@/shared/router/modal-stack';
import { MODAL_PADDING } from '@/shared/ui/modal-footer';
import { FoldedList } from '@/shared/ui/show-all-fade';

const Popup = ({
  modal,
  title,
  onClose,
  children,
}: {
  modal: string;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) => {
  useModalMounted(modal);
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
          data-e2e="ui:fold-dialog"
          aria-describedby={undefined}
          className={`fixed inset-x-4 bottom-[calc(var(--kb-inset,0rem)+1rem)] z-(--z-modal) mx-auto max-h-[calc(100dvh-var(--kb-inset,0rem)-2rem)] max-w-md animate-pop-in overflow-y-auto scroll-in-radius rounded-4xl border border-line bg-card ${MODAL_PADDING} shadow-popover focus:outline-none motion-reduce:animate-none lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2`}
        >
          <div className="mb-3 flex items-center gap-3">
            <Dialog.Title className="min-w-0 flex-1 truncate text-base font-semibold">
              {title}
            </Dialog.Title>
            <Dialog.Close
              data-e2e="ui:fold-close"
              aria-label="Zamknij"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

/**
 * `FoldedList` that owns its popup: the same content in a fixed-height box
 * (fade + "Pokaż wszystkie") and, once opened, unfolded in a popup that lives
 * in the URL modal stack under `modal`.
 */
export const FoldedBox = ({
  modal,
  title,
  overflowing,
  className,
  children,
}: {
  modal: string;
  title: string;
  overflowing?: boolean;
  className?: string;
  children: ReactNode;
}) => {
  const popup = useModal(modal);
  return (
    <>
      <FoldedList
        overflowing={overflowing}
        className={className}
        onShowAll={popup.open}
        data-e2e="ui:fold-toggle"
      >
        {children}
      </FoldedList>
      {popup.isOpen ? (
        <Popup modal={modal} title={title} onClose={popup.close}>
          {children}
        </Popup>
      ) : null}
    </>
  );
};
