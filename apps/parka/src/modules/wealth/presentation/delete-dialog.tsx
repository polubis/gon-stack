import { closeModal, closeModalThen } from '@/shared/router/modal-stack';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import type { Change } from '../domain/models';
import { useContext } from './context';

/**
 * Confirmation stacked over what is being deleted. Confirming closes it and
 * the popup of the deleted item, then removes the row, so it is seen leaving.
 */
export const DeleteDialog = ({
  modal,
  parent,
  title,
  description,
  change,
}: {
  modal: string;
  /** Popup of the deleted item, closed with the confirmation. */
  parent?: string;
  title: string;
  description: string;
  change: Change;
}) => {
  const ctx = useContext();
  const remove = () => {
    ctx.commit(change);
  };
  return (
    <ConfirmDialog
      modal={modal}
      title={title}
      description={description}
      confirmLabel="Usuń"
      dialogE2e="wealth:delete-dialog"
      confirmE2e="wealth:delete-confirm"
      onClose={() => closeModal(modal)}
      onConfirm={() =>
        closeModalThen(modal, () => {
          if (parent) closeModalThen(parent, remove);
          else remove();
        })
      }
    />
  );
};
