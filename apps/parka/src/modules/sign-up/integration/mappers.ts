import type { Schema } from '@schemas/register-user';
import type { SignUpResult } from '../domain/models';
import { authRejectionText } from '@/shared/auth/integration/error-text';
import { MESSAGES } from '../configuration/constraints';

export const toSignUpResult = (dto: Schema['out']): SignUpResult =>
  dto.code === 200
    ? { status: 'pending-confirmation' }
    : {
        status: 'rejected',
        message: authRejectionText(dto, MESSAGES.rejectedFallback),
      };
