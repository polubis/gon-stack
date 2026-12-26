import { ErrorBoundary } from '@repo/react-kit/error-boundary';
import { AuthScreen } from '@/shared/auth/presentation/auth-screen';
import { ErrorState } from '@/shared/ui/error-state';
import { APP_ROUTER } from '@/shared/router/routes';
import { ERROR_CODES, MESSAGES } from '../configuration/constraints';
import { Provider, useContext } from './context';

const SignUpView = () => {
  const ctx = useContext();
  const awaitingConfirmation = ctx.useAwaitingConfirmation();

  return (
    <AuthScreen
      title="Załóż konto"
      intro="Utwórz konto, aby zacząć."
      submitLabel="Utwórz konto"
      password={{ autoComplete: 'new-password', hint: MESSAGES.passwordHint }}
      errors={{
        invalidInput: {
          title: 'Popraw dane rejestracji',
          code: ERROR_CODES.invalidInput,
        },
        rejected: {
          title: 'Nie udało się założyć konta',
          code: ERROR_CODES.rejected,
        },
      }}
      pending={ctx.usePending()}
      submitError={ctx.useError()}
      redirected={ctx.useRedirected()}
      onSubmit={ctx.submit}
      notice={
        awaitingConfirmation ? (
          <p role="status" className="text-sm text-brand-dark">
            {MESSAGES.confirmation}
          </p>
        ) : null
      }
      footer={
        <>
          Masz już konto?{' '}
          <a
            href={APP_ROUTER.signIn()}
            className="font-semibold text-brand-dark underline"
          >
            Zaloguj się
          </a>
        </>
      }
    />
  );
};

export const Main = () => (
  <ErrorBoundary
    fallback={({ error, reset }) => (
      <ErrorState
        title="Wystąpił błąd widoku rejestracji"
        code={ERROR_CODES.render}
        description={error.message}
        onRetry={reset}
        backHref={APP_ROUTER.home()}
      />
    )}
  >
    <Provider>
      <SignUpView />
    </Provider>
  </ErrorBoundary>
);
