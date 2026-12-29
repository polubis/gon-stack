import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { openModal } from '@/shared/router/modal-stack';
import { COLORS } from '../configuration/constraints';
import { CategoryModals } from '../presentation/category-modals';
import {
  CATEGORIES_LIST_MODAL,
  NEW_CATEGORY_MODAL,
} from '../presentation/modal-ids';
import { stubApi } from './categories-backend';

const DIALOG = { name: 'Nowa kategoria' };

const setup = async () => {
  const api = stubApi();
  openModal(NEW_CATEGORY_MODAL);
  const user = userEvent.setup();
  render(<CategoryModals />);
  await screen.findByRole('dialog', DIALOG);
  return { user, api };
};

const nameInput = () => screen.getByRole('textbox', { name: /Nazwa/ });
const button = (name: string) => screen.getByRole('button', { name });
const closed = () =>
  waitFor(() => expect(screen.queryByRole('dialog', DIALOG)).toBeNull());

describe('new category popup', () => {
  it('asks for a name when submitted empty', async () => {
    const { user, api } = await setup();

    await user.click(button('Dodaj kategorię'));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Podaj nazwę kategorii.',
    );
    expect(nameInput()).toBeInvalid();
    expect(api.stored()).toHaveLength(2);
  });

  it('rejects a name that already exists', async () => {
    const { user, api } = await setup();

    await user.type(nameInput(), '  Food ');
    await user.click(button('Dodaj kategorię'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Kategoria o takiej nazwie już istnieje.',
    );
    expect(api.stored()).toHaveLength(2);
  });

  it('creates the category with picked color and icon, then closes', async () => {
    const { user, api } = await setup();

    await user.type(nameInput(), ' Kultura ');
    await user.click(screen.getByRole('button', { name: /Kolor/ }));
    await user.click(button(`Kolor ${COLORS[1]}`));
    await user.click(screen.getByRole('button', { name: /Ikona/ }));
    await user.click(button('Kino'));
    await user.click(button('Dodaj kategorię'));

    await closed();
    await waitFor(() => expect(api.stored()).toHaveLength(3));
    expect(api.stored()[2]).toMatchObject({
      name: 'Kultura',
      icon: 'film',
      color: COLORS[1],
    });
  });

  it('can be submitted with the keyboard alone', async () => {
    const { user, api } = await setup();

    await user.type(nameInput(), 'Kultura{Enter}');

    await closed();
    await waitFor(() => expect(api.stored()).toHaveLength(3));
  });

  it('closes without saving when cancelled', async () => {
    const { user, api } = await setup();
    await user.type(nameInput(), 'Kultura');

    await user.click(button('Anuluj'));

    await closed();
    expect(api.stored()).toHaveLength(2);
  });

  it('reports a failed save and creates it on retry', async () => {
    const { user, api } = await setup();
    api.fail('POST');
    await user.type(nameInput(), 'Kultura{Enter}');
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('CATEGORY_CREATE_FAILED');
    api.recover();

    await user.click(button('Spróbuj ponownie'));

    await waitFor(() => expect(api.stored()).toHaveLength(3));
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('focus after the form closes over the list', () => {
  const openForm = async () => {
    stubApi();
    openModal(CATEGORIES_LIST_MODAL);
    const user = userEvent.setup();
    render(<CategoryModals />);
    const add = await screen.findByRole('button', { name: 'Dodaj' });
    await user.click(add);
    await screen.findByRole('dialog', DIALOG);
    return { user, add };
  };

  it('returns to the opener after saving', async () => {
    const { user, add } = await openForm();

    await user.type(nameInput(), 'Kultura{Enter}');

    await closed();
    await waitFor(() => expect(add).toHaveFocus());
  });

  it('returns to the opener after Escape', async () => {
    const { user, add } = await openForm();

    await user.keyboard('{Escape}');

    await closed();
    await waitFor(() => expect(add).toHaveFocus());
  });

  it('stays in the list when the opener is gone', async () => {
    stubApi([]);
    openModal(CATEGORIES_LIST_MODAL);
    const user = userEvent.setup();
    render(<CategoryModals />);
    await user.click(await screen.findByRole('button', { name: 'Dodaj' }));
    await screen.findByRole('dialog', DIALOG);

    await user.type(nameInput(), 'Kultura{Enter}');

    await closed();
    await waitFor(() =>
      expect(screen.getByRole('dialog', { name: 'Kategorie' })).toHaveFocus(),
    );
  });
});
