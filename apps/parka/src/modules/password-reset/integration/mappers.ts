import type { Schema as ForgotSchema } from '@schemas/forgot-password';
import type { Schema as ResetSchema } from '@schemas/reset-password';
import { authRejectionText } from '@/shared/auth/integration/error-text';
import { MESSAGES } from '../configuration/constraints';
import type { ResetResult } from '../domain/models';

export const toResetResult = (
  dto: ForgotSchema['out'] | ResetSchema['out'],
): ResetResult => {
  if (dto.code === 200) return { status: 'done' };

  switch (dto.message) {
    case 'Reset link is invalid or has expired':
      return { status: 'link-invalid' };
    case 'Password is too weak':
      return { status: 'rejected', message: MESSAGES.weakPassword };
    default:
      return {
        status: 'rejected',
        message: authRejectionText(dto, MESSAGES.rejectedFallback),
      };
  }
};
