import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { openModal } from '@/shared/router/modal-stack';
import { CategoryModals } from '../presentation/category-modals';
import { CATEGORIES_LIST_MODAL } from '../presentation/modal-ids';
import { FOOD, TRAVEL, findRow, rowNames, stubApi } from './categories-backend';

const setup = (api = stubApi()) => {
  openModal(CATEGORIES_LIST_MODAL);
  const user = userEvent.setup();
  render(<CategoryModals />);
  return { user, api };
};

const list = () => screen.findByRole('dialog', { name: 'Kategorie' });

describe('categories list popup', () => {
  it('lists every category as a link to its editor', async () => {
    setup(stubApi([TRAVEL, FOOD]));

    expect(await findRow('Food')).toHaveAttribute(
      'href',
      '/app/categories/edit/?id=c-1',
    );
    expect(rowNames()).toEqual(['Food', 'Travel']);
  });

  it('invites to add the first category when there are none', async () => {
    setup(stubApi([]));

    expect(
      await screen.findByRole('heading', {
        name: 'Nie masz jeszcze kategorii',
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dodaj' })).toBeInTheDocument();
  });

  it('shows a coded error and recovers on retry', async () => {
    const api = stubApi();
    api.fail('GET');
    const { user } = setup(api);
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('CATEGORIES_LOAD');
    api.recover();

    await user.click(
      within(alert).getByRole('button', { name: 'Spróbuj ponownie' }),
    );

    expect(await findRow('Food')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('adds a category in a form stacked over the list', async () => {
    const { user } = setup();
    await findRow('Food');

    await user.click(screen.getByRole('button', { name: 'Dodaj' }));
    const form = await screen.findByRole('dialog', { name: 'Nowa kategoria' });
    await user.type(
      within(form).getByRole('textbox', { name: /Nazwa/ }),
      'Kultura',
    );
    await user.click(
      within(form).getByRole('button', { name: 'Dodaj kategorię' }),
    );

    expect(await findRow('Kultura')).toBeInTheDocument();
    expect(await list()).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Nowa kategoria' })).toBeNull();
  });

  it('closes only the stacked form on Escape', async () => {
    const { user } = setup();
    await findRow('Food');
    await user.click(screen.getByRole('button', { name: 'Dodaj' }));
    await screen.findByRole('dialog', { name: 'Nowa kategoria' });

    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Nowa kategoria' }),
      ).toBeNull(),
    );
    expect(await list()).toBeInTheDocument();
  });

  it('closes with its close button', async () => {
    const { user } = setup();
    await findRow('Food');

    await user.click(screen.getByRole('button', { name: 'Zamknij' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('shows loading, not the empty list, while a failed load is retried', async () => {
    const api = stubApi();
    api.fail('GET');
    const { user } = setup(api);
    const retry = await screen.findByRole('button', {
      name: 'Spróbuj ponownie',
    });
    api.recover();
    const release = api.holdList();

    await user.click(retry);

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByText('Nie masz jeszcze kategorii')).toBeNull();
    release();
    expect(await findRow('Food')).toBeInTheDocument();
  });
});
