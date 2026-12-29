import { useEffect, useState } from 'react';
import {
  Check,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  Lock,
  Plus,
  RefreshCw,
  Share2,
  TriangleAlert,
} from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { closeModal, openModal } from '@/shared/router/modal-stack';
import { Button } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';
import {
  changeProps,
  useEntrance,
  useListChanges,
  type ChangePhase,
} from '@/shared/ui/list-changes';
import { Skeleton } from '@/shared/ui/skeleton';
import { isTempId } from '../domain/ids';
import { shareStatus, shareUrl, type Share } from '../domain/shares';
import { useContext } from './context';
import { editShareModal, NEW_SHARE_MODAL } from './modal-ids';
import { ModalShell } from './modal-shell';
import { stagger } from './stagger';

const STATUS_COPY = {
  active: null,
  expired: 'Wygasł',
  exhausted: 'Limit wejść wyczerpany',
} as const;

const date = new Intl.DateTimeFormat('pl-PL', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const Badge = ({
  icon: Icon,
  children,
  tone = 'soft',
}: {
  icon: typeof Lock;
  children: React.ReactNode;
  tone?: 'soft' | 'danger';
}) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs',
      tone === 'danger'
        ? 'bg-danger-soft text-danger'
        : 'bg-brand-softer text-ink-soft',
    )}
  >
    <Icon className="size-3.5" aria-hidden="true" />
    {children}
  </span>
);

const ROUND_BUTTON =
  'grid size-9 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50';

const Row = ({
  share,
  phase,
  at,
}: {
  share: Share;
  phase: ChangePhase;
  at: number;
}) => {
  const { notify } = useContext();
  const change = changeProps(phase);
  const entrance = useEntrance(phase);
  const [copied, setCopied] = useState(false);
  const pending = isTempId(share.id);
  const [now] = useState(Date.now);
  const status = shareStatus(share, now);
  const url = shareUrl(window.location.origin, share.slug);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
      notify({ tone: 'success', message: 'Skopiowano link.' });
    } catch (error) {
      notify({
        tone: 'error',
        title: 'Nie udało się skopiować linku',
        code: 'KNOWLEDGE_SHARE_COPY_FAILED',
        description:
          error instanceof Error ? error.message : 'Schowek jest niedostępny.',
        retry: () => void copy(),
      });
    }
  };

  return (
    <li
      aria-hidden={change['aria-hidden']}
      inert={change.inert || pending}
      data-e2e={`knowledge:share:${share.id}`}
      onAnimationEnd={entrance.onAnimationEnd}
      style={entrance.entering ? stagger(at) : undefined}
      className={cn(
        'flex items-center gap-1 border-b border-line pr-2 last:border-0',
        entrance.entering && 'animate-item-in motion-reduce:animate-none',
        pending && 'opacity-60',
        change.className,
      )}
    >
      <button
        type="button"
        data-e2e={`knowledge:share-edit:${share.id}`}
        onClick={() => openModal(editShareModal(share.id))}
        className="flex min-w-0 flex-1 items-center gap-3 px-3 py-3 text-left transition-colors hover:bg-hover-soft focus-visible:bg-hover-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
      >
        <span className="sr-only">Edytuj link:</span>{' '}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">
            {share.name}
          </span>{' '}
          <span className="block truncate text-xs text-ink-soft">
            /share/{share.slug}/
          </span>{' '}
          <span className="mt-1 flex flex-wrap gap-1">
            {share.hasPassword ? <Badge icon={Lock}>Hasło</Badge> : null}{' '}
            {share.expiresAt ? (
              <Badge
                icon={Clock}
                tone={status === 'expired' ? 'danger' : 'soft'}
              >
                do {date.format(new Date(share.expiresAt))}
              </Badge>
            ) : null}{' '}
            {share.maxViews !== null ? (
              <Badge
                icon={Eye}
                tone={status === 'exhausted' ? 'danger' : 'soft'}
              >
                {share.viewCount}/{share.maxViews} wejść
              </Badge>
            ) : (
              <Badge icon={Eye}>{share.viewCount} wejść</Badge>
            )}{' '}
            {STATUS_COPY[status] ? (
              <Badge icon={TriangleAlert} tone="danger">
                {STATUS_COPY[status]}
              </Badge>
            ) : null}
          </span>
        </span>
        <ChevronRight className="size-5 text-ink-soft" aria-hidden="true" />
      </button>
      <button
        type="button"
        data-e2e={`knowledge:share-copy:${share.id}`}
        aria-label={`Kopiuj link: ${share.name}`}
        onClick={() => void copy()}
        className={ROUND_BUTTON}
      >
        {copied ? (
          <Check className="size-4" aria-hidden="true" />
        ) : (
          <Copy className="size-4" aria-hidden="true" />
        )}
      </button>
      <a
        data-e2e={`knowledge:share-open:${share.id}`}
        aria-label={`Otwórz podgląd w nowej karcie: ${share.name}`}
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={ROUND_BUTTON}
      >
        <ExternalLink className="size-4" aria-hidden="true" />
      </a>
    </li>
  );
};

/** All links of the owner: open one to edit, copy its address or preview it. */
export const SharesDialog = ({ modal }: { modal: string }) => {
  const { shares, sharesStatus: status, loadShares } = useContext();
  useEffect(() => {
    loadShares();
  }, [loadShares]);
  const changes = useListChanges(shares, (s) => s.id, 'shares');

  const add = (
    <Button
      data-e2e="knowledge:shares-add"
      onClick={() => openModal(NEW_SHARE_MODAL)}
      className="w-auto px-3 py-2"
    >
      <Plus className="size-4" aria-hidden="true" /> Dodaj
    </Button>
  );

  return (
    <ModalShell
      modal={modal}
      data-e2e="knowledge:shares-dialog"
      title="Udostępnione"
      description="Linki, którymi dajesz innym wgląd w wybrane katalogi, lekcje i rolki."
    >
      {status === 'idle' || status === 'loading' ? (
        <div
          data-e2e="knowledge:shares-skeleton"
          role="status"
          aria-label="Ładowanie linków"
          className="flex flex-col gap-2"
        >
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : status === 'error' ? (
        <div
          role="alert"
          data-e2e="knowledge:shares-error"
          className="flex flex-col items-center gap-3 rounded-2xl border border-danger-line bg-danger-soft px-4 py-6 text-center"
        >
          <TriangleAlert className="size-6 text-danger" aria-hidden="true" />
          <h3 className="text-base font-semibold">
            Nie udało się wczytać linków
          </h3>
          <p className="font-mono text-xs text-danger">KNOWLEDGE_SHARES_LOAD</p>
          <p className="text-sm text-ink-soft">
            Sprawdź połączenie i spróbuj ponownie.
          </p>
          <div className="flex gap-2">
            <Button
              data-e2e="knowledge:shares-retry"
              onClick={() => loadShares(true)}
              className="w-auto"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Spróbuj ponownie
            </Button>
            <Button
              variant="ghost"
              className="w-auto"
              onClick={() => closeModal(modal)}
            >
              Zamknij
            </Button>
          </div>
        </div>
      ) : shares.length === 0 ? (
        <EmptyState
          data-e2e="knowledge:shares-empty"
          icon={Share2}
          title="Nie masz jeszcze udostępnionych linków"
          description="Wybierz katalogi, lekcje lub rolki i wygeneruj link do podglądu."
          action={add}
        />
      ) : (
        <>
          <div className="mb-3 flex justify-end">{add}</div>
          <ul
            data-e2e="knowledge:shares-list"
            className="max-h-80 overflow-y-auto overflow-x-hidden rounded-2xl border border-line bg-card"
          >
            {changes.map(({ key, item, phase, at }) => (
              <Row key={key} share={item} phase={phase} at={at} />
            ))}
          </ul>
        </>
      )}
    </ModalShell>
  );
};
