import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Main } from '@/modules/finance/presentation/main';
import {
  readHandlers,
  startBackend,
} from '@/modules/finance/__tests__/finance-backend';
import { resetWealthMock } from '@/modules/wealth/integration/repository';

const server = startBackend();

/** Finance reads from msw; income and investments from the in-app mock. */
const open = async (search: string, { delay = 0 } = {}) => {
  server.use(...readHandlers());
  const params = new URLSearchParams(search);
  params.set('wealth-delay', String(delay));
  window.history.replaceState(null, '', `/app/finance?${params}`);
  const view = render(<Main />);
  await screen.findByRole('main');
  return view;
};

const region = async (name: string) =>
  within(await screen.findByRole('region', { name }));

const dialog = async (name: string | RegExp) =>
  within(await screen.findByRole('dialog', { name }));

const fill = async (field: HTMLElement, value: string) => {
  await userEvent.clear(field);
  await userEvent.type(field, value);
};

const click = async (
  scope: Pick<typeof screen, 'findByRole'>,
  name: string | RegExp,
) => userEvent.click(await scope.findByRole('button', { name }));

describe('finance sections', () => {
  beforeEach(() => {
    resetWealthMock();
    vi.useFakeTimers({
      toFake: ['Date'],
      now: new Date('2026-12-15T10:00:00Z'),
    });
  });
  afterEach(() => vi.useRealTimers());

  it('moves through three tabs with the keyboard and keeps the tab in the link', async () => {
    await open('');

    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Wydatki',
      'Przychody',
      'Inwestycje',
    ]);
    screen.getByRole('tab', { name: 'Wydatki' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Przychody' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(window.location.search).toContain('section=income');
    await userEvent.keyboard('{End}');
    expect(window.location.search).toContain('section=investments');
    await userEvent.keyboard('{Home}');
    expect(window.location.search).not.toContain('section=');
  });

  it('confirms a late payment from a form filled with what was expected', async () => {
    await open('section=income');
    const expected = await region('Stałe wpływy');
    expect(expected.getByText('Spóźnione')).toBeVisible();

    await click(screen, 'Oznacz jako otrzymane: Najem mieszkania');
    const form = await dialog('Wpływ: Najem mieszkania');
    expect(form.getByRole('textbox', { name: /Kwota/ })).toHaveValue('2300');
    await click(form, 'Zapisz');

    expect(await screen.findByText('Dodano przychód.')).toBeVisible();
    await waitFor(() =>
      expect(screen.queryByText('Spóźnione')).not.toBeInTheDocument(),
    );
  });

  it('adds, edits and deletes an income', async () => {
    await open('section=income');
    const history = await region('Wpływy');

    await click(screen, 'Dodaj');
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Przychód' }),
    );
    let form = await dialog('Nowy przychód');
    await userEvent.type(
      form.getByRole('textbox', { name: /Nazwa/ }),
      'Premia',
    );
    await userEvent.type(form.getByRole('textbox', { name: /Kwota/ }), '500');
    await click(form, 'Zapisz');
    expect(await history.findByText('Premia')).toBeVisible();

    await click(history, /^Edytuj przychód: Premia/);
    form = await dialog('Edytuj przychód');
    await fill(form.getByRole('textbox', { name: /Nazwa/ }), 'Premia roczna');
    await click(form, 'Zapisz');
    expect(await history.findByText('Premia roczna')).toBeVisible();

    await click(history, /^Edytuj przychód: Premia roczna/);
    await click(await dialog('Edytuj przychód'), 'Usuń przychód');
    await click(await dialog(/Usunąć przychód/), 'Usuń');
    expect(await screen.findByText('Usunięto przychód.')).toBeVisible();
    expect(history.queryByText('Premia roczna')).not.toBeInTheDocument();
  });

  it('shows a spinner while saving and keeps the form when the save fails', async () => {
    await open('section=income&wealth-fail=save&modal=income-new', {
      delay: 100,
    });
    const form = await dialog('Nowy przychód');
    await userEvent.type(
      form.getByRole('textbox', { name: /Nazwa/ }),
      'Premia',
    );
    await userEvent.type(form.getByRole('textbox', { name: /Kwota/ }), '500');
    const submit = form.getByRole('button', { name: 'Zapisz' });
    await userEvent.click(submit);
    expect(submit).toHaveAttribute('aria-busy', 'true');
    expect(submit).toBeDisabled();

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText('INCOME_SAVE_FAILED')).toBeVisible();
    expect(form.getByRole('textbox', { name: /Nazwa/ })).toHaveValue('Premia');
    // jsdom reads no CSS: over a modal the toast keeps its own pointer events.
    await userEvent
      .setup({ pointerEventsCheck: 0 })
      .click(within(alert).getByRole('button', { name: 'Spróbuj ponownie' }));

    expect(await screen.findByText('Dodano przychód.')).toBeVisible();
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect((await region('Wpływy')).getByText('Premia')).toBeVisible();
  });

  it('brings a deleted income back when the server refuses, and offers a retry', async () => {
    await open('section=income&wealth-fail=delete');
    const history = await region('Wpływy');
    await click(history, /^Edytuj przychód: Sprzedaż roweru/);
    await click(await dialog('Edytuj przychód'), 'Usuń przychód');
    await click(await dialog(/Usunąć przychód/), 'Usuń');

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText('INCOME_DELETE_FAILED')).toBeVisible();
    expect(history.getByText('Sprzedaż roweru')).toBeVisible();
    await click(within(alert), 'Spróbuj ponownie');

    await waitFor(() =>
      expect(history.queryByText('Sprzedaż roweru')).not.toBeInTheDocument(),
    );
  });

  it('adds, edits and deletes an income source in the one list', async () => {
    await open('section=income');
    const card = await region('Stałe wpływy');
    await click(card, 'Zarządzaj źródłami przychodów');
    const list = await dialog('Źródła przychodów');

    await click(list, 'Dodaj');
    let form = await dialog('Nowe źródło');
    await userEvent.type(form.getByRole('textbox', { name: /Nazwa/ }), 'Garaż');
    await userEvent.type(form.getByRole('textbox', { name: /Kwota/ }), '200');
    await click(form, 'Zapisz');
    expect(await list.findByText('Garaż')).toBeVisible();

    await click(list, 'Edytuj źródło Garaż');
    form = await dialog('Edytuj źródło');
    await userEvent.click(form.getByRole('switch', { name: 'Aktywne' }));
    await click(form, 'Zapisz');
    expect(await list.findByText(/wstrzymane/)).toBeVisible();

    await click(list, 'Usuń źródło Garaż');
    await click(await dialog(/Usunąć źródło/), 'Usuń');
    await waitFor(() =>
      expect(list.queryByText('Garaż')).not.toBeInTheDocument(),
    );
  });

  it('opens the source list stacked over the income form', async () => {
    await open('section=income&modal=income-new');
    const form = await dialog('Nowy przychód');
    await click(form, 'Zarządzaj źródłami przychodów');
    await dialog('Źródła przychodów');
    expect(new URLSearchParams(window.location.search).getAll('modal')).toEqual(
      ['income-new', 'income-sources'],
    );
  });

  it('adds, renames and deletes a position', async () => {
    await open('section=investments&modal=investment-new');
    const form = await dialog('Nowa inwestycja');
    await userEvent.type(
      form.getByRole('textbox', { name: /Nazwa/ }),
      'Obligacje 4-letnie',
    );
    await userEvent.type(
      form.getByRole('textbox', { name: /Wpłacona kwota/ }),
      '3000',
    );
    await click(form, 'Dodaj');
    const positions = await region('Pozycje');
    await click(positions, /^Obligacje 4-letnie:/);

    await click(await dialog('Obligacje 4-letnie'), 'Edytuj inwestycję');
    const edit = await dialog('Edytuj inwestycję');
    await fill(edit.getByRole('textbox', { name: /Nazwa/ }), 'Obligacje COI');
    await click(edit, 'Zapisz');

    await click(await dialog('Obligacje COI'), 'Usuń inwestycję');
    await click(await dialog(/Usunąć inwestycję/), 'Usuń');
    await waitFor(() =>
      expect(positions.queryByText('Obligacje COI')).not.toBeInTheDocument(),
    );
  });

  it('values, withdraws, then edits and deletes an operation', async () => {
    await open('section=investments');
    await click(screen, /^Lokata 6-miesięczna:/);
    const detail = await dialog('Lokata 6-miesięczna');

    await click(detail, 'Aktualizuj wycenę');
    let form = await dialog('Lokata 6-miesięczna');
    await userEvent.type(
      form.getByRole('textbox', { name: /Wartość całej pozycji/ }),
      '8400',
    );
    expect(form.getByText(/wynik po tej wycenie: \+400,00/)).toBeVisible();
    await click(form, 'Zapisz');
    expect(await screen.findByText('Zaktualizowano wycenę.')).toBeVisible();

    await click(await dialog('Lokata 6-miesięczna'), 'Wypłata');
    form = await dialog('Lokata 6-miesięczna');
    const amount = form.getByRole('textbox', { name: /Kwota wypłaty/ });
    await userEvent.type(amount, '9000');
    expect(form.getByText(/nie może przekroczyć/)).toBeVisible();
    expect(form.getByRole('button', { name: 'Zapisz' })).toBeDisabled();
    await fill(amount, '400');
    await click(form, 'Zapisz');
    const after = await dialog('Lokata 6-miesięczna');
    expect(
      await after.findByRole('button', { name: /^Edytuj: Wypłata/ }),
    ).toBeVisible();
    // 8400 valued and 400 taken out; paid in drops from 8000 to 7600.
    expect(after.getAllByText('8000,00 zł').length).toBeGreaterThan(0);
    expect(after.getAllByText('7600,00 zł').length).toBeGreaterThan(0);

    await click(after, /^Edytuj: Wypłata/);
    form = await dialog('Edytuj: wypłata');
    await fill(form.getByRole('textbox', { name: /Kwota wypłaty/ }), '900');
    await click(form, 'Zapisz');
    await click(
      await dialog('Lokata 6-miesięczna'),
      /^Edytuj: Wypłata .*900,00/,
    );
    await click(await dialog('Edytuj: wypłata'), 'Usuń operację');
    await click(await dialog(/Usunąć operację/), 'Usuń');

    expect(await screen.findByText('Usunięto operację.')).toBeVisible();
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: /^Edytuj: Wypłata/ }),
      ).not.toBeInTheDocument(),
    );
  });

  it('offers a retry when the first read fails', async () => {
    await open('section=income&wealth-fail=load');

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText('WEALTH_LOAD_FAILED')).toBeVisible();
    await click(within(alert), 'Spróbuj ponownie');

    expect(await screen.findByText('Jeszcze do wpływu')).toBeVisible();
  });

  it('says what is missing when there is nothing yet', async () => {
    await open('section=income&wealth-data=empty');
    expect(await screen.findByText('Nie masz jeszcze wpływów')).toBeVisible();
    expect(screen.getByText('Brak stałych wpływów')).toBeVisible();

    await userEvent.click(screen.getByRole('tab', { name: 'Inwestycje' }));
    expect(await screen.findByText('Portfel jest pusty')).toBeVisible();
  });

  it('names the period when it filters everything out', async () => {
    await open('section=income&month=2020-01');
    expect(
      await screen.findByText('Brak wpływów w okresie: styczeń 2020.'),
    ).toBeVisible();

    await userEvent.click(screen.getByRole('tab', { name: 'Inwestycje' }));
    expect(
      await screen.findByText('Brak pozycji w okresie: styczeń 2020.'),
    ).toBeVisible();
  });

  it('offers only the period in the filters of a section', async () => {
    await open('section=income&month=2020-01');
    await region('Wpływy');
    expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName(
      'Finanse styczeń 2020',
    );

    await click(screen, 'Filtry');

    const panel = within(await screen.findByRole('dialog', { name: 'Filtry' }));
    expect(panel.getByRole('group', { name: 'Okres filtrów' })).toBeVisible();
    expect(panel.queryByRole('searchbox')).toBeNull();
    expect(panel.queryByRole('button', { name: /Wyczyść/ })).toBeNull();
  });

  it('keeps the data and shows a loading banner on a period change', async () => {
    await open('section=income', { delay: 200 });
    await region('Wpływy');

    await click(screen, 'Filtry');
    await click(screen, /^Poprzedni/);

    expect(screen.getByText('Ładowanie danych')).toBeInTheDocument();
    await click(screen, 'Gotowe');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByRole('region', { name: 'Wpływy' })).toBeVisible();
  });
});
