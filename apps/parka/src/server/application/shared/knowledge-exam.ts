import z from 'zod';

/** What the exam database functions answer when the caller cannot use the reel. */
export const examAccessOutcome = () =>
  z.discriminatedUnion('outcome', [
    z.object({ outcome: z.literal('invalid') }),
    z.object({ outcome: z.literal('not_found') }),
    z.object({ outcome: z.literal('password_required') }),
    z.object({ outcome: z.literal('wrong_password') }),
    z.object({ outcome: z.literal('expired') }),
    z.object({ outcome: z.literal('locked'), retryAfter: z.number().int() }),
    z.object({ outcome: z.literal('rate_limited'), retryAfter: z.number() }),
  ]);

type AccessFailure = z.infer<ReturnType<typeof examAccessOutcome>>;

/** Same codes and messages as the anonymous share read, so clients treat both alike. */
export const accessFailure = (result: AccessFailure) => {
  switch (result.outcome) {
    case 'invalid':
      return {
        code: 400 as const,
        type: 'bad-request' as const,
        message: 'Invalid exam result',
      };
    case 'not_found':
      return {
        code: 404 as const,
        type: 'not-found' as const,
        message: 'This exam does not exist',
      };
    case 'password_required':
      return {
        code: 401 as const,
        type: 'password-required' as const,
        message: 'Password required',
      };
    case 'wrong_password':
      return {
        code: 403 as const,
        type: 'wrong-password' as const,
        message: 'Wrong password',
      };
    case 'expired':
      return {
        code: 410 as const,
        type: 'gone' as const,
        message: 'This link has expired',
      };
    case 'locked':
      return {
        code: 429 as const,
        type: 'locked' as const,
        retryAfter: Math.max(1, result.retryAfter),
        message: 'Too many wrong passwords. Try again later',
      };
    case 'rate_limited':
      return {
        code: 429 as const,
        type: 'too-many-requests' as const,
        message: 'Too many results saved. Try again later',
      };
  }
};
