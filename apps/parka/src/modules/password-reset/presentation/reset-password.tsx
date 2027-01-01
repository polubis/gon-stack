import { useState, useSyncExternalStore, type SubmitEvent } from 'react';
import { AuthCard } from '@/shared/auth/presentation/auth-card';
import { MIN_PASSWORD_LENGTH } from '@/shared/auth/configuration/constraints';
import type { Password } from '@/shared/auth/domain/models';
import { Field } from '@/shared/ui/controls';
import { FormError } from '@/shared/ui/form-error';
import { PasswordInput } from '@/shared/ui/password-input';
import { navigateTo } from '@/shared/router/navigation';
import { APP_ROUTER } from '@/shared/router/routes';
import { ERROR_CODES, MESSAGES } from '../configuration/constraints';
import { useContext } from './context';
import { Frame, SignInLink, Status, SubmitButton } from './frame';

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};

/** `null` while prerendering, `''` for a link without a token. */
const useTokenHash = () =>
  useSyncExternalStore(
    subscribe,
    () =>
      new URLSearchParams(window.location.hash.slice(1)).get('token_hash') ??
      '',
    () => null,
  );

const ResetPasswordView = () => {
  const ctx = useContext();
  const pending = ctx.usePending();
  const result = ctx.useResult();
  const tokenHash = useTokenHash();
  const [password, setPassword] = useState('');
  const [invalid, setInvalid] = useState(false);

  const attempt = () => {
    const valid = password.length >= MIN_PASSWORD_LENGTH;
    setInvalid(!valid);
    if (valid && tokenHash) ctx.savePassword(tokenHash, password as Password);
  };

  const submit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    attempt();
  };

  const content = () => {
    if (tokenHash === '' || result?.status === 'link-invalid')
      return (
        <div className="mt-6">
          <FormError
            title="Link nie działa"
            code={ERROR_CODES.linkInvalid}
            description={MESSAGES.linkInvalid}
            retryLabel="Poproś o nowy link"
            onRetry={() => navigateTo(APP_ROUTER.forgotPassword())}
            backHref={APP_ROUTER.signIn()}
          />
        </div>
      );

    if (result?.status === 'done')
      return (
        <>
          <Status>{MESSAGES.saved}</Status>
          <SignInLink />
        </>
      );

    return (
      <>
        <form className="mt-6 space-y-4" onSubmit={submit} noValidate>
          <Field label="Nowe hasło" required hint={MESSAGES.passwordHint}>
            <PasswordInput
              name="password"
              autoComplete="new-password"
              value={password}
              data-e2e="auth:password"
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </Field>

          {invalid ? (
            <FormError
              title="Popraw hasło"
              code={ERROR_CODES.invalidPassword}
              description={MESSAGES.invalidPassword}
              backHref={APP_ROUTER.signIn()}
            />
          ) : result?.status === 'rejected' ? (
            <FormError
              title="Nie udało się zmienić hasła"
              code={ERROR_CODES.saveRejected}
              description={result.message}
              onRetry={attempt}
              backHref={APP_ROUTER.signIn()}
            />
          ) : null}

          <SubmitButton pending={pending} label="Ustaw hasło" />
        </form>
        <SignInLink />
      </>
    );
  };

  return (
    <AuthCard title="Nowe hasło" intro="Ustaw nowe hasło do swojego konta.">
      {content()}
    </AuthCard>
  );
};

export const ResetPassword = () => (
  <Frame>
    <ResetPasswordView />
  </Frame>
);
