import type { ReactNode } from 'react';
import { User } from 'lucide-react';
import { AddEditIcon } from '@/shared/ui/add-edit-icon';
import type { Avatar } from '@/shared/avatar/domain/models';
import { ACCOUNT_MODAL } from '@/shared/auth/configuration/constraints';
import { openModal } from '@/shared/router/modal-stack';
import { cn } from '@repo/react-kit/cn';
import { UnreadBadge } from '@/shared/auth/presentation/unread-badge';
import { useUnreadSummary } from '@/shared/auth/presentation/unread-summary';
import { ScreenHeader } from '@/shared/ui/layout';
import { useOwnerEyebrow } from '@/modules/settings/presentation/owner-eyebrow';
import { AddMenu, ADD_BUTTON } from './add-menu';
import { StatsButton } from '@/shared/ui/stats-button';
import { FiltersButton } from './filters-button';

export const Header = ({
  avatar,
  stats,
}: {
  avatar: Avatar | null;
  /** The statistics popup, mounted only while open. */
  stats: ReactNode;
}) => {
  const eyebrow = useOwnerEyebrow('Twoje');
  const unread = useUnreadSummary();
  return (
    <div className="px-gutter-inset">
      <ScreenHeader
        title="Finanse"
        eyebrow={eyebrow}
        action={
          <>
            <div className="relative shrink-0 max-md:hidden">
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={
                  unread > 0
                    ? `Konto i profil, nieprzeczytane powiadomienia: ${unread}`
                    : 'Konto i profil'
                }
                onClick={() => openModal(ACCOUNT_MODAL)}
                className="pressable grid h-11 w-11 place-items-center overflow-hidden rounded-full border border-line bg-card text-ink shadow-card"
              >
                {avatar ? (
                  <img
                    data-e2e="finance:avatar-image"
                    alt="Twoje zdjęcie profilowe"
                    width={40}
                    height={40}
                    src={avatar.variants.at(-1)?.url}
                    srcSet={avatar.variants
                      .map((v) => `${v.url} ${v.size}w`)
                      .join(', ')}
                    sizes="2.5rem"
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
              <UnreadBadge />
            </div>
            <StatsButton dialog={stats} />
            <FiltersButton />
            <AddMenu
              side="bottom"
              data-e2e="finance:expense-new"
              title="Dodaj (N wydatek, C cykliczny)"
              className={cn(ADD_BUTTON, 'h-11 shrink-0 px-4 max-md:hidden')}
            >
              <AddEditIcon className="h-4 w-4" />
              Dodaj
            </AddMenu>
          </>
        }
      />
    </div>
  );
};
