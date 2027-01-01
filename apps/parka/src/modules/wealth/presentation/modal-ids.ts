import type {
  IncomeId,
  IncomeSourceId,
  InvestmentId,
  OperationId,
} from '../domain/models';

/** URL ids of the wealth modals (see `shared/router/modal-stack`). */
export const NEW_INCOME_MODAL = 'income-new';
export const NEW_INVESTMENT_MODAL = 'investment-new';
export const SOURCES_MODAL = 'income-sources';
export const NEW_SOURCE_MODAL = 'source-new';

export type OperationType = 'valuation' | 'contribution' | 'withdrawal';

/** Every wealth modal, as read from its URL id. */
export type WealthModal =
  | { kind: 'income-new' }
  | { kind: 'investment-new' }
  | { kind: 'sources' }
  | { kind: 'source-new' }
  | { kind: 'source'; id: IncomeSourceId }
  | { kind: 'source-delete'; id: IncomeSourceId }
  | { kind: 'receive'; id: IncomeSourceId; date: string }
  | { kind: 'income'; id: IncomeId }
  | { kind: 'income-delete'; id: IncomeId }
  | { kind: 'investment'; id: InvestmentId }
  | { kind: 'investment-edit'; id: InvestmentId }
  | { kind: 'investment-delete'; id: InvestmentId }
  | { kind: 'operation'; id: InvestmentId; type: OperationType }
  | { kind: 'operation-edit'; id: InvestmentId; operationId: OperationId }
  | { kind: 'operation-delete'; id: InvestmentId; operationId: OperationId };

/** `kind:part_part`; ids hold no `_`, and no part is ever empty. */
const modal = (kind: WealthModal['kind'], ...parts: string[]): string =>
  `${kind}:${parts.join('_')}`;

export const sourceModal = (id: IncomeSourceId) => modal('source', id);
export const sourceDeleteModal = (id: IncomeSourceId) =>
  modal('source-delete', id);
/** Income form pre-filled with an expected payment of `source` on `date`. */
export const receiveModal = (source: IncomeSourceId, date: string) =>
  modal('receive', source, date);
export const incomeModal = (id: IncomeId) => modal('income', id);
export const incomeDeleteModal = (id: IncomeId) => modal('income-delete', id);
export const investmentModal = (id: InvestmentId) => modal('investment', id);
export const investmentEditModal = (id: InvestmentId) =>
  modal('investment-edit', id);
export const investmentDeleteModal = (id: InvestmentId) =>
  modal('investment-delete', id);
/** Valuation, contribution or withdrawal form, stacked over the position. */
export const operationModal = (id: InvestmentId, type: OperationType) =>
  modal('operation', id, type);
export const operationEditModal = (id: InvestmentId, operation: OperationId) =>
  modal('operation-edit', id, operation);
export const operationDeleteModal = (
  id: InvestmentId,
  operation: OperationId,
) => modal('operation-delete', id, operation);

const PLAIN: Record<string, WealthModal> = {
  [NEW_INCOME_MODAL]: { kind: 'income-new' },
  [NEW_INVESTMENT_MODAL]: { kind: 'investment-new' },
  [SOURCES_MODAL]: { kind: 'sources' },
  [NEW_SOURCE_MODAL]: { kind: 'source-new' },
};

const isOperationType = (value: string): value is OperationType =>
  value === 'valuation' || value === 'contribution' || value === 'withdrawal';

/** `null` for modals of other modules and for broken links. */
export const parseModal = (id: string): WealthModal | null => {
  const plain = PLAIN[id];
  if (plain) return plain;
  const at = id.indexOf(':');
  const kind = id.slice(0, at);
  const [first, second] = id.slice(at + 1).split('_');
  if (at < 0 || !first) return null;
  switch (kind) {
    case 'source':
    case 'source-delete':
      return { kind, id: first as IncomeSourceId };
    case 'income':
    case 'income-delete':
      return { kind, id: first as IncomeId };
    case 'investment':
    case 'investment-edit':
    case 'investment-delete':
      return { kind, id: first as InvestmentId };
    case 'receive':
      return second
        ? { kind, id: first as IncomeSourceId, date: second }
        : null;
    case 'operation':
      return second && isOperationType(second)
        ? { kind, id: first as InvestmentId, type: second }
        : null;
    case 'operation-edit':
    case 'operation-delete':
      return second
        ? {
            kind,
            id: first as InvestmentId,
            operationId: second as OperationId,
          }
        : null;
    default:
      return null;
  }
};
