import { describe, expect, it } from 'vitest';
import { fromSupabaseError } from '@/server/application/adapter/supabase';
import { authRejectionText } from '../integration/error-text';

const FALLBACK = 'fallback';

describe('auth refusals', () => {
  it.each([
    'invalid_credentials',
    'email_not_confirmed',
    'user_already_exists',
    'weak_password',
    'email_address_invalid',
    'over_request_rate_limit',
  ])('has its own Polish text for %s', (code) => {
    const answer = fromSupabaseError({ code, message: 'raw' }).json();

    const text = authRejectionText(answer, FALLBACK);

    expect(text).not.toBe(FALLBACK);
    expect(text).not.toBe(answer.message);
  });
});
