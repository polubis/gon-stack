import type { ReactNode } from 'react';
import { Clock, Eye } from 'lucide-react';
import { ScreenHeader } from '@/shared/ui/layout';
import type { SharedTree } from '../domain/models';

const dateTime = new Intl.DateTimeFormat('pl-PL', {
  dateStyle: 'long',
  timeStyle: 'short',
});

/** App-like screen header of a shared link, with the limits of the link below. */
export const ShareHeader = ({
  tree,
  action,
}: {
  tree: SharedTree;
  action?: ReactNode;
}) => (
  <div className="flex flex-col gap-3">
    <ScreenHeader
      data-e2e="share-preview:title"
      eyebrow="Udostępnione"
      title={tree.name}
      titleClassName="wrap-anywhere"
      action={action}
      className="p-0"
    />
    <Limits tree={tree} />
  </div>
);

const Limits = ({ tree }: { tree: SharedTree }) => {
  if (tree.remainingViews === null && !tree.expiresAt) return null;
  return (
    <ul
      data-e2e="share-preview:limits"
      aria-label="Ograniczenia linku"
      className="flex w-fit flex-wrap gap-x-4 gap-y-1 rounded-2xl border border-line bg-card px-3 py-2 text-xs text-ink-soft"
    >
      {tree.remainingViews !== null ? (
        <li
          data-e2e="share-preview:views-left"
          className="flex items-center gap-1.5"
        >
          <Eye className="size-4 shrink-0" aria-hidden="true" />
          Pozostało wejść: {tree.remainingViews}
        </li>
      ) : null}
      {tree.expiresAt ? (
        <li
          data-e2e="share-preview:expires"
          className="flex items-center gap-1.5"
        >
          <Clock className="size-4 shrink-0" aria-hidden="true" />
          Dostęp do {dateTime.format(new Date(tree.expiresAt))}
        </li>
      ) : null}
    </ul>
  );
};
