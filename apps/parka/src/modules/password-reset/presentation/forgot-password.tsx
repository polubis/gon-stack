import { useState, type SubmitEvent } from 'react';
import { AuthCard } from '@/shared/auth/presentation/auth-card';
import type { Email } from '@/shared/auth/domain/models';
import { ClearableInput } from '@/shared/ui/clearable';
import { Field } from '@/shared/ui/controls';
import { FormError } from '@/shared/ui/form-error';
import { APP_ROUTER } from '@/shared/router/routes';
import { ERROR_CODES, MESSAGES } from '../configuration/constraints';
import { useContext } from './context';
import { Frame, SignInLink, Status, SubmitButton } from './frame';

const ForgotPasswordView = () => {
  const ctx = useContext();
  const pending = ctx.usePending();
  const result = ctx.useResult();
  const [email, setEmail] = useState('');
  const [invalid, setInvalid] = useState(false);

  const attempt = () => {
    const address = email.trim();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address);
    setInvalid(!valid);
    if (valid) ctx.requestLink(address as Email);
  };

  const submit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    attempt();
  };

  return (
    <AuthCard
      title="Reset hasła"
      intro="Podaj e-mail konta, a wyślemy link do ustawienia nowego hasła."
    >
      <form className="mt-6 space-y-4" onSubmit={submit} noValidate>
        <Field label="E-mail" required>
          <ClearableInput
            type="email"
            name="email"
            autoComplete="email"
            value={email}
            data-e2e="auth:email"
            onChange={(e) => setEmail(e.target.value)}
            placeholder="twoj@email.com"
          />
        </Field>

        {invalid ? (
          <FormError
            title="Popraw adres e-mail"
            code={ERROR_CODES.invalidEmail}
            description={MESSAGES.invalidEmail}
            backHref={APP_ROUTER.signIn()}
          />
        ) : result?.status === 'rejected' ? (
          <FormError
            title="Nie udało się wysłać linku"
            code={ERROR_CODES.requestRejected}
            description={result.message}
            onRetry={attempt}
            backHref={APP_ROUTER.signIn()}
          />
        ) : null}

        <SubmitButton pending={pending} label="Wyślij link" />
      </form>
      {result?.status === 'done' ? <Status>{MESSAGES.sent}</Status> : null}
      <SignInLink />
    </AuthCard>
  );
};

export const ForgotPassword = () => (
  <Frame>
    <ForgotPasswordView />
  </Frame>
);
