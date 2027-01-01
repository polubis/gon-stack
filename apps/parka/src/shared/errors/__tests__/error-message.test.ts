import { describe, expect, it } from 'vitest';
import { errorMessage, loadErrorMessage } from '../error-message';

const FALLBACK = 'Serwer nie podał przyczyny błędu.';

describe.each([
  ['errorMessage', errorMessage],
  ['loadErrorMessage', loadErrorMessage],
])('%s', (_, message) => {
  it('returns the message of a failure', () => {
    expect(message(new Error('Network down'))).toBe('Network down');
  });

  it('falls back in Polish when the failure has no message', () => {
    expect(message(new Error(''))).toBe(FALLBACK);
  });

  it('falls back for values that are not failures', () => {
    expect(message('boom')).toBe(FALLBACK);
    expect(message(null)).toBe(FALLBACK);
    expect(message({ message: 'plain object' })).toBe(FALLBACK);
  });
});
