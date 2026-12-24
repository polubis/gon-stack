import type { ReelId } from '@/modules/knowledge/domain/models';

/** Where the marks of this visitor are kept. */
export type SavedTo = 'account' | 'device';

/** Finished reels of the visitor; `savedTo` is unknown until the first read. */
export type Progress = {
  status: 'loading' | 'ready' | 'failed';
  done: ReadonlySet<ReelId>;
  savedTo: SavedTo | null;
};

export const emptyProgress = (): Progress => ({
  status: 'loading',
  done: new Set(),
  savedTo: null,
});

export const withMark = (
  progress: Progress,
  reelId: ReelId,
  done: boolean,
): Progress => {
  const next = new Set(progress.done);
  if (done) next.add(reelId);
  else next.delete(reelId);
  return { ...progress, done: next };
};

export const countDone = (
  reels: readonly { id: string }[],
  done: Progress['done'],
): number => reels.filter((reel) => done.has(reel.id as ReelId)).length;
