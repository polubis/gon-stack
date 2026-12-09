import { Inbox, Plus, SlidersHorizontal } from 'lucide-react';
import { openModal } from '@/shared/router/modal-stack';
import { Button } from '@/shared/ui/controls';
import { BacklogFiltersNote } from '@/shared/ui/backlog-filters-note';
import { EmptyState } from '@/shared/ui/empty-state';
import {
  activeFilterCount,
  describeFilters,
  NO_FILTERS,
} from '../domain/filters';
import { useContext } from './context';
import { NEW_BACKLOG_TOPIC_MODAL } from './modal-ids';
import { ModalShell } from './modal-shell';
import { TopicList } from './topic-list';

/** Topics without a study day. Set a day in a topic to plan it. */
export const BacklogDialog = ({ modal }: { modal: string }) => {
  const { backlog, filters, setFilters, categories, catalogs, tags } =
    useContext();
  const narrowed = activeFilterCount(filters) > 0;
  return (
    <ModalShell
      modal={modal}
      data-e2e="knowledge:backlog-dialog"
      title="Backlog"
      description="Tematy bez dnia nauki."
    >
      {narrowed && backlog.length > 0 ? (
        <BacklogFiltersNote
          data-e2e="knowledge:backlog-filters-note"
          className="mb-3"
          description={describeFilters(filters, categories, catalogs, tags)}
          onReset={() =>
            setFilters({
              ...NO_FILTERS,
              catalogId: filters.catalogId,
              sort: filters.sort,
              direction: filters.direction,
            })
          }
        />
      ) : null}
      <div className="mb-3 flex justify-end">
        <Button
          className="w-auto px-3 py-2"
          onClick={() => openModal(NEW_BACKLOG_TOPIC_MODAL)}
        >
          <Plus className="size-4" aria-hidden="true" /> Dodaj
        </Button>
      </div>
      {backlog.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={narrowed ? 'Brak wyników' : 'Backlog jest pusty'}
          description={
            narrowed
              ? `Brak wyników dla ${describeFilters(filters, categories, catalogs, tags)}.`
              : 'Tematy bez dnia nauki pojawią się tutaj.'
          }
          action={
            narrowed ? (
              <Button
                variant="ghost"
                data-e2e="knowledge:backlog-clear-filters"
                onClick={() =>
                  setFilters({ ...NO_FILTERS, catalogId: filters.catalogId })
                }
                className="w-auto px-3 py-2"
              >
                <SlidersHorizontal className="size-4" aria-hidden="true" />{' '}
                Wyczyść filtry
              </Button>
            ) : undefined
          }
        />
      ) : (
        <TopicList topics={backlog} scope="backlog" folded={false} grouped />
      )}
    </ModalShell>
  );
};
