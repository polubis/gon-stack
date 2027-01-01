import { Loader2, Trash2 } from 'lucide-react';
import type { E2eId } from '@/__e2e__/selectors';
import { Button } from '@/shared/ui/controls';
import { DialogActions } from './dialog';

/** Footer of a wealth form: delete on the left, cancel and a submit that spins. */
export const FormActions = ({
  saving,
  disabled,
  submitLabel = 'Zapisz',
  onCancel,
  onDelete,
  deleteLabel,
  'data-e2e': dataE2e,
}: {
  saving: boolean;
  disabled: boolean;
  submitLabel?: string;
  onCancel: () => void;
  onDelete?: () => void;
  deleteLabel?: string;
  'data-e2e': E2eId;
}) => (
  <DialogActions>
    {onDelete ? (
      <Button
        variant="danger"
        className="mr-auto w-auto px-3"
        aria-label={deleteLabel}
        data-e2e="wealth:delete"
        disabled={saving}
        onClick={onDelete}
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
        <span className="max-[30rem]:sr-only">Usuń</span>
      </Button>
    ) : null}
    <Button variant="ghost" className="w-auto" onClick={onCancel}>
      Anuluj
    </Button>
    <Button
      type="submit"
      className="w-auto"
      disabled={disabled || saving}
      aria-busy={saving}
      data-e2e={dataE2e}
    >
      {saving ? (
        <Loader2
          className="h-4 w-4 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
      ) : null}
      {submitLabel}
    </Button>
  </DialogActions>
);
