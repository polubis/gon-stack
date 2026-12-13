import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { currentMonth } from '../domain/format';
import { Main } from '../presentation/main';
import { answerApi, readBody, startBackend } from './finance-backend';

const modalsInUrl = () =>
  new URLSearchParams(window.location.search).getAll('modal');

const server = startBackend();

const stubExpenses = () => {
  const month = currentMonth();
  const expenses = Array.from({ length: 8 }, (_, i) => ({
    id: `e-${i}`,
    merchant: `Sklep ${i}`,
    date: `${month}-02T1${i}:00:00Z`,
    amount: 10,
    categoryId: 'c-1',
    paymentMethod: 'card',
    isBill: false,
    source: 'manual',
    items: [],
  }));
  answerApi(server, ({ url }) => readBody(url, { expenses }));
};

/** The list popup of one day of the spending chart: all eight expenses. */
const DAY = `${currentMonth()}-02`;
const DAY_LIST = `bucket:${DAY}_${DAY}`;

const openDayList = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(
    await screen.findByRole('button', { name: /80,00.*pokaż wydatki/ }),
  );
  return within(await screen.findByRole('dialog'));
};

const dialogs = () => screen.queryAllByRole('dialog', { hidden: true });

describe('finance modals', () => {
  it('stacks an expense popup over the open day list', async () => {
    stubExpenses();
    const user = userEvent.setup();
    render(<Main />);

    const list = await openDayList(user);
    await user.click(list.getByRole('button', { name: /^Sklep 0/ }));

    await waitFor(() => expect(dialogs()).toHaveLength(2));
    expect(modalsInUrl()).toEqual([DAY_LIST, 'expense:e-0']);
  });

  it('closes only the top popup on browser Back', async () => {
    stubExpenses();
    const user = userEvent.setup();
    render(<Main />);
    const list = await openDayList(user);
    await user.click(list.getByRole('button', { name: /^Sklep 0/ }));
    await waitFor(() => expect(dialogs()).toHaveLength(2));

    window.history.back();

    await waitFor(() => expect(dialogs()).toHaveLength(1));
    expect(modalsInUrl()).toEqual([DAY_LIST]);
    window.history.back();
    await waitFor(() => expect(dialogs()).toHaveLength(0));
    expect(modalsInUrl()).toEqual([]);
  });

  it('closing with the X button acts like Back', async () => {
    stubExpenses();
    const user = userEvent.setup();
    render(<Main />);
    const list = await openDayList(user);
    await user.click(list.getByRole('button', { name: /^Sklep 0/ }));
    await waitFor(() => expect(dialogs()).toHaveLength(2));

    const top = within(screen.getByRole('dialog', { name: 'Sklep 0' }));
    await user.click(top.getByRole('button', { name: 'Zamknij' }));

    await waitFor(() => expect(dialogs()).toHaveLength(1));
    expect(modalsInUrl()).toEqual([DAY_LIST]);
  });

  it('closing with Escape removes only the top popup', async () => {
    stubExpenses();
    const user = userEvent.setup();
    render(<Main />);
    const list = await openDayList(user);
    await user.click(list.getByRole('button', { name: /^Sklep 0/ }));
    await waitFor(() => expect(dialogs()).toHaveLength(2));

    await user.keyboard('{Escape}');

    await waitFor(() => expect(dialogs()).toHaveLength(1));
    expect(modalsInUrl()).toEqual([DAY_LIST]);
  });

  it('opens the stack from the URL on load', async () => {
    stubExpenses();
    window.history.replaceState(
      null,
      '',
      `/?modal=${DAY_LIST}&modal=expense:e-3`,
    );

    render(<Main />);

    expect(await screen.findByRole('dialog', { name: 'Sklep 3' })).toBeTruthy();
    expect(dialogs()).toHaveLength(2);
  });

  it('closes a deep-linked popup without leaving the page', async () => {
    stubExpenses();
    window.history.replaceState(null, '', `/?modal=${DAY_LIST}`);
    const user = userEvent.setup();
    render(<Main />);

    const list = within(await screen.findByRole('dialog'));
    await user.click(list.getAllByRole('button', { name: 'Zamknij' })[0]!);

    await waitFor(() => expect(dialogs()).toHaveLength(0));
    expect(modalsInUrl()).toEqual([]);
  });
});
