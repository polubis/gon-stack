import { ErrorBoundary } from '@repo/react-kit/error-boundary';
import { AuthScreen } from '@/shared/auth/presentation/auth-screen';
import { ErrorState } from '@/shared/ui/error-state';
import { APP_ROUTER } from '@/shared/router/routes';
import { ERROR_CODES } from '../configuration/constraints';
import { Provider, useContext } from './context';

const SignInView = () => {
  const ctx = useContext();

  return (
    <AuthScreen
      title="Witaj ponownie!"
      intro="Zaloguj się, aby kontynuować."
      submitLabel="Zaloguj się"
      password={{ autoComplete: 'current-password' }}
      errors={{
        invalidInput: {
          title: 'Popraw dane logowania',
          code: ERROR_CODES.invalidInput,
        },
        rejected: {
          title: 'Nie udało się zalogować',
          code: ERROR_CODES.rejected,
        },
      }}
      pending={ctx.usePending()}
      submitError={ctx.useError()}
      redirected={ctx.useRedirected()}
      onSubmit={ctx.submit}
      aside={
        <a
          href={APP_ROUTER.signIn()}
          className="mt-3 block text-center text-sm text-ink-soft underline"
        >
          Nie pamiętasz hasła?
        </a>
      }
      footer={
        <>
          Nie masz konta?{' '}
          <a
            href={APP_ROUTER.signUp()}
            className="font-semibold text-brand-dark underline"
          >
            Zarejestruj się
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
        title="Wystąpił błąd widoku logowania"
        code={ERROR_CODES.render}
        description={error.message}
        onRetry={reset}
        backHref={APP_ROUTER.home()}
      />
    )}
  >
    <Provider>
      <SignInView />
    </Provider>
  </ErrorBoundary>
);
