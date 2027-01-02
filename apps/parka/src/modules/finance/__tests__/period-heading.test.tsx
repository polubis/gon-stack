import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { headline, openPage, TODAY } from './period-control-page';

describe('finance period headline', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(TODAY) });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  /** The short text on screen; its tooltip holds the full period. */
  const shown = (full: string) => screen.getByTitle(full).textContent;

  it('names a month of this year without the year', async () => {
    await openPage();

    expect(shown('październik 2026')).toBe('październik');
    expect(headline()).toHaveAccessibleName('Finanse październik 2026');
    expect(
      screen.queryByRole('group', { name: 'Zakres czasu' }),
    ).not.toBeInTheDocument();
  });

  it('keeps the year of a month of another year', async () => {
    await openPage('?month=2025-12');

    expect(shown('grudzień 2025')).toBe('grudzień 2025');
  });

  it('shows an own range in short form', async () => {
    await openPage('?range=custom&from=2026-09-01&to=2026-09-30');

    expect(headline()).toHaveTextContent('01–30.09.26');
  });

  it('follows the period picked in the filters', async () => {
    await openPage();

    await userEvent.click(screen.getByRole('button', { name: 'Filtry' }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Poprzedni okres' }),
    );

    expect(shown('wrzesień 2026')).toBe('wrzesień');
  });
});
