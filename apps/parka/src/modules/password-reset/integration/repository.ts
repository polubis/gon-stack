import type { Schema as ForgotSchema } from '@schemas/forgot-password';
import type { Schema as ResetSchema } from '@schemas/reset-password';
import { API_ROUTER } from '@/shared/router/routes';
import type { Email, Password } from '@/shared/auth/domain/models';
import type { ResetResult } from '../domain/models';
import { toResetResult } from './mappers';

const post = async (url: string, body: object): Promise<ResetResult> => {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return toResetResult(
    (await res.json()) as ForgotSchema['out'] | ResetSchema['out'],
  );
};

/** Nothing else in this module fetches. */
export const requestLink = (email: Email) =>
  post(API_ROUTER.authForgotPassword(), { email });

export const savePassword = (tokenHash: string, password: Password) =>
  post(API_ROUTER.authResetPassword(), { tokenHash, password });
