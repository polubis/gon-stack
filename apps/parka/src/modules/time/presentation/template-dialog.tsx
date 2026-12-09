import { useState, type SubmitEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { Button, Field, Input, Toggle } from '@/shared/ui/controls';
import { ClearableInput } from '@/shared/ui/clearable';
import { closeModal, openModal } from '@/shared/router/modal-stack';
import { ModalFooter } from '@/shared/ui/modal-footer';
import {
  DEFAULT_PRIORITY_ID,
  DEFAULT_TIME,
  TASK_TITLE_MAX_LENGTH,
} from '../configuration/constraints';
import { newTemplateId } from '../domain/ids';
import type { CategoryId, PriorityId, Template } from '../domain/models';
import { CategoryPicker } from './category-picker';
import { useContext } from './context';
import { DescriptionField } from './description-field';
import { deleteTemplateModal } from './modal-ids';
import { ModalShell } from './modal-shell';
import { PriorityPicker } from './priority-picker';

/** Template form (new, or `template` being edited): the task form without a day. */
export const TemplateDialog = ({
  modal,
  template,
}: {
  modal: string;
  template?: Template;
}) => {
  const {
    categories,
    priorities,
    newCategory,
    newPriority,
    createTemplate,
    updateTemplate,
  } = useContext();
  const [title, setTitle] = useState(template?.title ?? '');
  const [description, setDescription] = useState(template?.description ?? '');
  const [pickedCategory, setCategoryId] = useState<CategoryId | undefined>(
    template?.categoryId,
  );
  const [pickedPriority, setPriorityId] = useState<PriorityId | undefined>(
    template?.priorityId,
  );
  const categoryId = categories.some((item) => item.id === pickedCategory)
    ? pickedCategory
    : categories[0]?.id;
  const priorityId = priorities.some((item) => item.id === pickedPriority)
    ? pickedPriority
    : (priorities.find((item) => item.id === DEFAULT_PRIORITY_ID)?.id ??
      priorities[0]?.id);
  // Select what was just created in the stacked form (adjusted while rendering).
  const [seenCategory, setSeenCategory] = useState(newCategory);
  if (newCategory !== seenCategory) {
    setSeenCategory(newCategory);
    if (newCategory) setCategoryId(newCategory.id);
  }
  const [seenPriority, setSeenPriority] = useState(newPriority);
  if (newPriority !== seenPriority) {
    setSeenPriority(newPriority);
    if (newPriority) setPriorityId(newPriority.id);
  }
  const [allDay, setAllDay] = useState(!template || template.at === null);
  const [at, setAt] = useState(template?.at ?? DEFAULT_TIME);
  const [touched, setTouched] = useState(false);

  const titleError = title.trim() === '' ? 'Podaj nazwę szablonu.' : null;
  const atError = !allDay && at === '' ? 'Podaj godzinę.' : null;
  const pickError =
    categoryId === undefined
      ? 'Wybierz kategorię.'
      : priorityId === undefined
        ? 'Wybierz priorytet.'
        : null;

  const submit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTouched(true);
    if (
      titleError !== null ||
      atError !== null ||
      categoryId === undefined ||
      priorityId === undefined
    )
      return;
    const next: Template = {
      id: template?.id ?? newTemplateId(),
      title: title.trim(),
      description: description.trim() || null,
      categoryId,
      priorityId,
      at: allDay ? null : at,
    };
    if (template) updateTemplate(next);
    else createTemplate(next);
    closeModal(modal);
  };

  return (
    <ModalShell
      modal={modal}
      data-e2e="time:template-dialog"
      title={template ? 'Edytuj szablon' : 'Nowy szablon'}
      description="Te same pola co w zadaniu, bez dnia. Użyjesz go w formularzu nowego zadania."
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label="Nazwa" required>
          <ClearableInput
            type="text"
            data-e2e="time:template-name"
            value={title}
            maxLength={TASK_TITLE_MAX_LENGTH}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="np. Cotygodniowy raport"
            autoComplete="off"
            aria-invalid={touched && titleError !== null}
            aria-describedby={
              touched && titleError ? 'template-title-error' : undefined
            }
          />
          {touched && titleError ? (
            <span
              id="template-title-error"
              role="alert"
              className="mt-1 block text-xs text-danger"
            >
              {titleError}
            </span>
          ) : null}
        </Field>
        <DescriptionField value={description} onChange={setDescription} />
        <CategoryPicker value={categoryId} onChange={setCategoryId} />
        <PriorityPicker value={priorityId} onChange={setPriorityId} />
        <Field label="Godzina" required={!allDay}>
          <Input
            type="time"
            value={at}
            disabled={allDay}
            aria-invalid={touched && atError !== null}
            onChange={(e) => setAt(e.target.value)}
            className="disabled:opacity-50"
          />
        </Field>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium">Cały dzień</span>
          <Toggle label="Cały dzień" checked={allDay} onChange={setAllDay} />
        </div>
        {touched && (pickError ?? atError) ? (
          <span role="alert" className="-mt-3 block text-xs text-danger">
            {pickError ?? atError}
          </span>
        ) : null}
        <ModalFooter className="flex items-center gap-2">
          {template ? (
            <Button
              variant="danger"
              data-e2e="time:template-delete"
              onClick={() => openModal(deleteTemplateModal(template.id))}
              className="w-auto"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Usuń
            </Button>
          ) : null}
          <div className="ml-auto flex gap-2">
            <Button
              variant="ghost"
              onClick={() => closeModal(modal)}
              className="w-auto"
            >
              Anuluj
            </Button>
            <Button
              type="submit"
              data-e2e="time:template-save"
              className="w-auto"
            >
              {template ? 'Zapisz' : 'Dodaj'}
            </Button>
          </div>
        </ModalFooter>
      </form>
    </ModalShell>
  );
};
