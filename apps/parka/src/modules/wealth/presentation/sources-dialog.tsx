import { CalendarClock, Pencil, Plus, Trash2 } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { closeModal, openModal } from '@/shared/router/modal-stack';
import { APP_ROUTER } from '@/shared/router/routes';
import { Button } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { Skeleton } from '@/shared/ui/skeleton';
import {
  changeProps,
  revealChange,
  useEntrance,
  useListChanges,
  type ChangePhase,
} from '@/shared/ui/list-changes';
import { ERROR_CODES } from '../configuration/constraints';
import { money } from '../domain/labels';
import type { IncomeSource } from '../domain/models';
import { useContext } from './context';
import { ICON_BUTTON, WealthDialog } from './dialog';
import { INCOME_KIND_ICON } from './kind-icons';
import { NEW_SOURCE_MODAL, sourceDeleteModal, sourceModal } from './modal-ids';
import { stagger } from './stagger';

const SourceRow = ({
  source,
  phase,
  at,
}: {
  source: IncomeSource;
  phase: ChangePhase;
  at: number;
}) => {
  const change = changeProps(phase);
  const entrance = useEntrance(phase);
  const Icon = INCOME_KIND_ICON[source.kind];
  return (
    <li
      ref={revealChange(phase)}
      aria-hidden={change['aria-hidden']}
      inert={change.inert}
      onAnimationEnd={entrance.onAnimationEnd}
      style={entrance.entering ? stagger(at) : undefined}
      data-e2e={`wealth:source:${source.id}`}
      className={cn(
        'border-b border-line last:border-0',
        entrance.entering && 'animate-item-in motion-reduce:animate-none',
        change.className,
      )}
    >
      <div className="flex items-center gap-2 px-3 py-2.5">
        <Icon
          className="h-5 w-5 shrink-0 text-ink-soft max-[30rem]:hidden"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 break-words text-sm font-medium">
            {source.name}
          </p>
          <p className="text-xs text-ink-soft">
            {money(source.amount)}, {source.dayOfMonth}. dnia
            {source.active ? '' : ' · wstrzymane'}
          </p>
        </div>
        <button
          type="button"
          aria-label={`Edytuj źródło ${source.name}`}
          className={ICON_BUTTON}
          onClick={() => openModal(sourceModal(source.id))}
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={`Usuń źródło ${source.name}`}
          className={cn(ICON_BUTTON, 'text-danger')}
          onClick={() => openModal(sourceDeleteModal(source.id))}
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
};

/** The one place monthly income sources are added, edited and deleted. */
export const SourcesDialog = ({ modal }: { modal: string }) => {
  const ctx = useContext();
  const { sources } = ctx.useData();
  const ready = ctx.useReady();
  const error = ctx.useError();
  const rows = useListChanges(sources, (s) => s.id, String(ready));
  const add = (
    <Button
      className="w-auto px-3 py-2"
      data-e2e="wealth:source-new"
      onClick={() => openModal(NEW_SOURCE_MODAL)}
    >
      <Plus className="h-4 w-4" aria-hidden="true" /> Dodaj
    </Button>
  );

  return (
    <WealthDialog
      modal={modal}
      data-e2e="wealth:sources-dialog"
      title="Źródła przychodów"
      description="Stałe wpływy oczekiwane co miesiąc."
      onClose={() => closeModal(modal)}
    >
      {error ? (
        <ErrorState
          title="Nie udało się wczytać źródeł"
          code={ERROR_CODES.load}
          description={error}
          onRetry={ctx.load}
          backHref={APP_ROUTER.finance()}
        />
      ) : !ready ? (
        <div className="space-y-2" aria-busy="true">
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-14 w-full rounded-xl" />
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="Nie masz jeszcze źródeł"
          description="Dodaj pensję lub najem, a zobaczysz, czego się spodziewać."
          action={add}
        />
      ) : (
        <>
          <div className="mb-3 flex justify-end">{add}</div>
          <ul className="max-h-80 overflow-y-auto overflow-x-hidden rounded-2xl border border-line pr-1">
            {rows.map(({ key, item, phase, at }) => (
              <SourceRow key={key} source={item} phase={phase} at={at} />
            ))}
          </ul>
        </>
      )}
    </WealthDialog>
  );
};
