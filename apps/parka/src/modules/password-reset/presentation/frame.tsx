import type { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { ErrorBoundary } from '@repo/react-kit/error-boundary';
import { Button } from '@/shared/ui/controls';
import { ErrorState } from '@/shared/ui/error-state';
import { APP_ROUTER } from '@/shared/router/routes';
import { ERROR_CODES } from '../configuration/constraints';
import { Provider } from './context';

export const Frame = ({ children }: { children: ReactNode }) => (
  <ErrorBoundary
    fallback={({ error, reset }) => (
      <ErrorState
        title="Wystąpił błąd widoku resetu hasła"
        code={ERROR_CODES.render}
        description={error.message}
        onRetry={reset}
        backHref={APP_ROUTER.home()}
      />
    )}
  >
    <Provider>{children}</Provider>
  </ErrorBoundary>
);

export const SubmitButton = ({
  pending,
  label,
}: {
  pending: boolean;
  label: string;
}) => (
  <Button
    type="submit"
    data-e2e="auth:submit"
    disabled={pending}
    aria-busy={pending}
  >
    {pending ? (
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
    ) : null}
    {pending ? 'Chwila…' : label}
  </Button>
);

export const Status = ({ children }: { children: ReactNode }) => (
  <p
    role="status"
    data-e2e="auth:status"
    className="mt-6 animate-view-enter text-sm text-brand-dark motion-reduce:animate-none"
  >
    {children}
  </p>
);

export const SignInLink = () => (
  <p className="mt-6 text-center text-sm text-ink-soft">
    <a
      href={APP_ROUTER.signIn()}
      className="font-semibold text-brand-dark underline"
    >
      Wróć do logowania
    </a>
  </p>
);
