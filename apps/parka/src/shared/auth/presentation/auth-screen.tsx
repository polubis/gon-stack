import { useEffect, useState } from 'react';
import type { ReactNode, SubmitEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { BrandMark } from '@/shared/ui/brand-mark';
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
import { SocialButtons } from './social-buttons';

type ErrorCopy = { title: string; code: string };

type Props = {
  title: string;
  intro: string;
  submitLabel: string;
  password: {
    autoComplete: 'current-password' | 'new-password';
    hint?: string;
  };
  errors: { invalidInput: ErrorCopy; rejected: ErrorCopy };
  pending: boolean;
  /** Server's reason for refusing the last attempt. */
  submitError: string | null;
  redirected: boolean;
  onSubmit: (credentials: Credentials) => void;
  /** Status shown above the submit button. */
  notice?: ReactNode;
  /** Between the form and the social buttons. */
  aside?: ReactNode;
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
    <main
      data-e2e="auth:main"
      className="flex w-full flex-1 flex-col justify-center px-gutter py-8 md:items-center md:py-16"
    >
      <div className="mx-auto w-full max-w-md animate-view-enter rounded-4xl border border-line bg-card p-6 shadow-popover motion-reduce:animate-none md:p-10 lg:p-12">
        <BrandMark className="mb-6 size-14" />
        <h1 className="text-4xl font-semibold leading-none tracking-tight">
          {props.title}
        </h1>
        <p className="mt-2 text-sm text-ink-soft">{props.intro}</p>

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

        {props.aside}

        <SocialButtons />

        <p className="mt-6 text-center text-sm text-ink-soft">{props.footer}</p>
      </div>
    </main>
  );
};

const toCredentials = (email: string, password: string): Credentials | null =>
  email.includes('@') && password.length >= MIN_PASSWORD_LENGTH
    ? { email: email as Email, password: password as Password }
    : null;
