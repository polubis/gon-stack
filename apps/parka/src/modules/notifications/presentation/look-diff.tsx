import { cn } from '@repo/react-kit/cn';
import { CategoryAvatar } from '@/shared/ui/category-chip';
import type { CategoryIconId } from '@/shared/ui/icon';
import type { CategoryLook } from '../domain/models';

const Look = ({
  look,
  className,
}: {
  look: CategoryLook;
  className?: string;
}) => (
  <CategoryAvatar
    // An unknown id falls back to the default icon.
    category={{ ...look, name: '', icon: look.icon as CategoryIconId }}
    className={cn('h-7 w-7', className)}
  />
);

/**
 * Icon and colour of a category before and after, drawn. The ring style and a
 * screen-reader cue tell the two apart without relying on colour.
 */
export const LookDiff = ({
  before,
  after,
}: {
  before: CategoryLook | null;
  after: CategoryLook | null;
}) => (
  <span className="flex items-center gap-2">
    {before ? (
      <del
        data-e2e="notifications:diff-removed"
        className="rounded-full border border-dashed border-danger opacity-60"
      >
        <span className="sr-only">usunięto: poprzednia ikona i kolor</span>
        <Look look={before} />
      </del>
    ) : null}
    {after ? (
      <ins
        data-e2e="notifications:diff-added"
        className="rounded-full border border-brand no-underline"
      >
        <span className="sr-only">dodano: nowa ikona i kolor</span>
        <Look look={after} />
      </ins>
    ) : null}
  </span>
);
