import { useEffect, useState } from 'react';
import type { ReactNode, SubmitEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { ClearableInput } from '@/shared/ui/clearable';
import { Button, Field } from '@/shared/ui/controls';
import { FormError } from '@/shared/ui/form-error';
import { PasswordInput } from '@/shared/ui/password-input';
import { navigateTo } from '@/shared/router/navigation';
import { APP_ROUTER } from '@/shared/router/routes';
import {
  INVALID_CREDENTIALS_MESSAGE,
  MIN_PASSWORD_LENGTH,
} from '../configuration/constraints';
import type { Credentials, Email, Password } from '../domain/models';
import { AuthCard } from './auth-card';
import { SocialButtons } from './social-buttons';

type ErrorCopy = { title: string; code: string };

type Props = {
  title: string;
  intro: string;
  submitLabel: string;
  password: {
    autoComplete: 'current-password' | 'new-password';
    hint?: string;
    /** Shown under the field, e.g. the way to recover it. */
    action?: ReactNode;
  };
  errors: { invalidInput: ErrorCopy; rejected: ErrorCopy };
  pending: boolean;
  /** Server's reason for refusing the last attempt. */
  submitError: string | null;
  redirected: boolean;
  onSubmit: (credentials: Credentials) => void;
  /** Status shown above the submit button. */
  notice?: ReactNode;
  /** Closing line with the link to the other screen. */
  footer: ReactNode;
};

/** The one card behind sign-in and sign-up: e-mail, password, errors. */
export const AuthScreen = (props: Props) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [invalidInput, setInvalidInput] = useState(false);
  const { redirected, pending, submitError, errors } = props;

  useEffect(() => {
    if (redirected) navigateTo(APP_ROUTER.finance());
  }, [redirected]);

  // Retry is a submit: fields edited into an invalid state get told so.
  const attempt = () => {
    const credentials = toCredentials(email, password);
    setInvalidInput(credentials === null);
    if (credentials) props.onSubmit(credentials);
  };

  const submit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    attempt();
  };

  return (
    <AuthCard title={props.title} intro={props.intro}>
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
        <Field label="Hasło" required hint={props.password.hint}>
          <PasswordInput
            name="password"
            autoComplete={props.password.autoComplete}
            value={password}
            data-e2e="auth:password"
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </Field>
        {props.password.action}

        {invalidInput ? (
          <FormError
            {...errors.invalidInput}
            description={INVALID_CREDENTIALS_MESSAGE}
            backHref={APP_ROUTER.home()}
          />
        ) : submitError ? (
          <FormError
            {...errors.rejected}
            description={submitError}
            onRetry={attempt}
            backHref={APP_ROUTER.home()}
          />
        ) : null}
        {props.notice}

        <Button
          type="submit"
          data-e2e="auth:submit"
          disabled={pending}
          aria-busy={pending}
        >
          {pending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : null}
          {pending ? 'Chwila…' : props.submitLabel}
        </Button>
      </form>

      <SocialButtons />

      <p className="mt-6 text-center text-sm text-ink-soft">{props.footer}</p>
    </AuthCard>
  );
};

const toCredentials = (email: string, password: string): Credentials | null =>
  email.includes('@') && password.length >= MIN_PASSWORD_LENGTH
    ? { email: email as Email, password: password as Password }
    : null;
