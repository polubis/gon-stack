import type { Schema } from '@schemas/login-user';
import type { SignInResult } from '../domain/models';
import { authRejectionText } from '@/shared/auth/integration/error-text';
import { MESSAGES } from '../configuration/constraints';

export const toSignInResult = (dto: Schema['out']): SignInResult => ({
  status: 'rejected',
  message: authRejectionText(dto, MESSAGES.rejectedFallback),
});
