import { ERROR_CODES } from '../configuration/constraints';
import type { Change, Investment, WealthData } from './models';

/** Replaces the item of the same id in place, else appends it. */
const upsert = <T extends { id: string }>(items: T[], item: T): T[] =>
  items.some((i) => i.id === item.id)
    ? items.map((i) => (i.id === item.id ? item : i))
    : [...items, item];

const without = <T extends { id: string }>(items: T[], id: string): T[] =>
  items.filter((i) => i.id !== id);

const onInvestment = (
  data: WealthData,
  id: string,
  edit: (investment: Investment) => Investment,
): WealthData => ({
  ...data,
  investments: data.investments.map((i) => (i.id === id ? edit(i) : i)),
});

/** The data after a write; the optimistic view and the mock server share it. */
export const applyChange = (data: WealthData, change: Change): WealthData => {
  switch (change.type) {
    case 'save-income':
      return { ...data, incomes: upsert(data.incomes, change.income) };
    case 'delete-income':
      return { ...data, incomes: without(data.incomes, change.id) };
    case 'save-source':
      return { ...data, sources: upsert(data.sources, change.source) };
    case 'delete-source':
      // What already came stays, as one-off income.
      return {
        ...data,
        sources: without(data.sources, change.id),
        incomes: data.incomes.map((i) =>
          i.sourceId === change.id ? { ...i, sourceId: null } : i,
        ),
      };
    case 'save-investment': {
      const known = data.investments.find((i) => i.id === change.investment.id);
      return {
        ...data,
        investments: upsert(data.investments, {
          ...change.investment,
          operations: known?.operations ?? change.investment.operations,
        }),
      };
    }
    case 'delete-investment':
      return { ...data, investments: without(data.investments, change.id) };
    case 'save-operation':
      return onInvestment(data, change.investmentId, (i) => ({
        ...i,
        operations: upsert(i.operations, change.operation),
      }));
    case 'delete-operation':
      return onInvestment(data, change.investmentId, (i) => ({
        ...i,
        operations: without(i.operations, change.operationId),
      }));
    default: {
      const never: never = change;
      return never;
    }
  }
};

type Wording = { success: string; failure: string; code: string };

const saved = (isNew: boolean, added: string): string =>
  isNew ? added : 'Zapisano zmiany.';

/** What the toasts say about a write. */
export const wordingOf = (change: Change): Wording => {
  switch (change.type) {
    case 'save-income':
      return {
        success: saved(change.isNew, 'Dodano przychód.'),
        failure: 'Nie udało się zapisać przychodu',
        code: ERROR_CODES.incomeSave,
      };
    case 'delete-income':
      return {
        success: 'Usunięto przychód.',
        failure: 'Nie udało się usunąć przychodu',
        code: ERROR_CODES.incomeDelete,
      };
    case 'save-source':
      return {
        success: saved(change.isNew, 'Dodano źródło przychodów.'),
        failure: 'Nie udało się zapisać źródła',
        code: ERROR_CODES.sourceSave,
      };
    case 'delete-source':
      return {
        success: 'Usunięto źródło przychodów.',
        failure: 'Nie udało się usunąć źródła',
        code: ERROR_CODES.sourceDelete,
      };
    case 'save-investment':
      return {
        success: saved(change.isNew, 'Dodano inwestycję.'),
        failure: 'Nie udało się zapisać inwestycji',
        code: ERROR_CODES.investmentSave,
      };
    case 'delete-investment':
      return {
        success: 'Usunięto inwestycję.',
        failure: 'Nie udało się usunąć inwestycji',
        code: ERROR_CODES.investmentDelete,
      };
    case 'save-operation':
      return {
        success: saved(
          change.isNew,
          change.operation.type === 'valuation'
            ? 'Zaktualizowano wycenę.'
            : change.operation.type === 'contribution'
              ? 'Dodano dopłatę.'
              : 'Dodano wypłatę.',
        ),
        failure: 'Nie udało się zapisać operacji',
        code: ERROR_CODES.operationSave,
      };
    case 'delete-operation':
      return {
        success: 'Usunięto operację.',
        failure: 'Nie udało się usunąć operacji',
        code: ERROR_CODES.operationDelete,
      };
    default: {
      const never: never = change;
      return never;
    }
  }
};
