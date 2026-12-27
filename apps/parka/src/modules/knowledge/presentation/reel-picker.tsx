import * as Dialog from '@radix-ui/react-dialog';
import { CircleCheck, X } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { closeModal, useModalMounted } from '@/shared/router/modal-stack';
import { MODAL_PADDING } from '@/shared/ui/modal-footer';
import { reelTitle } from '../domain/lessons';
import type { Reel } from '../domain/models';

/** Jump list of a lesson: number + title per reel, stacked over the viewer. */
export const ReelPicker = ({
  modal,
  reels,
  index,
  onPick,
  onClosed,
}: {
  modal: string;
  reels: readonly Reel[];
  /** Reel on screen (`reels.length` on the end screen). */
  index: number;
  onPick: (to: number) => void;
  /** Where focus goes once the picker is gone (the viewer keeps its keys). */
  onClosed: () => void;
}) => {
  useModalMounted(modal);
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) closeModal(modal);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-(--z-modal) bg-overlay" />
        <Dialog.Content
          data-e2e="knowledge:reel-jump"
          aria-describedby={undefined}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            onClosed();
          }}
          className={cn(
            'fixed inset-x-4 bottom-[calc(var(--kb-inset,0rem)+1rem)] z-(--z-modal) mx-auto flex max-h-[70dvh] max-w-md flex-col rounded-4xl border border-line bg-card focus:outline-none lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2',
            MODAL_PADDING,
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <Dialog.Title className="text-base font-semibold">
              Przejdź do rolki
            </Dialog.Title>
            <Dialog.Close
              aria-label="Zamknij"
              className="grid size-11 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <X className="size-5" aria-hidden="true" />
            </Dialog.Close>
          </div>
          <ol className="mt-2 flex min-h-0 flex-col gap-1 overflow-y-auto pb-5 pr-2">
            {reels.map((reel, at) => (
              <li key={reel.id}>
                <button
                  type="button"
                  data-e2e={`knowledge:reel-jump-item:${reel.id}`}
                  aria-current={at === index ? 'true' : undefined}
                  onClick={() => onPick(at)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-sm transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                    at === index && 'bg-brand-soft',
                  )}
                >
                  <span className="min-w-8 shrink-0 font-semibold tabular-nums text-brand">
                    {at + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate">
                    {reelTitle(reel.body)}
                  </span>
                  {reel.done ? (
                    <>
                      <CircleCheck
                        className="size-5 shrink-0 text-brand"
                        aria-hidden="true"
                      />
                      <span className="sr-only">przeczytana</span>
                    </>
                  ) : null}
                </button>
              </li>
            ))}
          </ol>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
