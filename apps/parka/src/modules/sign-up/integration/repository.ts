import type { Schema } from '@schemas/register-user';
import { announceAuthChange } from '@/shared/auth/integration/auth-channel';
import { API_ROUTER } from '@/shared/router/routes';
import type { Credentials } from '@/shared/auth/domain/models';
import type { SignUpResult } from '../domain/models';
import { toSignUpResult } from './mappers';

/** Nothing else in this module fetches. */
export const signUp = async (
  credentials: Credentials,
): Promise<SignUpResult> => {
  const res = await fetch(API_ROUTER.authRegister(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
    redirect: 'manual',
  });

  if (res.type === 'opaqueredirect' || res.status === 302) {
    announceAuthChange();
    return { status: 'redirected' };
  }

  return toSignUpResult((await res.json()) as Schema['out']);
};
