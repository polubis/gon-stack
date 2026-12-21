import { screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { getAgreement } from '@repo/compliance/get-agreement';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cookiesStorage, startCookies } from '../consent';

let handle: ReturnType<typeof startCookies> | undefined;

beforeEach(() => {
  window.localStorage.clear();
  document.body.innerHTML = '<main>Strona</main>';
});

afterEach(() => handle?.destroy());

describe('polubinski-dev cookies', () => {
  it('asks for a decision on the first visit', async () => {
    handle = startCookies();

    expect(
      await screen.findByRole('dialog', {
        name: 'Twoja prywatność ma znaczenie',
      }),
    ).toBeVisible();
    expect(getAgreement('performance', cookiesStorage)).toBe(false);
  });

  it('remembers the performance agreement after accepting', async () => {
    handle = startCookies();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Akceptuj' }),
    );

    expect(getAgreement('performance', cookiesStorage)).toBe(true);
  });

  it('remembers a rejection', async () => {
    handle = startCookies();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Odrzuć' }),
    );

    expect(getAgreement('performance', cookiesStorage)).toBe(false);
  });
});
