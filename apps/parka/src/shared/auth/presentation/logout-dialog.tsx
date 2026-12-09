import * as Dialog from '@radix-ui/react-dialog';
import { closeModal, useModalMounted } from '@/shared/router/modal-stack';
import { Button } from '@/shared/ui/controls';
import { ModalFooter, MODAL_PADDING } from '@/shared/ui/modal-footer';

/** Sign-out confirmation stacked over the account drawer (it stays mounted underneath). */
export const LogoutDialog = ({
  modal,
  all,
  email,
  busy,
  onConfirm,
}: {
  /** Its id in the URL modal stack. */
  modal: string;
  all: boolean;
  email: string;
  busy: boolean;
  onConfirm: () => void;
}) => {
  useModalMounted(modal);
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !busy) closeModal(modal);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-(--z-modal) bg-overlay" />
        <Dialog.Content
          data-e2e="account-menu:logout-dialog"
          className={`fixed inset-x-4 bottom-[calc(var(--kb-inset,0rem)+1rem)] z-(--z-modal) mx-auto max-w-md rounded-4xl border border-line bg-card ${MODAL_PADDING} focus:outline-none lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2`}
        >
          <Dialog.Title className="text-base font-semibold">
            {all ? 'Wylogować ze wszystkich kont?' : 'Wylogować to konto?'}
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-ink-soft">
            {all
              ? 'Wszystkie konta zostaną wylogowane z tej przeglądarki. Aby wrócić, zalogujesz się ponownie.'
              : `Konto ${email} zostanie wylogowane z tej przeglądarki. Aby wrócić, zalogujesz się ponownie.`}
          </Dialog.Description>
          <ModalFooter className="flex justify-end gap-2">
            <Button
              variant="ghost"
              className="w-auto"
              disabled={busy}
              onClick={() => closeModal(modal)}
            >
              Anuluj
            </Button>
            <Button
              variant="danger"
              className="w-auto"
              disabled={busy}
              data-e2e="account-menu:logout-confirm"
              onClick={onConfirm}
            >
              Wyloguj
            </Button>
          </ModalFooter>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
