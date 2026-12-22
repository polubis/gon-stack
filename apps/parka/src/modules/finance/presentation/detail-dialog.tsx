import type { ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { useModalMounted } from '@/shared/router/modal-stack';
import { ModalFooter, MODAL_PADDING } from '@/shared/ui/modal-footer';

/** Footer of every popup: delete on the left, cancel and confirm on the right. */
export const DialogActions = ({
  danger,
  children,
}: {
  danger?: ReactNode;
  children: ReactNode;
}) => (
  <ModalFooter className="flex items-center gap-2">
    {danger}
    <div className="ml-auto flex gap-2">{children}</div>
  </ModalFooter>
);

/** Popup shell shared by every editable row of the expenses list. */
export const DetailDialog = ({
  modal,
  title,
  description,
  avatar,
  badge,
  onClose,
  wide = false,
  children,
  'data-e2e': dataE2e,
}: {
  /** Its id in the URL modal stack. */
  modal: string;
  title: string;
  description: string;
  avatar?: ReactNode;
  badge?: ReactNode;
  onClose: () => void;
  /** Room for side by side cards on large screens. */
  wide?: boolean;
  children: ReactNode;
  'data-e2e':
    | 'finance:detail'
    | 'finance:recurring-dialog'
    | 'finance:categories-dialog'
    | 'finance:limits-dialog'
    | 'finance:limit-dialog'
    | 'finance:expenses-dialog'
    | 'finance:bucket-dialog'
    | 'finance:stats-dialog';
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
          data-e2e={dataE2e}
          className={cn(
            `fixed inset-x-4 bottom-[calc(var(--kb-inset,0rem)+1rem)] z-(--z-modal) mx-auto max-h-[calc(100dvh-var(--kb-inset,0rem)-2rem)] animate-pop-in overflow-y-auto scroll-in-radius rounded-4xl border border-line bg-card ${MODAL_PADDING} shadow-popover focus:outline-none motion-reduce:animate-none lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2`,
            wide ? 'max-w-5xl' : 'max-w-md',
          )}
        >
          <div className="mb-3 flex items-center gap-3">
            {avatar}
            <div className="min-w-0 flex-1">
              <Dialog.Title className="truncate text-base font-semibold">
                {title}
              </Dialog.Title>
              <Dialog.Description className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
                {badge}
                {description}
              </Dialog.Description>
            </div>
            <Dialog.Close
              data-e2e={`finance:dialog-close:${dataE2e}`}
              aria-label="Zamknij"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-soft transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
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
