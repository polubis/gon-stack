import { AppWindow, TriangleAlert, UserRoundCheck } from 'lucide-react';
import type { KnowledgeSummary } from '@/modules/knowledge/domain/learning';
import { Summary } from '@/modules/knowledge/presentation/summary';
import { Button } from '@/shared/ui/controls';
import { Skeleton } from '@/shared/ui/skeleton';
import { ERROR_CODES } from '../configuration/constraints';
import { reelsOf } from '../domain/lessons';
import type { SharedTree } from '../domain/models';
import type { SavedTo } from '../domain/progress';
import { useContext } from './context';

/**
 * Account marks follow the sign-in; anonymous ones are keyed by an id kept in
 * this browser and are not moved to an account later. Both texts are about the
 * same length, so the card keeps its height whichever is read.
 */
const SAVED_TO = {
  account: {
    icon: UserRoundCheck,
    text: 'Postęp na Twoim koncie. Zobaczysz go po zalogowaniu na innym urządzeniu.',
  },
  device: {
    icon: AppWindow,
    text: 'Postęp tylko dla tej przeglądarki. Na innym urządzeniu go nie zobaczysz.',
  },
} satisfies Record<SavedTo, unknown>;

const SavedToNote = ({ savedTo }: { savedTo: SavedTo }) => {
  const { icon: Icon, text } = SAVED_TO[savedTo];
  return (
    <p
      data-e2e="share-preview:saved-to"
      className="flex items-start gap-2 border-t border-hero-line pt-4 text-xs text-on-hero-soft"
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {text}
    </p>
  );
};

/** How far the visitor is in the picked catalog, as the app shows it, and where that is kept. */
export const ProgressSummary = ({
  tree,
  summary,
}: {
  tree: SharedTree;
  summary: KnowledgeSummary;
}) => {
  const { progress, reloadProgress } = useContext();
  const reels = Object.values(reelsOf(tree)).flat();
  if (reels.length === 0) return null;

  if (progress.status === 'loading')
    return (
      <div
        role="status"
        aria-label="Ładowanie postępu"
        className="relative h-full"
      >
        {/* The unseen card gives the skeleton its exact height at any width. */}
        <div inert aria-hidden="true" className="invisible h-full">
          <Summary
            summary={summary}
            footer={<SavedToNote savedTo="device" />}
          />
        </div>
        <Skeleton className="absolute inset-0 h-full w-full rounded-4xl" />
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

  return (
    <section
      data-e2e="share-preview:progress"
      aria-label="Twój postęp"
      className="h-full"
    >
      <Summary
        summary={summary}
        footer={
          progress.savedTo ? <SavedToNote savedTo={progress.savedTo} /> : null
        }
      />
    </section>
  );
};
