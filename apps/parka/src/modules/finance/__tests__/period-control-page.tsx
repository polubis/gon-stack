import { render, screen, waitFor } from '@testing-library/react';
import { expect } from 'vitest';
import userEvent from '@testing-library/user-event';
import { Main } from '../presentation/main';
import { answerApi, readBody, startBackend } from './finance-backend';

export const TODAY = '2026-10-10T12:00:00Z';

export const expense = (id: string, merchant: string, date: string) => ({
  id,
  merchant,
  date,
  amount: 12,
  categoryId: 'c-1',
  paymentMethod: 'card',
  isBill: false,
  source: 'manual',
  items: [],
});

export const server = startBackend();

export const stubApi = (more: ReturnType<typeof expense>[] = []) =>
  answerApi(server, ({ url }) =>
    readBody(url, {
      categories: [
        { id: 'c-1', name: 'Jedzenie', icon: 'cart', color: 'green' },
      ],
      expenses: [
        expense('e-1', 'Sklep Dzisiejszy', '2026-10-10T10:00:00Z'),
        expense('e-2', 'Sklep Zeszłotygodniowy', '2026-10-03T10:00:00Z'),
        expense('e-3', 'Sklep Zeszłoroczny', '2025-06-03T10:00:00Z'),
        ...more,
      ],
    }),
  );

/** Reads that fetch finance data; moving between periods must add none. */
export const asked = (calls: ReturnType<typeof stubApi>) =>
  calls
    .map(({ url }) => url)
    .filter((url) => !/\/api\/notifications/.test(url));

export const next = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: 'Następny okres' });
export const prev = () =>
  screen.getByRole('button', { name: 'Poprzedni okres' });
export const kindButton = () =>
  screen.getByRole('button', { name: /^Zakres: / });
export const valueButton = () =>
  screen.getByRole('button', { name: /^Wybierz / });
/** Opens the range list from the icon and picks a kind. */
export const kind = async (name: string) => {
  await userEvent.click(kindButton());
  await userEvent.click(screen.getByRole('button', { name }));
};
/** Opens the picker of the active period and returns its content. */
export const openPicker = async (name: string) => {
  await userEvent.click(valueButton());
  return screen.getByLabelText(name);
};

/** The header: names the shown period, on the page itself. */
export const headline = () => screen.getByRole('heading', { level: 1 });

/** The page as it opens, filters closed. */
export const openPage = async (
  search = '',
  more: ReturnType<typeof expense>[] = [],
) => {
  window.history.replaceState(null, '', `/app/${search}`);
  const calls = stubApi(more);
  render(<Main />);
  await screen.findByText('Limity');
  return calls;
};

/** Back from the panel to the page, e.g. to reach the lists by role. */
export const closeFilters = async () => {
  await userEvent.click(screen.getByRole('button', { name: /^Pokaż wydatki/ }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
};

/** The page with the filters panel open: the period control lives there. */
export const open = async (
  search = '',
  more: ReturnType<typeof expense>[] = [],
) => {
  const calls = await openPage(
    `${search}${search ? '&' : '?'}modal=filters`,
    more,
  );
  await screen.findByRole('dialog', { name: 'Filtry' });
  return calls;
};
