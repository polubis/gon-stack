import { screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { getAgreement } from '@repo/compliance/get-agreement';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cookiesStorage, startCookies } from '../consent';

const beacons = () =>
  Array.from(document.scripts).filter((script) =>
    script.src.startsWith('https://static.cloudflareinsights.com/'),
  );

let handle: ReturnType<typeof startCookies> | undefined;

beforeEach(() => {
  window.localStorage.clear();
  document.head.innerHTML = '';
  document.body.innerHTML = '<main>Strona</main>';
});

afterEach(() => handle?.destroy());

describe('kdebek cookies', () => {
  it('asks for a decision and keeps analytics off until accepted', async () => {
    handle = startCookies();

    expect(
      await screen.findByRole('dialog', {
        name: 'Twoja prywatność ma znaczenie',
      }),
    ).toBeVisible();
    expect(beacons()).toHaveLength(0);
    expect(getAgreement('performance', cookiesStorage)).toBe(false);
  });

  it('loads analytics after accepting and remembers the agreement', async () => {
    handle = startCookies();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Akceptuj' }),
    );

    expect(beacons()).toHaveLength(1);
    expect(getAgreement('performance', cookiesStorage)).toBe(true);
  });

  it('does not load analytics after rejecting', async () => {
    handle = startCookies();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Odrzuć' }),
    );

    expect(beacons()).toHaveLength(0);
    expect(getAgreement('performance', cookiesStorage)).toBe(false);
  });
});
