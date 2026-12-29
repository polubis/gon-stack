import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { openForm, openShares, sharesApi, type Json } from './shares-backend';

describe('sharing: creating a link', () => {
  it('starts with nothing picked and refuses to save without a name or a pick', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);
    const form = await openForm(user, list);

    const picks = form.getAllByRole('checkbox');
    expect(picks.length).toBeGreaterThan(0);
    for (const pick of picks) expect(pick).not.toBeChecked();

    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(await form.findByText('Podaj nazwę linku.')).toBeVisible();
    expect(
      form.getByText('Zaznacz co najmniej jeden katalog, lekcję lub rolkę.'),
    ).toBeVisible();
    expect(sharesApi.writes).toHaveLength(0);
  });

  it('marks required fields with an asterisk and leaves optional ones plain', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);
    const form = await openForm(user, list);

    expect(form.getByText('Nazwa')).toHaveAttribute('data-required');
    expect(form.getByText('Adres')).not.toHaveAttribute('data-required');
    expect(form.getByText('Hasło')).not.toHaveAttribute('data-required');
  });

  it('shares a whole catalog and shows the new link at once', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);
    const form = await openForm(user, list);

    await user.type(form.getByLabelText('Nazwa'), 'Angielski dla zespołu');
    await user.click(
      form.getByRole('checkbox', { name: 'Katalog: Angielski' }),
    );
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(
      await screen.findByRole('button', {
        name: /^Edytuj link: Angielski dla zespołu/,
      }),
    ).toBeVisible();
    await waitFor(() => expect(sharesApi.writes).toHaveLength(1));
    expect(sharesApi.writes[0]?.body).toMatchObject({
      name: 'Angielski dla zespołu',
      slug: '',
      password: { action: 'clear' },
      expiresAt: null,
      maxViews: null,
      catalogIds: ['k-en'],
      topicIds: [],
      reelIds: [],
    });
  });

  it('picks a lesson and a single reel inside a catalog', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);
    const form = await openForm(user, list);
    await user.type(form.getByLabelText('Nazwa'), 'Wycinek');

    await user.click(
      form.getByRole('button', { name: 'Rozwiń katalog: Angielski' }),
    );
    const catalogBox = form.getByRole('checkbox', {
      name: 'Katalog: Angielski',
    });
    await user.click(form.getByRole('checkbox', { name: 'Lekcja: Idiomy' }));
    await user.click(
      form.getByRole('button', { name: 'Rozwiń lekcję: Phrasal verbs' }),
    );
    await user.click(
      await form.findByRole('checkbox', { name: /^Rolka 2: Give up/ }),
    );

    expect(
      form.getByRole('checkbox', { name: 'Lekcja: Idiomy' }),
    ).toBeChecked();
    expect(
      form.getByRole('checkbox', { name: /^Rolka 2: Give up/ }),
    ).toBeChecked();
    expect(
      form.getByRole('checkbox', { name: /^Rolka 1: Run out of/ }),
    ).not.toBeChecked();
    // Something inside, not everything: the catalog box is neither checked nor empty.
    expect(catalogBox).not.toBeChecked();
    expect((catalogBox as HTMLInputElement).indeterminate).toBe(true);

    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    await waitFor(() => expect(sharesApi.writes).toHaveLength(1));
    expect(sharesApi.writes[0]?.body).toMatchObject({
      catalogIds: [],
      topicIds: ['t-2'],
      reelIds: ['r-2'],
    });
  });

  it('checks everything under a catalog when the catalog is picked', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);
    const form = await openForm(user, list);

    await user.click(
      form.getByRole('checkbox', { name: 'Katalog: Angielski' }),
    );
    await user.click(
      form.getByRole('button', { name: 'Rozwiń katalog: Angielski' }),
    );

    expect(
      form.getByRole('checkbox', { name: 'Lekcja: Phrasal verbs' }),
    ).toBeChecked();
    expect(
      form.getByRole('checkbox', { name: 'Lekcja: Idiomy' }),
    ).toBeChecked();
    expect(
      form.getByRole('checkbox', { name: 'Katalog: SQL' }),
    ).not.toBeChecked();
  });

  it('splits a catalog into its lessons when one of them is unchecked', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);
    const form = await openForm(user, list);
    await user.type(form.getByLabelText('Nazwa'), 'Bez idiomów');

    await user.click(
      form.getByRole('checkbox', { name: 'Katalog: Angielski' }),
    );
    await user.click(
      form.getByRole('button', { name: 'Rozwiń katalog: Angielski' }),
    );
    await user.click(form.getByRole('checkbox', { name: 'Lekcja: Idiomy' }));
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    await waitFor(() => expect(sharesApi.writes).toHaveLength(1));
    expect(sharesApi.writes[0]?.body).toMatchObject({
      catalogIds: [],
      topicIds: ['t-1'],
    });
  });

  it('sets a password only when it is long enough and never echoes it back', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);
    const form = await openForm(user, list);
    await user.type(form.getByLabelText('Nazwa'), 'Chroniony');
    await user.click(
      form.getByRole('checkbox', { name: 'Katalog: Angielski' }),
    );

    const password = form.getByLabelText('Hasło', { selector: 'input' });
    expect(password).toHaveAttribute('type', 'password');
    await user.type(password, 'short');
    await user.click(form.getByRole('button', { name: 'Dodaj' }));
    expect(
      await form.findByText('Hasło ma mieć co najmniej 8 znaków.'),
    ).toBeVisible();
    expect(sharesApi.writes).toHaveLength(0);

    await user.type(password, 'er-and-longer');
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    await waitFor(() => expect(sharesApi.writes).toHaveLength(1));
    expect(sharesApi.writes[0]?.body).toMatchObject({
      password: { action: 'set', value: 'shorter-and-longer' },
    });
    // The list only says that a password exists.
    const row = within(
      (
        await screen.findByRole('button', { name: /^Edytuj link: Chroniony/ })
      ).closest('li')!,
    );
    expect(row.getByText('Hasło')).toBeVisible();
    expect(screen.queryByText('shorter-and-longer')).toBeNull();
  });

  it('never dictates or shows the password unless asked', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);
    const form = await openForm(user, list);

    const password = form.getByLabelText('Hasło', { selector: 'input' });
    expect(password).toHaveAttribute('type', 'password');
    await user.click(form.getByRole('button', { name: 'Pokaż hasło' }));
    expect(password).toHaveAttribute('type', 'text');
    expect(form.queryByRole('button', { name: /dyktuj|mikrofon/i })).toBeNull();
  });

  it('combines a time limit with a limit of views', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);
    const form = await openForm(user, list);
    await user.type(form.getByLabelText('Nazwa'), 'Ograniczony');
    await user.click(
      form.getByRole('checkbox', { name: 'Katalog: Angielski' }),
    );

    await user.click(form.getByRole('switch', { name: 'Ogranicz czasowo' }));
    await user.click(
      form.getByRole('switch', { name: 'Ogranicz liczbę wejść' }),
    );
    fireEvent.change(form.getByLabelText(/Wygasa/), {
      target: { value: '2031-03-04T12:30' },
    });
    const views = form.getByLabelText(/^Maksymalnie wejść/);
    await user.clear(views);
    await user.type(views, '3');
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    await waitFor(() => expect(sharesApi.writes).toHaveLength(1));
    const body = sharesApi.writes[0]?.body as Json;
    expect(body.maxViews).toBe(3);
    expect(new Date(body.expiresAt as string).getTime()).toBe(
      new Date('2031-03-04T12:30').getTime(),
    );
  });

  it('refuses a time in the past and a bad address', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);
    const form = await openForm(user, list);
    await user.type(form.getByLabelText('Nazwa'), 'X');
    await user.click(
      form.getByRole('checkbox', { name: 'Katalog: Angielski' }),
    );
    await user.click(form.getByRole('switch', { name: 'Ogranicz czasowo' }));
    fireEvent.change(form.getByLabelText(/Wygasa/), {
      target: { value: '2020-01-01T10:00' },
    });
    await user.type(form.getByLabelText('Adres'), 'Zły Adres!');
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(
      await form.findByText('Wybierz moment w przyszłości.'),
    ).toBeVisible();
    expect(form.getByText(/Adres: 3-60 znaków/)).toBeVisible();
    expect(sharesApi.writes).toHaveLength(0);
  });

  it('rolls the link back and offers a retry when the server fails', async () => {
    const user = userEvent.setup();
    sharesApi.fail = true;
    let answer = (): void => {};
    sharesApi.writeHold = new Promise<void>((resolve) => {
      answer = resolve;
    });
    const list = await openShares(user);
    const form = await openForm(user, list);
    await user.type(form.getByLabelText('Nazwa'), 'Nie przejdzie');
    await user.click(
      form.getByRole('checkbox', { name: 'Katalog: Angielski' }),
    );
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(
      await screen.findByRole('button', {
        name: /^Edytuj link: Nie przejdzie/,
      }),
    ).toBeVisible();
    answer();
    expect(await screen.findByText('Nie udało się dodać linku')).toBeVisible();
    expect(screen.getByText('KNOWLEDGE_SHARE_CREATE_FAILED')).toBeVisible();
    expect(screen.getByText('Database unavailable')).toBeVisible();
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: /^Edytuj link: Nie przejdzie/ }),
      ).toBeNull(),
    );

    sharesApi.fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
    // Re-query: the saved row replaces the optimistic one.
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: /^Edytuj link: Nie przejdzie/ }),
      ).toBeVisible(),
    );
  });

  it('brings the form back with its input when the address is taken', async () => {
    const user = userEvent.setup();
    sharesApi.takenSlug = 'zajety';
    const list = await openShares(user);
    const form = await openForm(user, list);
    await user.type(form.getByLabelText('Nazwa'), 'Mój link');
    await user.type(form.getByLabelText('Adres'), 'zajety');
    await user.click(
      form.getByRole('checkbox', { name: 'Katalog: Angielski' }),
    );
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(await screen.findByText('Ten adres jest już zajęty')).toBeVisible();
    const again = within(
      await screen.findByRole('dialog', { name: 'Nowy link' }),
    );
    expect(again.getByLabelText('Nazwa')).toHaveValue('Mój link');
    expect(again.getByLabelText('Adres')).toHaveValue('zajety');
    expect(
      again.getByRole('checkbox', { name: 'Katalog: Angielski' }),
    ).toBeChecked();
  });
});
