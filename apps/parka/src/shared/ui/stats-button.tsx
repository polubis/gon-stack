import * as Dialog from '@radix-ui/react-dialog';
import { BarChart3, Construction } from 'lucide-react';
import {
  closeModal,
  openModal,
  useModalMounted,
  useModalStack,
} from '@/shared/router/modal-stack';
import { Button } from '@/shared/ui/controls';
import { ModalFooter, MODAL_PADDING } from '@/shared/ui/modal-footer';

const STATS_MODAL = 'stats';

const StatsDialog = () => {
  useModalMounted(STATS_MODAL);
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) closeModal(STATS_MODAL);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-(--z-modal) bg-overlay" />
        <Dialog.Content
          data-e2e="ui:stats-dialog"
          className={`fixed inset-x-4 bottom-[calc(var(--kb-inset,0rem)+1rem)] z-(--z-modal) mx-auto max-h-[calc(100dvh-var(--kb-inset,0rem)-2rem)] max-w-md animate-pop-in overflow-y-auto scroll-in-radius rounded-4xl border border-line bg-card ${MODAL_PADDING} shadow-popover focus:outline-none motion-reduce:animate-none lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2`}
        >
          <div className="flex flex-col items-center gap-2 text-center">
            <Construction
              className="h-8 w-8 text-ink-soft"
              aria-hidden="true"
            />
            <Dialog.Title className="text-base font-semibold">
              Statystyki
            </Dialog.Title>
            <Dialog.Description className="text-sm text-ink-soft">
              Work in progress. Statystyki pojawią się tutaj wkrótce.
            </Dialog.Description>
          </div>
          <ModalFooter className="flex justify-end">
            <Dialog.Close asChild>
              <Button
                variant="ghost"
                className="w-auto"
                data-e2e="ui:stats-close"
              >
                Zamknij
              </Button>
            </Dialog.Close>
          </ModalFooter>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

/**
 * Secondary pill at the bottom of a module with statistics; for now it only
 * opens a "work in progress" modal. Static, in the page flow: never under the add button.
 */
export const StatsButton = () => {
  const open = useModalStack().includes(STATS_MODAL);
  return (
    <div className="flex justify-center pt-2">
      <button
        type="button"
        aria-haspopup="dialog"
        data-e2e="ui:stats-open"
        onClick={() => openModal(STATS_MODAL)}
        className="pressable inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-line bg-card px-4 text-sm font-semibold text-ink shadow-card hover:bg-brand-softer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <BarChart3 className="h-5 w-5" aria-hidden="true" />
        Statystyki
      </button>
      {open ? <StatsDialog /> : null}
    </div>
  );
};
