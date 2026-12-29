import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { renderKnowledge } from './render-knowledge';
import { backend, openShares, share, sharesApi } from './shares-backend';

describe('sharing: the list under the add menu', () => {
  it('is offered by the add menu next to the structure lists', async () => {
    const user = userEvent.setup();
    renderKnowledge();
    await user.click(
      (await screen.findAllByRole('button', { name: 'Dodaj' }))[0]!,
    );

    expect(
      await screen.findByRole('menuitem', { name: 'Udostępnione' }),
    ).toBeVisible();
    // The sharing option is not the MCP's business: nothing about it in the other options.
    expect(
      screen.getAllByRole('menuitem').map((i) => i.textContent?.trim()),
    ).toContain('Udostępnione');
  });

  it('invites to the first link when there are none', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);

    expect(
      await list.findByText('Nie masz jeszcze udostępnionych linków'),
    ).toBeVisible();
    expect(list.getByRole('button', { name: 'Dodaj' })).toBeVisible();
  });

  it('shows a skeleton while the links load', async () => {
    const user = userEvent.setup();
    backend.server.use(
      http.get('/api/knowledge/shares/', async () => {
        await delay(150);
        return HttpResponse.json({ code: 200, data: { shares: [] } });
      }),
    );
    const list = await openShares(user);

    expect(
      list.getByRole('status', { name: 'Ładowanie linków' }),
    ).toBeVisible();
    expect(
      await list.findByText('Nie masz jeszcze udostępnionych linków'),
    ).toBeVisible();
  });

  it('lists each link with its address and what limits it', async () => {
    const user = userEvent.setup();
    sharesApi.rows = [
      share({
        hasPassword: true,
        maxViews: 5,
        viewCount: 2,
        expiresAt: '2031-01-01T10:00:00.000Z',
      }),
      share({
        id: 's-2',
        slug: 'stary',
        name: 'Wygasły',
        expiresAt: '2020-01-01T10:00:00.000Z',
      }),
      share({
        id: 's-3',
        slug: 'pelny',
        name: 'Wyczerpany',
        maxViews: 3,
        viewCount: 3,
      }),
    ];
    const list = await openShares(user);

    const first = within(
      (
        await list.findByRole('button', {
          name: /^Edytuj link: Kurs dla zespołu/,
        })
      ).closest('li')!,
    );
    expect(first.getByText('/share/kurs-angielskiego/')).toBeVisible();
    expect(first.getByText('Hasło')).toBeVisible();
    expect(first.getByText('2/5 wejść')).toBeVisible();
    expect(
      list.getByRole('button', { name: /^Edytuj link: Kurs dla zespołu/ }),
    ).toHaveAccessibleName(
      /^Edytuj link: Kurs dla zespołu \/share\/kurs-angielskiego\/ Hasło do .+ 2\/5 wejść$/,
    );
    const expired = within(
      list
        .getByRole('button', { name: /^Edytuj link: Wygasły/ })
        .closest('li')!,
    );
    expect(expired.getByText('Wygasł')).toBeVisible();
    const exhausted = within(
      list
        .getByRole('button', { name: /^Edytuj link: Wyczerpany/ })
        .closest('li')!,
    );
    expect(exhausted.getByText('Limit wejść wyczerpany')).toBeVisible();
  });

  it('offers the preview in a new tab without leaking the opener', async () => {
    const user = userEvent.setup();
    sharesApi.rows = [share()];
    const list = await openShares(user);

    const preview = await list.findByRole('link', {
      name: /Otwórz podgląd w nowej karcie: Kurs dla zespołu/,
    });

    expect(preview).toHaveAttribute(
      'href',
      expect.stringMatching(/\/share\/kurs-angielskiego\/$/),
    );
    expect(preview).toHaveAttribute('target', '_blank');
    expect(preview.getAttribute('rel')).toContain('noopener');
  });

  it('copies the address of a link and says so', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    sharesApi.rows = [share()];
    const list = await openShares(user);

    await user.click(
      await list.findByRole('button', {
        name: 'Kopiuj link: Kurs dla zespołu',
      }),
    );

    expect(writeText).toHaveBeenCalledWith(
      expect.stringMatching(/\/share\/kurs-angielskiego\/$/),
    );
  });

  it('explains a failed load and loads again on retry', async () => {
    const user = userEvent.setup();
    sharesApi.failRead = true;
    const list = await openShares(user);

    expect(await list.findByText('Nie udało się wczytać linków')).toBeVisible();
    expect(list.getByText('KNOWLEDGE_SHARES_LOAD')).toBeVisible();
    sharesApi.failRead = false;
    sharesApi.rows = [share()];
    await user.click(list.getByRole('button', { name: 'Spróbuj ponownie' }));

    expect(
      await list.findByRole('button', {
        name: /^Edytuj link: Kurs dla zespołu/,
      }),
    ).toBeVisible();
  });
});
