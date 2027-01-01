import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { APP_ROUTER } from '@/shared/router/routes';
import { findRow, openScreen, rowNames, stubApi } from './categories-backend';

type Screen = Awaited<ReturnType<typeof openScreen>>;

const addCategory = async ({ user }: Screen, name: string) => {
  await findRow('Food');
  await user.click(screen.getByRole('link', { name: 'Dodaj' }));
  await user.type(await screen.findByRole('textbox', { name: /Nazwa/ }), name);
  await user.click(screen.getByRole('button', { name: 'Dodaj kategorię' }));
};

const rename = async ({ user }: Screen, from: string, to: string) => {
  await user.click(await findRow(from));
  const name = await screen.findByRole('textbox', { name: /Nazwa/ });
  await user.clear(name);
  await user.type(name, to);
  await user.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
};

const remove = async ({ user }: Screen, name: string) => {
  await user.click(await findRow(name));
  await user.click(
    await screen.findByRole('button', { name: 'Usuń kategorię' }),
  );
  const dialog = await screen.findByRole('dialog');
  await user.click(within(dialog).getByRole('button', { name: 'Usuń' }));
};

const retry = ({ user }: Screen) =>
  user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

describe('adding a category', () => {
  it('shows it in the list without any error', async () => {
    const view = await openScreen();

    await addCategory(view, 'Kultura');

    expect(await findRow('Kultura')).toBeInTheDocument();
    await waitFor(() => expect(view.api.stored()).toHaveLength(3));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('takes it back off the list when saving fails', async () => {
    const view = await openScreen();
    view.api.fail('POST');

    await addCategory(view, 'Kultura');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Nie udało się dodać kategorii');
    expect(alert).toHaveTextContent('CATEGORY_CREATE_FAILED');
    expect(alert).toHaveTextContent('Błąd serwera');
    await waitFor(() => expect(rowNames()).toEqual(['Food', 'Travel']));
  });

  it('adds it after a retry from the error toast', async () => {
    const view = await openScreen();
    view.api.fail('POST');
    await addCategory(view, 'Kultura');
    await screen.findByRole('alert');
    view.api.recover();

    await retry(view);

    expect(await findRow('Kultura')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    await waitFor(() => expect(view.api.stored()).toHaveLength(3));
  });
});

describe('renaming a category', () => {
  it('shows the new name in the list', async () => {
    const view = await openScreen();

    await rename(view, 'Food', 'Jedzenie');

    expect(await findRow('Jedzenie')).toBeInTheDocument();
    expect(rowNames()).toEqual(['Jedzenie', 'Travel']);
  });

  it('brings the old name back when saving fails', async () => {
    const view = await openScreen();
    view.api.fail('PUT');

    await rename(view, 'Food', 'Jedzenie');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'CATEGORY_UPDATE_FAILED',
    );
    await waitFor(() => expect(rowNames()).toEqual(['Food', 'Travel']));
  });

  it('applies the new name after a retry from the error toast', async () => {
    const view = await openScreen();
    view.api.fail('PUT');
    await rename(view, 'Food', 'Jedzenie');
    await screen.findByRole('alert');
    view.api.recover();

    await retry(view);

    expect(await findRow('Jedzenie')).toBeInTheDocument();
    await waitFor(() =>
      expect(view.api.stored().map((c) => c.name)).toContain('Jedzenie'),
    );
  });
});

describe('deleting a category', () => {
  it('removes it from the list', async () => {
    const view = await openScreen();

    await remove(view, 'Food');

    await waitFor(() => expect(rowNames()).toEqual(['Travel']));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps a category in use, explains why and offers no retry', async () => {
    const view = await openScreen();
    view.api.markInUse('c-1');

    await remove(view, 'Food');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Kategoria jest używana');
    expect(alert).toHaveTextContent('CATEGORY_IN_USE');
    expect(alert).toHaveTextContent('Kategoria ma wydatki');
    expect(
      within(alert).queryByRole('button', { name: 'Spróbuj ponownie' }),
    ).toBeNull();
    await waitFor(() => expect(rowNames()).toEqual(['Food', 'Travel']));
  });

  it('keeps it on failure and deletes it after a retry', async () => {
    const view = await openScreen();
    view.api.fail('DELETE');
    await remove(view, 'Food');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'CATEGORY_DELETE_FAILED',
    );
    await waitFor(() => expect(rowNames()).toEqual(['Food', 'Travel']));
    view.api.recover();

    await retry(view);

    await waitFor(() => expect(rowNames()).toEqual(['Travel']));
  });

  it('lets the error toast be dismissed', async () => {
    const view = await openScreen();
    view.api.fail('DELETE');
    await remove(view, 'Food');
    const alert = await screen.findByRole('alert');

    await view.user.click(
      within(alert).getByRole('button', { name: 'Zamknij' }),
    );

    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('saving a category while the list still loads', () => {
  const saveBeforeTheList = async (options: { stale?: boolean }) => {
    const api = stubApi();
    const release = api.holdList(options);
    const { user } = await openScreen(APP_ROUTER.categoryNew(), api);
    await user.type(
      await screen.findByRole('textbox', { name: /Nazwa/ }),
      'Kultura',
    );
    await user.click(screen.getByRole('button', { name: 'Dodaj kategorię' }));
    await waitFor(() => expect(api.stored()).toHaveLength(3));
    release();
    await findRow('Food');
  };

  it('keeps it when the list answers without it', async () => {
    await saveBeforeTheList({ stale: true });

    expect(rowNames()).toEqual(['Food', 'Kultura', 'Travel']);
  });

  it('shows it once when the list already has it', async () => {
    await saveBeforeTheList({});

    expect(rowNames()).toEqual(['Food', 'Kultura', 'Travel']);
  });
});
