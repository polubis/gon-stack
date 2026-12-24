import { TriangleAlert } from 'lucide-react';
import { Button, ProgressBar } from '@/shared/ui/controls';
import { Skeleton } from '@/shared/ui/skeleton';
import { ERROR_CODES } from '../configuration/constraints';
import { reelsOf } from '../domain/lessons';
import type { SharedTree } from '../domain/models';
import { countDone, type SavedTo } from '../domain/progress';
import { useContext } from './context';

const SAVED_TO: Record<SavedTo, string> = {
  account: 'Postęp zapisuje się na Twoim koncie.',
  device: 'Postęp zapisuje się anonimowo, dla tej przeglądarki.',
};

/** How far the visitor is in everything the link holds, and where that is kept. */
export const ProgressSummary = ({ tree }: { tree: SharedTree }) => {
  const { progress, reloadProgress } = useContext();
  const reels = Object.values(reelsOf(tree)).flat();
  if (reels.length === 0) return null;

  if (progress.status === 'loading')
    return (
      <div role="status" aria-label="Ładowanie postępu">
        <Skeleton className="h-21.5 w-full rounded-2xl" />
      </div>
    );

  if (progress.status === 'failed')
    return (
      <div
        role="alert"
        data-e2e="share-preview:progress-error"
        className="flex flex-col items-start gap-2 rounded-2xl border border-danger-line bg-danger-soft px-4 py-3"
      >
        <p className="flex items-center gap-2 text-sm font-semibold">
          <TriangleAlert className="size-5 text-danger" aria-hidden="true" />
          Nie udało się wczytać postępu
        </p>
        <p className="font-mono text-xs text-danger">
          {ERROR_CODES.progressLoad}
        </p>
        <p className="text-sm text-ink-soft">
          Sprawdź połączenie i spróbuj ponownie.
        </p>
        <Button className="w-auto px-4 py-2" onClick={reloadProgress}>
          Spróbuj ponownie
        </Button>
      </div>
    );

  const done = countDone(reels, progress.done);
  return (
    <section
      data-e2e="share-preview:progress"
      aria-label="Twój postęp"
      className="flex flex-col gap-2 rounded-2xl border border-line bg-card px-4 py-3"
    >
      <p className="text-sm font-semibold">
        Przeczytane rolki: {done} z {reels.length}
      </p>
      <ProgressBar
        pct={(done / reels.length) * 100}
        label="Postęp w udostępnionych rolkach"
      />
      {progress.savedTo ? (
        <p className="text-xs text-ink-soft">{SAVED_TO[progress.savedTo]}</p>
      ) : null}
    </section>
  );
};
