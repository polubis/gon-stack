import {
  useEffect,
  useState,
  type CSSProperties,
  type MouseEvent,
} from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Bell,
  Check,
  GraduationCap,
  LogOut,
  Pencil,
  Settings,
  TriangleAlert,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import {
  closeModal,
  closeModalThen,
  openModal,
  useModal,
  useModalMounted,
} from '@/shared/router/modal-stack';
import { Skeleton } from '@/shared/ui/skeleton';
import { Toast, type ToastNotice } from '@/shared/ui/toast';
import { OPEN_TOUR_EVENT } from '@/shared/walkthrough/configuration/constraints';
import { navigateTo } from '@/shared/router/navigation';
import { APP_ROUTER } from '@/shared/router/routes';
import {
  ACCOUNT_MODAL,
  ERROR_CODES,
  LOGOUT_ALL_MODAL,
  LOGOUT_MODAL,
  MAX_ACCOUNTS,
  PROFILE_MODAL,
} from '../configuration/constraints';
import type { Account, Accounts, AuthUser } from '../domain/models';
import {
  fetchAccounts,
  logoutAccount,
  switchAccount,
} from '../integration/repository';
import { AccountAvatar } from './account-avatar';
import { LogoutDialog } from './logout-dialog';
import { useAuthContext } from './context';
import { useProfileSummary, type ProfileSummary } from './profile-summary';
import { useUnreadSummary } from './unread-summary';

type Loaded =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; accounts: Accounts };

const ITEM =
  'flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm text-ink hover:bg-hover focus-visible:bg-hover focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50 aria-disabled:opacity-50';

const DESKTOP = '(min-width: 1024px)';
const GAP = 12;

/**
 * Desktop: spot beside the nav trigger, bottom edges level, so the drawer
 * opens next to the avatar it belongs to. `null` on mobile or without trigger.
 */
const anchorBesideTrigger = (): CSSProperties | null => {
  if (!window.matchMedia?.(DESKTOP).matches) return null;
  const rect = [
    ...document.querySelectorAll('[data-e2e="account-menu:trigger"]'),
  ]
    .map((el) => el.getBoundingClientRect())
    .find((r) => r.width > 0);
  if (!rect) return null;
  return {
    left: rect.right + GAP,
    bottom: window.innerHeight - rect.bottom,
    top: 'auto',
    right: 'auto',
    width: '24rem',
    maxHeight: `calc(100% - ${window.innerHeight - rect.bottom}px - 0.5rem)`,
  };
};

/** Plain in-app link that first closes the drawer, then navigates once the URL settled. */
const goTo = (event: MouseEvent<HTMLAnchorElement>, path: string) => {
  if (
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return;
  event.preventDefault();
  closeModalThen(ACCOUNT_MODAL, () => navigateTo(path));
};

const AreaLinks = () => {
  const unread = useUnreadSummary();
  return (
    <nav aria-label="Obszar użytkownika" className="flex flex-col pt-3">
      <a
        href={APP_ROUTER.notifications()}
        data-e2e="account-menu:notifications"
        onClick={(event) => goTo(event, APP_ROUTER.notifications())}
        className={ITEM}
      >
        <Bell className="size-4" aria-hidden="true" />
        <span className="flex-1">Powiadomienia</span>
        {unread > 0 ? (
          <span className="grid h-5 min-w-5 place-items-center rounded-full bg-danger-strong px-1 text-micro font-bold text-on-brand">
            <span className="sr-only">Nieprzeczytane: </span>
            {unread > 9 ? '9+' : unread}
          </span>
        ) : null}
      </a>
      <a
        href={APP_ROUTER.settings()}
        data-e2e="account-menu:settings"
        onClick={(event) => goTo(event, APP_ROUTER.settings())}
        className={ITEM}
      >
        <Settings className="size-4" aria-hidden="true" />
        Ustawienia
      </a>
      <button
        type="button"
        data-e2e="account-menu:tour"
        onClick={() =>
          closeModalThen(ACCOUNT_MODAL, () =>
            window.dispatchEvent(new Event(OPEN_TOUR_EVENT)),
          )
        }
        className={ITEM}
      >
        <GraduationCap className="size-4" aria-hidden="true" />
        Przewodnik po aplikacji
      </button>
    </nav>
  );
};

const SwitchingScreen = ({ email }: { email: string }) => (
  <div
    role="status"
    aria-live="polite"
    data-e2e="account-menu:switching"
    className="fixed inset-0 z-(--z-modal) flex flex-col gap-4 bg-aura p-4 lg:p-8"
  >
    <p className="text-sm font-medium text-ink-soft">
      Przełączanie na {email}…
    </p>
    <Skeleton className="h-10 w-2/3 max-w-md" />
    <Skeleton className="h-40 w-full max-w-3xl" />
    <Skeleton className="h-24 w-full max-w-3xl" />
    <Skeleton className="h-24 w-full max-w-3xl" />
  </div>
);

const Options = ({
  state,
  user,
  profile,
  busy,
  onSwitch,
  onLogout,
  onRetry,
}: {
  state: Loaded;
  user: AuthUser;
  profile: ProfileSummary;
  busy: boolean;
  onSwitch: (account: Account) => void;
  onLogout: (target: 'active' | 'all') => void;
  onRetry: () => void;
}) => {
  if (state.status === 'loading')
    return (
      <div
        data-e2e="account-menu:loading"
        role="status"
        aria-label="Wczytywanie kont"
        className="flex flex-col gap-2"
      >
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );

  if (state.status === 'error')
    return (
      <div
        role="alert"
        data-e2e="account-menu:load-error"
        className="flex flex-col items-center gap-2 p-3 text-center"
      >
        <TriangleAlert className="size-6 text-danger" aria-hidden="true" />
        <p className="text-sm font-semibold text-ink">
          Nie udało się wczytać kont
        </p>
        <p className="font-mono text-xs text-danger">{ERROR_CODES.load}</p>
        <p className="text-xs text-ink-soft">
          Sprawdź połączenie i spróbuj ponownie.
        </p>
        <button
          type="button"
          onClick={onRetry}
          className={cn(ITEM, 'justify-center font-semibold')}
        >
          Spróbuj ponownie
        </button>
      </div>
    );

  const { items } = state.accounts;
  const full = items.length >= MAX_ACCOUNTS;

  return (
    <>
      <div role="radiogroup" aria-label="Zalogowane konta">
        {items.map((account) => {
          const active = account.id === user.id;
          return (
            <button
              key={account.id}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={busy}
              data-e2e={`account-menu:account:${account.id}`}
              onClick={() => (active ? undefined : onSwitch(account))}
              className={cn(ITEM, active && 'bg-brand-softer')}
            >
              <AccountAvatar
                label={account.email}
                avatarUrl={
                  active
                    ? (profile.avatarUrl ?? account.avatarUrl)
                    : account.avatarUrl
                }
              />
              <span className="min-w-0 flex-1 truncate">{account.email}</span>
              {active ? (
                <Check className="size-4 text-brand" aria-hidden="true" />
              ) : null}
            </button>
          );
        })}
      </div>
      <div role="separator" className="my-1 border-t border-line" />
      <a
        href={APP_ROUTER.signIn()}
        aria-disabled={full}
        data-e2e="account-menu:add"
        onClick={(event) => full && event.preventDefault()}
        className={ITEM}
      >
        <UserPlus className="size-4" aria-hidden="true" />
        {full ? `Limit kont: ${MAX_ACCOUNTS}` : 'Dodaj konto'}
      </a>
      <button
        type="button"
        disabled={busy}
        data-e2e="account-menu:logout"
        onClick={() => onLogout('active')}
        className={ITEM}
      >
        <LogOut className="size-4" aria-hidden="true" />
        Wyloguj to konto
      </button>
      {items.length > 1 ? (
        <button
          type="button"
          disabled={busy}
          data-e2e="account-menu:logout-all"
          onClick={() => onLogout('all')}
          className={ITEM}
        >
          <Users className="size-4" aria-hidden="true" />
          Wyloguj ze wszystkich
        </button>
      ) : null}
    </>
  );
};

const Drawer = ({
  user,
  busy,
  onSwitch,
  onLogout,
}: {
  user: AuthUser;
  busy: boolean;
  onSwitch: (account: Account) => void;
  onLogout: (target: 'active' | 'all') => void;
}) => {
  const profile = useProfileSummary();
  const [anchor] = useState(anchorBesideTrigger);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<Loaded>({ status: 'loading' });
  useModalMounted(ACCOUNT_MODAL);

  useEffect(() => {
    let active = true;
    fetchAccounts().then(
      (accounts) => active && setState({ status: 'ready', accounts }),
      () => active && setState({ status: 'error' }),
    );
    return () => {
      active = false;
    };
  }, [attempt]);

  const name = profile.name || user.displayName;

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) closeModal(ACCOUNT_MODAL);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-(--z-modal) bg-overlay" />
        <Dialog.Content
          data-e2e="account-menu:menu"
          style={anchor ?? undefined}
          aria-describedby={undefined}
          className="fixed inset-y-2 right-2 z-(--z-modal) flex w-[calc(100%-1rem)] max-w-sm animate-drawer-in flex-col overflow-y-auto scroll-in-radius overscroll-contain rounded-4xl border border-line bg-card pt-3 modal-px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-popover focus:outline-none motion-reduce:animate-none"
        >
          <div className="hero-card flex items-start gap-3 rounded-3xl p-4">
            <AccountAvatar
              label={name ?? user.email}
              avatarUrl={profile.avatarUrl ?? user.avatarUrl}
              className="size-14 bg-accent text-xl text-on-accent"
            />
            <div className="min-w-0 flex-1">
              <Dialog.Title
                data-e2e="account-menu:name"
                className="truncate text-base font-semibold"
              >
                {name ?? user.email}
              </Dialog.Title>
              {name ? (
                <p className="truncate text-sm text-on-hero-soft">
                  {user.email}
                </p>
              ) : null}
              <button
                type="button"
                data-e2e="account-menu:edit"
                onClick={() => openModal(PROFILE_MODAL)}
                className="pressable mt-3 inline-flex items-center gap-2 rounded-full border border-hero-line px-3.5 py-2 text-sm font-medium hover:bg-hero-track focus-visible:outline-2 focus-visible:outline-accent"
              >
                <Pencil className="size-4" aria-hidden="true" />
                Edytuj profil
              </button>
            </div>
            <Dialog.Close
              aria-label="Zamknij"
              className="grid size-8 shrink-0 place-items-center rounded-full text-on-hero-soft transition-colors hover:bg-hero-track focus-visible:outline-2 focus-visible:outline-accent"
            >
              <X className="size-4" aria-hidden="true" />
            </Dialog.Close>
          </div>
          <AreaLinks />
          <div role="separator" className="my-1 border-t border-line" />
          <div className="mt-auto flex flex-col pt-2">
            <Options
              state={state}
              user={user}
              profile={profile}
              busy={busy}
              onSwitch={onSwitch}
              onLogout={onLogout}
              onRetry={() => {
                setState({ status: 'loading' });
                setAttempt((n) => n + 1);
              }}
            />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

/**
 * Account drawer, one per app shell. The server owns every session; this only
 * lists the accounts, asks for a switch and then reloads so no data of the
 * previous account survives in memory. Open state lives in the URL modal
 * stack, so Back closes it and a reload restores it.
 */
export const AccountDrawer = () => {
  const auth = useAuthContext();
  const { isOpen } = useModal(ACCOUNT_MODAL);
  const [switchingTo, setSwitchingTo] = useState<Account | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const logout = useModal(LOGOUT_MODAL);
  const logoutAll = useModal(LOGOUT_ALL_MODAL);
  const [notice, setNotice] = useState<ToastNotice | null>(null);

  if (auth.status !== 'authenticated') return null;
  const { user } = auth;

  const fail = (title: string, code: string, retry: () => void) =>
    setNotice({
      tone: 'error',
      title,
      code,
      description: 'Spróbuj ponownie za chwilę.',
      retry,
    });

  const onSwitch = async (account: Account) => {
    closeModal(ACCOUNT_MODAL);
    setSwitchingTo(account);
    try {
      await switchAccount(account.id);
      window.location.assign(APP_ROUTER.finance());
    } catch {
      setSwitchingTo(null);
      fail(
        'Nie udało się przełączyć konta',
        ERROR_CODES.switch,
        () => void onSwitch(account),
      );
    }
  };

  const onLogout = async (target: 'active' | 'all') => {
    setLoggingOut(true);
    try {
      window.location.assign(await logoutAccount(target));
    } catch {
      setLoggingOut(false);
      closeModal(target === 'all' ? LOGOUT_ALL_MODAL : LOGOUT_MODAL);
      fail(
        'Nie udało się wylogować',
        ERROR_CODES.logout,
        () => void onLogout(target),
      );
    }
  };

  return (
    <>
      {isOpen ? (
        <Drawer
          user={user}
          busy={switchingTo !== null}
          onSwitch={(account) => void onSwitch(account)}
          onLogout={(target) =>
            openModal(target === 'all' ? LOGOUT_ALL_MODAL : LOGOUT_MODAL)
          }
        />
      ) : null}
      {isOpen && (logout.isOpen || logoutAll.isOpen) ? (
        <LogoutDialog
          modal={logoutAll.isOpen ? LOGOUT_ALL_MODAL : LOGOUT_MODAL}
          all={logoutAll.isOpen}
          email={user.email}
          busy={loggingOut}
          onConfirm={() => void onLogout(logoutAll.isOpen ? 'all' : 'active')}
        />
      ) : null}
      {switchingTo ? <SwitchingScreen email={switchingTo.email} /> : null}
      {notice ? (
        <Toast
          key={notice.tone === 'error' ? notice.code : notice.message}
          notice={notice}
          data-e2e="account-menu:toast"
          onClose={() => setNotice(null)}
        />
      ) : null}
    </>
  );
};
