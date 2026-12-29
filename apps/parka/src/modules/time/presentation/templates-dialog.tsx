import { ChevronRight, FileText, Plus } from 'lucide-react';
import { openModal } from '@/shared/router/modal-stack';
import { Button } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';
import { CategoryAvatar } from '@/shared/ui/category-chip';
import {
  changeProps,
  revealChange,
  useEntrance,
  useListChanges,
  type ChangePhase,
} from '@/shared/ui/list-changes';
import { cn } from '@repo/react-kit/cn';
import type { Category, Template } from '../domain/models';
import { useContext } from './context';
import { editTemplateModal, NEW_TEMPLATE_MODAL } from './modal-ids';
import { ModalShell } from './modal-shell';
import { stagger } from './stagger';

const TemplateRow = ({
  template: t,
  category,
  phase,
  at,
}: {
  template: Template;
  category: Category | undefined;
  phase: ChangePhase;
  at: number;
}) => {
  const change = changeProps(phase);
  const entrance = useEntrance(phase);
  return (
    <li
      ref={revealChange(phase)}
      aria-hidden={change['aria-hidden']}
      inert={change.inert}
      onAnimationEnd={entrance.onAnimationEnd}
      style={entrance.entering ? stagger(at) : undefined}
      className={cn(
        'border-b border-line last:border-0',
        entrance.entering && 'animate-item-in motion-reduce:animate-none',
        change.className,
      )}
    >
      <button
        type="button"
        onClick={() => openModal(editTemplateModal(t.id))}
        className="flex w-full items-center gap-3 px-3 py-3 text-left transition-colors hover:bg-hover-soft focus-visible:bg-hover-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
      >
        {category ? <CategoryAvatar category={category} /> : null}
        <span className="sr-only">Edytuj szablon</span>{' '}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{t.title}</span>{' '}
          <span className="block truncate text-xs text-ink-soft">
            {[category?.name, t.at ?? 'cały dzień'].filter(Boolean).join(' · ')}
          </span>
        </span>
        <ChevronRight className="h-5 w-5 text-ink-soft" aria-hidden="true" />
      </button>
    </li>
  );
};

/** Browse list of the task templates, same rows and actions as the categories list. */
export const TemplatesDialog = ({ modal }: { modal: string }) => {
  const { templates, categories, initializing } = useContext();
  const rows = useListChanges(templates, (t) => t.id, String(initializing));
  const add = (
    <Button
      onClick={() => openModal(NEW_TEMPLATE_MODAL)}
      className="w-auto px-3 py-2"
    >
      <Plus className="h-4 w-4" aria-hidden="true" /> Dodaj
    </Button>
  );

  return (
    <ModalShell
      modal={modal}
      data-e2e="time:templates-dialog"
      title="Szablony"
      description="Gotowe ustawienia zadań do użycia w nowym zadaniu."
    >
      {templates.length === 0 && rows.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Nie masz jeszcze szablonów"
          description="Dodaj pierwszy szablon, by szybciej tworzyć podobne zadania."
          action={add}
        />
      ) : (
        <>
          <div className="mb-3 flex justify-end">{add}</div>
          <ul className="max-h-80 overflow-y-auto overflow-x-hidden rounded-2xl border border-line bg-card">
            {rows.map(({ key, item, phase, at }) => (
              <TemplateRow
                key={key}
                template={item}
                category={categories.find((c) => c.id === item.categoryId)}
                phase={phase}
                at={at}
              />
            ))}
          </ul>
        </>
      )}
    </ModalShell>
  );
};
