import { useEffect, useState, type FormEvent } from 'react';
import { Clock, Eye, KeyRound, Lock } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { BrandMark } from '@/shared/ui/brand-mark';
import { Button, Field } from '@/shared/ui/controls';
import { ErrorState } from '@/shared/ui/error-state';
import { PasswordInput } from '@/shared/ui/password-input';
import { Skeleton } from '@/shared/ui/skeleton';
import { Toast } from '@/shared/ui/toast';
import { APP_ROUTER } from '@/shared/router/routes';
import { ERROR_CODES } from '../configuration/constraints';
import type { SharedTree as Tree } from '../domain/models';
import type { View } from '../domain/view';
import { Provider, useContext } from './context';
import { SharedTree } from './shared-tree';
import { SharedViewer } from './viewer';

const HOME = '/';

const dateTime = new Intl.DateTimeFormat('pl-PL', {
  dateStyle: 'long',
  timeStyle: 'short',
});

const Frame = ({
  wide,
  children,
}: {
  /** The listing takes the width of the app; messages stay narrow. */
  wide: boolean;
  children: React.ReactNode;
}) => (
  <main
    data-e2e="share-preview:main"
    className={cn(
      'mx-auto flex min-h-dvh w-full animate-item-in flex-col gap-4 px-gutter py-8 motion-reduce:animate-none',
      wide ? 'max-w-7xl' : 'max-w-3xl',
    )}
  >
    <div className="flex items-center gap-3">
      <BrandMark />
      <span className="text-sm font-semibold text-ink-soft">
        Parka · udostępnione materiały
      </span>
    </div>
    {children}
    <footer className="mt-auto text-center text-xs text-ink-soft">
      {/* New tab: leaving and reopening the link could use up one of its views. */}
      <a
        href={APP_ROUTER.privacyPolicy()}
        target="_blank"
        rel="noopener noreferrer"
        data-e2e="share-preview:policy-link"
        className="font-semibold underline underline-offset-4"
      >
        Polityka prywatności
        <span className="sr-only"> (otwiera się w nowej karcie)</span>
      </a>
    </footer>
  </main>
);

const Loading = () => (
  <div
    data-e2e="share-preview:skeleton"
    role="status"
    aria-label="Ładowanie"
    className="flex flex-col gap-4"
  >
    <Skeleton className="h-8 w-2/3" />
    <Skeleton className="h-5 w-1/3" />
    <Skeleton className="h-16 w-full" />
    <Skeleton className="h-16 w-full" />
  </div>
);

const Locked = ({
  until,
  onElapsed,
}: {
  until: number;
  onElapsed: () => void;
}) => {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const left = Math.max(0, Math.ceil((until - now) / 1000));
  useEffect(() => {
    if (left === 0) onElapsed();
  }, [left, onElapsed]);
  return (
    <div
      data-e2e="share-preview:locked"
      role="alert"
      className="flex flex-col items-center gap-3 rounded-2xl border border-danger-line bg-danger-soft px-4 py-6 text-center"
    >
      <Lock className="size-6 text-danger" aria-hidden="true" />
      <h2 className="text-base font-semibold">
        Link jest chwilowo zablokowany
      </h2>
      <p className="font-mono text-xs text-danger">SHARE_LOCKED</p>
      <p className="text-sm text-ink-soft">
        Zbyt wiele błędnych haseł. Spróbuj ponownie za {left} s.
      </p>
    </div>
  );
};

const PasswordForm = ({
  wrong,
  busy,
  onSubmit,
}: {
  wrong: boolean;
  busy: boolean;
  onSubmit: (password: string) => void;
}) => {
  const [password, setPassword] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (password && !busy) onSubmit(password);
  };
  return (
    <form
      onSubmit={submit}
      noValidate
      data-e2e="share-preview:password-form"
      className="flex flex-col gap-4 rounded-2xl border border-line bg-card p-5"
    >
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-brand">
          <KeyRound className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-base font-semibold">Ten link jest chroniony</h1>
          <p className="text-sm text-ink-soft">
            Podaj hasło, które dostałeś od właściciela.
          </p>
        </div>
      </div>
      <Field label="Hasło" required>
        <PasswordInput
          data-e2e="share-preview:password"
          value={password}
          autoComplete="off"
          autoFocus
          aria-invalid={wrong ? true : undefined}
          aria-describedby={wrong ? 'share-password-error' : undefined}
          onChange={(e) => setPassword(e.target.value)}
        />
        {wrong ? (
          <p
            id="share-password-error"
            role="alert"
            data-e2e="share-preview:password-error"
            className="mt-1 text-xs text-danger"
          >
            Nieprawidłowe hasło.
          </p>
        ) : null}
      </Field>
      <Button
        type="submit"
        data-e2e="share-preview:password-submit"
        disabled={busy || !password}
      >
        {busy ? 'Sprawdzam…' : 'Otwórz'}
      </Button>
    </form>
  );
};

const Ready = ({ tree }: { tree: Tree }) => (
  <>
    <SharedTree
      tree={tree}
      header={
        <header className="flex flex-col gap-2">
          <h1
            data-e2e="share-preview:title"
            className="text-2xl font-semibold tracking-tight lg:text-3xl"
          >
            {tree.name}
          </h1>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
            {tree.remainingViews !== null ? (
              <span
                data-e2e="share-preview:views-left"
                className="flex items-center gap-1"
              >
                <Eye className="size-4" aria-hidden="true" />
                Pozostało wejść: {tree.remainingViews}
              </span>
            ) : null}
            {tree.expiresAt ? (
              <span
                data-e2e="share-preview:expires"
                className="flex items-center gap-1"
              >
                <Clock className="size-4" aria-hidden="true" />
                Dostęp do {dateTime.format(new Date(tree.expiresAt))}
              </span>
            ) : null}
          </div>
        </header>
      }
    />
    <SharedViewer tree={tree} />
  </>
);

const failure = (view: View) => {
  switch (view.status) {
    case 'missing':
      return {
        title: 'Nie znaleziono linku',
        code: ERROR_CODES.notFound,
        description: 'Ten adres nie istnieje albo został usunięty.',
      };
    case 'gone':
      return view.reason === 'expired'
        ? {
            title: 'Link wygasł',
            code: ERROR_CODES.expired,
            description: 'Czas dostępu do tych materiałów minął.',
          }
        : {
            title: 'Limit wejść wyczerpany',
            code: ERROR_CODES.exhausted,
            description: 'Ten link osiągnął dozwoloną liczbę wejść.',
          };
    default:
      return {
        title: 'Nie udało się otworzyć linku',
        code: ERROR_CODES.load,
        description: 'Sprawdź połączenie i spróbuj ponownie.',
      };
  }
};

const Screen = () => {
  const { view, retry, submitPassword, notice, dismissNotice } = useContext();

  return (
    <Frame wide={view.status === 'ready'}>
      {view.status === 'loading' ? <Loading /> : null}
      {view.status === 'password' ? (
        <PasswordForm
          wrong={view.wrong}
          busy={view.busy}
          onSubmit={submitPassword}
        />
      ) : null}
      {view.status === 'locked' ? (
        <Locked until={view.until} onElapsed={retry} />
      ) : null}
      {view.status === 'ready' ? <Ready tree={view.tree} /> : null}
      {view.status === 'missing' ||
      view.status === 'gone' ||
      view.status === 'failed' ? (
        <ErrorState
          data-e2e="share-preview:error"
          {...failure(view)}
          onRetry={retry}
          backHref={HOME}
          backLabel="Strona główna"
        />
      ) : null}
      {notice ? (
        <Toast
          key={notice.id}
          data-e2e="share-preview:toast"
          notice={notice}
          onClose={dismissNotice}
        />
      ) : null}
    </Frame>
  );
};

/** Public preview of a shared tree; no app shell, no session, data read in the browser. */
export const Main = () => (
  <Provider>
    <Screen />
  </Provider>
);
