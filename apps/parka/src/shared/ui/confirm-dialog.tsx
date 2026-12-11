import * as Dialog from '@radix-ui/react-dialog';
import type { E2eId } from '@/__e2e__/selectors';
import { useModalMounted } from '@/shared/router/modal-stack';
import { Button } from '@/shared/ui/controls';
import { ModalFooter, MODAL_PADDING } from '@/shared/ui/modal-footer';

type Props = {
  /** Its id in the URL modal stack. */
  modal: string;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  dialogE2e: E2eId;
  confirmE2e: E2eId;
};

/** Confirmation for the actions that cannot be taken back. */
export const ConfirmDialog = ({
  modal,
  title,
  description,
  confirmLabel,
  onConfirm,
  onClose,
  dialogE2e,
  confirmE2e,
}: Props) => {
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
          data-e2e={dialogE2e}
          className={`fixed inset-x-4 bottom-[calc(var(--kb-inset,0rem)+1rem)] z-(--z-modal) mx-auto max-w-md animate-pop-in rounded-4xl border border-line bg-card ${MODAL_PADDING} shadow-popover focus:outline-none motion-reduce:animate-none lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2`}
        >
          <Dialog.Title className="text-base font-semibold">
            {title}
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-ink-soft">
            {description}
          </Dialog.Description>
          <ModalFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" className="sm:w-auto" onClick={onClose}>
              Anuluj
            </Button>
            <Button
              variant="danger"
              className="sm:w-auto"
              data-e2e={confirmE2e}
              onClick={onConfirm}
            >
              {confirmLabel}
            </Button>
          </ModalFooter>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
