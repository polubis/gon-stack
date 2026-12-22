import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { APP_ROUTER } from '@/shared/router/routes';
import { COLORS } from '../configuration/constraints';
import {
  FOOD,
  findRow,
  openScreen,
  stubApi,
  type Stored,
} from './categories-backend';

const openNew = () => openScreen(APP_ROUTER.categoryNew());

const openEdit = (id: string, initial?: Stored[]) =>
  openScreen(`/app/categories/edit/?id=${id}`, stubApi(initial));

const nameField = () => screen.findByRole('textbox', { name: /Nazwa/ });

const button = (name: string) => screen.getByRole('button', { name });

describe('new category form', () => {
  it('saves the typed name, picked color and icon', async () => {
    const { user, api } = await openNew();

    await user.type(await nameField(), ' Kultura ');
    await user.click(screen.getByRole('button', { name: /Kolor/ }));
    await user.click(button(`Kolor ${COLORS[2]}`));
    await user.click(screen.getByRole('button', { name: /Ikona/ }));
    await user.click(button('Kino'));
    await user.click(button('Dodaj kategorię'));

    expect(await findRow('Kultura')).toBeInTheDocument();
    await waitFor(() => expect(api.stored()).toHaveLength(3));
    expect(api.stored()[2]).toMatchObject({
      name: 'Kultura',
      color: COLORS[2],
      icon: 'film',
    });
  });

  it('asks for a name instead of saving a blank one', async () => {
    const { user, api } = await openNew();

    await user.type(await nameField(), '   ');
    await user.click(button('Dodaj kategorię'));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Podaj nazwę kategorii.',
    );
    expect(await nameField()).toBeInvalid();
    expect(await nameField()).toHaveAccessibleDescription(
      'Podaj nazwę kategorii.',
    );
    expect(api.stored()).toHaveLength(2);
  });

  it('refuses a name that another category already has', async () => {
    const { user, api } = await openNew();

    await user.type(await nameField(), 'Food');
    await user.click(button('Dodaj kategorię'));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Kategoria o takiej nazwie już istnieje.',
    );
    expect(api.stored()).toHaveLength(2);
  });

  it('stops the name at 40 characters', async () => {
    const { user } = await openNew();

    await user.type(await nameField(), 'a'.repeat(45));

    expect(await nameField()).toHaveValue('a'.repeat(40));
  });

  it('offers no deletion', async () => {
    await openNew();

    await nameField();

    expect(screen.queryByRole('button', { name: 'Usuń kategorię' })).toBeNull();
  });

  it('returns to the list without saving when cancelled', async () => {
    const { user, api } = await openNew();
    await user.type(await nameField(), 'Kultura');

    await user.click(screen.getByRole('link', { name: 'Anuluj' }));

    expect(await findRow('Food')).toBeInTheDocument();
    expect(api.stored()).toHaveLength(2);
  });
});

describe('edit category form', () => {
  it('is filled with the stored category', async () => {
    await openEdit('c-1');

    expect(
      await screen.findByRole('heading', { name: 'Edytuj: Food' }),
    ).toBeInTheDocument();
    expect(await nameField()).toHaveValue('Food');
  });

  it('saves under its own name without calling it a duplicate', async () => {
    const { user } = await openEdit('c-1');
    await nameField();

    await user.click(button('Zapisz zmiany'));

    expect(await findRow('Food')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps a default category translatable when its name is untouched', async () => {
    const { user, api } = await openEdit('groceries', [
      { ...FOOD, id: 'groceries', name: 'category.groceries' },
    ]);
    expect(await nameField()).toHaveValue('Spożywcze');

    await user.click(screen.getByRole('button', { name: /Kolor/ }));
    await user.click(button(`Kolor ${COLORS[3]}`));
    await user.click(button('Zapisz zmiany'));

    await waitFor(() => expect(api.stored()[0]?.color).toBe(COLORS[3]));
    expect(api.stored()[0]?.name).toBe('category.groceries');
  });

  it('keeps a custom color selectable after picking a preset', async () => {
    const { user } = await openEdit('c-1', [{ ...FOOD, color: '#123456' }]);
    await nameField();
    await user.click(screen.getByRole('button', { name: /Kolor/ }));
    await user.click(button(`Kolor ${COLORS[1]}`));

    await user.click(screen.getByRole('button', { name: /Kolor/ }));

    expect(button('Kolor #123456')).toBeInTheDocument();
  });

  it('keeps the category when the deletion is cancelled', async () => {
    const { user, api } = await openEdit('c-1');
    await nameField();
    await user.click(button('Usuń kategorię'));
    const dialog = await screen.findByRole('dialog', {
      name: 'Usunąć kategorię „Food”?',
    });

    await user.click(within(dialog).getByRole('button', { name: 'Anuluj' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await nameField()).toHaveValue('Food');
    expect(api.stored()).toHaveLength(2);
  });

  it('explains that the category is gone and offers the list back', async () => {
    await openEdit('missing');

    const alert = await screen.findByRole('alert');

    expect(alert).toHaveTextContent('Nie znaleziono kategorii');
    expect(alert).toHaveTextContent('CATEGORY_NOT_FOUND');
    expect(
      within(alert).getByRole('link', { name: 'Wróć do listy' }),
    ).toHaveAttribute('href', '/app/categories/');
  });

  it('finds a category created meanwhile after a retry', async () => {
    const { user, api } = await openEdit('c-9');
    await screen.findByRole('alert');
    api.replaceStored([{ ...FOOD, id: 'c-9', name: 'Kultura' }]);

    await user.click(button('Spróbuj ponownie'));

    expect(
      await screen.findByRole('heading', { name: 'Edytuj: Kultura' }),
    ).toBeInTheDocument();
  });
});
