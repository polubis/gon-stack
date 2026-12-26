import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  findRow,
  openScreen,
  rowNames,
  stubApi,
  type Stored,
} from './categories-backend';

const stored = (name: string): Stored => ({
  id: name,
  name,
  icon: 'cart',
  color: '#0f7a4f',
});

const defaults = [
  'groceries',
  'transport',
  'bills',
  'fun',
  'health',
  'other',
].map((slug) => ({ ...stored(slug), name: `category.${slug}` }));

const open = (initial: Stored[]) => openScreen(undefined, stubApi(initial));

const suggestions = () =>
  screen.queryByRole('heading', { name: 'Sugerowane kategorie' });

describe('categories screen', () => {
  it('lists categories alphabetically by the name the user sees', async () => {
    await open([stored('Żłobek'), defaults[0]!, stored('Auto')]);

    await findRow('Auto');

    expect(rowNames()).toEqual(['Auto', 'Spożywcze', 'Żłobek']);
  });

  it('links every row to its editor and the header to a new one', async () => {
    await open([stored('Food')]);

    expect(await findRow('Food')).toHaveAttribute(
      'href',
      '/app/categories/edit/?id=Food',
    );
    expect(screen.getByRole('link', { name: 'Dodaj' })).toHaveAttribute(
      'href',
      '/app/categories/new/',
    );
  });

  it('invites to add the first category when there are none', async () => {
    await open([]);

    expect(
      await screen.findByRole('heading', {
        name: 'Nie masz jeszcze kategorii',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Dodaj kategorię' }),
    ).toHaveAttribute('href', '/app/categories/new/');
  });

  it('adds one suggested category and stops suggesting it', async () => {
    const { user } = await open([]);

    await user.click(await screen.findByRole('button', { name: 'Transport' }));

    expect(await findRow('Transport')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Transport' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Zdrowie' })).toBeVisible();
  });

  it('adds only the missing suggestions with one click', async () => {
    const { user } = await open([defaults[0]!]);
    await findRow('Spożywcze');

    await user.click(screen.getByRole('button', { name: 'Dodaj wszystkie' }));

    await waitFor(() => expect(rowNames()).toHaveLength(6));
    expect(rowNames().filter((name) => name === 'Spożywcze')).toHaveLength(1);
    expect(suggestions()).toBeNull();
  });

  it('suggests nothing once every default exists', async () => {
    await open(defaults);

    await findRow('Inne');

    expect(suggestions()).toBeNull();
  });

  it('suggests nothing until the list has loaded', async () => {
    const api = stubApi([stored('Food')]);
    const release = api.holdList();
    await openScreen(undefined, api);

    expect(suggestions()).toBeNull();
    expect(rowNames()).toEqual([]);

    release();
    expect(await findRow('Food')).toBeInTheDocument();
    expect(suggestions()).toBeInTheDocument();
  });
});

describe('category list load failure', () => {
  it('shows loading, not the empty list, while a failed load is retried', async () => {
    const api = stubApi();
    api.fail('GET');
    const { user } = await openScreen(undefined, api);
    const retry = await screen.findByRole('button', {
      name: 'Spróbuj ponownie',
    });
    api.recover();
    const release = api.holdList();

    await user.click(retry);

    expect(screen.getByText('Ładowanie danych')).toBeInTheDocument();
    expect(screen.queryByText('Nie masz jeszcze kategorii')).toBeNull();
    expect(screen.queryByText('Sugerowane kategorie')).toBeNull();
    release();
    expect(await findRow('Food')).toBeInTheDocument();
  });
});
