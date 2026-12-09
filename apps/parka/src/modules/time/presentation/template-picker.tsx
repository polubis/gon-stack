import { useState } from 'react';
import { openModal } from '@/shared/router/modal-stack';
import { Field, Select } from '@/shared/ui/controls';
import { ManageLink } from '@/shared/ui/manage-link';
import type { Template } from '../domain/models';
import { useContext } from './context';
import { TEMPLATES_MODAL } from './modal-ids';

/** Optional select of the saved templates; picking one hands it to `onPick` to prefill the form. */
export const TemplatePicker = ({
  onPick,
}: {
  onPick: (template: Template) => void;
}) => {
  const { templates } = useContext();
  const [picked, setPicked] = useState('');
  return (
    <Field
      label="Szablon"
      action={
        <ManageLink
          aria-label="Zarządzaj szablonami"
          data-e2e="time:template-manage"
          onClick={() => openModal(TEMPLATES_MODAL)}
        />
      }
    >
      <Select
        data-e2e="time:template-select"
        value={templates.some((t) => t.id === picked) ? picked : ''}
        placeholder={
          templates.length === 0 ? 'Brak szablonów' : 'Wybierz szablon'
        }
        disabled={templates.length === 0}
        options={templates.map((t) => ({ value: t.id, label: t.title }))}
        onValueChange={(id) => {
          const template = templates.find((t) => t.id === id);
          if (!template) return;
          setPicked(template.id);
          onPick(template);
        }}
      />
    </Field>
  );
};
