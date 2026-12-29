import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { openShares, share, sharesApi } from './shares-backend';

describe('sharing: editing and deleting a link', () => {
  it('opens a link with its values and keeps the password unless told otherwise', async () => {
    const user = userEvent.setup();
    sharesApi.rows = [
      share({
        hasPassword: true,
        maxViews: 5,
        viewCount: 2,
        expiresAt: '2031-01-01T10:00:00.000Z',
      }),
    ];
    const list = await openShares(user);
    await user.click(
      await list.findByRole('button', {
        name: /^Edytuj link: Kurs dla zespołu/,
      }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj link' }),
    );

    expect(form.getByLabelText('Nazwa')).toHaveValue('Kurs dla zespołu');
    expect(form.getByLabelText('Adres')).toHaveValue('kurs-angielskiego');
    expect(form.getByText('Ustawione')).toBeVisible();
    expect(
      form.getByRole('checkbox', { name: 'Katalog: Angielski' }),
    ).toBeChecked();
    expect(
      form.getByRole('switch', { name: 'Ogranicz czasowo' }),
    ).toBeChecked();
    expect(form.getByLabelText(/^Maksymalnie wejść/)).toHaveValue('5');

    await user.clear(form.getByLabelText('Nazwa'));
    await user.type(form.getByLabelText('Nazwa'), 'Nowa nazwa');
    await user.click(form.getByRole('button', { name: 'Zapisz' }));

    await waitFor(() => expect(sharesApi.writes).toHaveLength(1));
    expect(sharesApi.writes[0]).toMatchObject({ method: 'PUT' });
    expect(sharesApi.writes[0]?.body).toMatchObject({
      name: 'Nowa nazwa',
      password: { action: 'keep' },
      maxViews: 5,
      resetViews: false,
    });
  });

  it('keeps the address when it is cleared and says so', async () => {
    const user = userEvent.setup();
    sharesApi.rows = [share()];
    const list = await openShares(user);
    await user.click(
      await list.findByRole('button', {
        name: /^Edytuj link: Kurs dla zespołu/,
      }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj link' }),
    );

    await user.clear(form.getByLabelText('Adres'));
    expect(form.getByText(/puste = bez zmiany/)).toBeVisible();
    expect(form.getByText(/\/share\/kurs-angielskiego\//)).toBeVisible();
    await user.click(form.getByRole('button', { name: 'Zapisz' }));

    await waitFor(() => expect(sharesApi.writes).toHaveLength(1));
    expect(await list.findByText('/share/kurs-angielskiego/')).toBeVisible();
  });

  it('shows what is already shared inside a catalog, with the single reels opened', async () => {
    const user = userEvent.setup();
    sharesApi.rows = [
      share({
        catalogIds: [],
        reelIds: ['r-2'],
        reelTopics: { 'r-2': 't-1' },
      }),
    ];
    const list = await openShares(user);
    await user.click(
      await list.findByRole('button', {
        name: /^Edytuj link: Kurs dla zespołu/,
      }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj link' }),
    );

    expect(
      await form.findByRole('checkbox', { name: /^Rolka 2: Give up/ }),
    ).toBeChecked();
    expect(
      form.getByRole('checkbox', { name: /^Rolka 1: Run out of/ }),
    ).not.toBeChecked();
    expect(
      form.getByRole('checkbox', { name: 'Lekcja: Phrasal verbs' }),
    ).toBePartiallyChecked();
  });

  it('removes the password on request and can reset the view counter', async () => {
    const user = userEvent.setup();
    sharesApi.rows = [share({ hasPassword: true, maxViews: 5, viewCount: 4 })];
    const list = await openShares(user);
    await user.click(
      await list.findByRole('button', {
        name: /^Edytuj link: Kurs dla zespołu/,
      }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj link' }),
    );

    await user.click(form.getByRole('button', { name: 'Usuń hasło' }));
    await user.click(form.getByRole('checkbox', { name: /Wyzeruj licznik/ }));
    await user.click(form.getByRole('button', { name: 'Zapisz' }));

    await waitFor(() => expect(sharesApi.writes).toHaveLength(1));
    expect(sharesApi.writes[0]?.body).toMatchObject({
      password: { action: 'clear' },
      resetViews: true,
    });
  });

  it('changes the password to a new one', async () => {
    const user = userEvent.setup();
    sharesApi.rows = [share({ hasPassword: true })];
    const list = await openShares(user);
    await user.click(
      await list.findByRole('button', {
        name: /^Edytuj link: Kurs dla zespołu/,
      }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj link' }),
    );

    await user.click(form.getByRole('button', { name: 'Zmień' }));
    expect(form.getByLabelText('Nowe hasło')).toHaveAttribute('aria-required');
    await user.type(form.getByLabelText('Nowe hasło'), 'brand-new-secret');
    await user.click(form.getByRole('button', { name: 'Zapisz' }));

    await waitFor(() => expect(sharesApi.writes).toHaveLength(1));
    expect(sharesApi.writes[0]?.body).toMatchObject({
      password: { action: 'set', value: 'brand-new-secret' },
    });
  });

  it('asks before deleting and keeps the link when cancelled', async () => {
    const user = userEvent.setup();
    sharesApi.rows = [share()];
    const list = await openShares(user);
    await user.click(
      await list.findByRole('button', {
        name: /^Edytuj link: Kurs dla zespołu/,
      }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj link' }),
    );

    await user.click(form.getByRole('button', { name: 'Usuń' }));
    const confirm = within(
      await screen.findByRole('dialog', { name: 'Usunąć link?' }),
    );
    await user.click(confirm.getByRole('button', { name: 'Anuluj' }));

    expect(sharesApi.writes).toHaveLength(0);
    expect(screen.getByRole('dialog', { name: 'Edytuj link' })).toBeVisible();
  });

  it('deletes after the confirmation and closes both dialogs', async () => {
    const user = userEvent.setup();
    sharesApi.rows = [share()];
    const list = await openShares(user);
    await user.click(
      await list.findByRole('button', {
        name: /^Edytuj link: Kurs dla zespołu/,
      }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj link' }),
    );
    await user.click(form.getByRole('button', { name: 'Usuń' }));
    const confirm = within(
      await screen.findByRole('dialog', { name: 'Usunąć link?' }),
    );

    await user.click(confirm.getByRole('button', { name: 'Usuń' }));

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Edytuj link' })).toBeNull(),
    );
    expect(sharesApi.writes).toMatchObject([{ method: 'DELETE' }]);
    expect(
      await screen.findByText('Nie masz jeszcze udostępnionych linków'),
    ).toBeVisible();
  });

  it('brings the link back with an error when the delete fails', async () => {
    const user = userEvent.setup();
    sharesApi.rows = [share()];
    sharesApi.fail = true;
    const list = await openShares(user);
    await user.click(
      await list.findByRole('button', {
        name: /^Edytuj link: Kurs dla zespołu/,
      }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj link' }),
    );
    await user.click(form.getByRole('button', { name: 'Usuń' }));
    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Usunąć link?' }),
      ).getByRole('button', { name: 'Usuń' }),
    );

    expect(await screen.findByText('Nie udało się usunąć linku')).toBeVisible();
    expect(
      await screen.findByRole('button', {
        name: /^Edytuj link: Kurs dla zespołu/,
      }),
    ).toBeVisible();
  });
});
