import type { IncomeSourceId, InvestmentId } from '../domain/models';

/** URL ids of the wealth modals (see `shared/router/modal-stack`). */
export const NEW_INCOME_MODAL = 'income-new';
export const NEW_INVESTMENT_MODAL = 'investment-new';

const RECEIVE_PREFIX = 'income-receive:';
const INVESTMENT_PREFIX = 'investment:';
const OPERATION_PREFIX = 'operation:';

export type OperationType = 'valuation' | 'contribution';

/** Income form pre-filled with an expected payment of `source` on `date`. */
export const receiveModal = (source: IncomeSourceId, date: string): string =>
  `${RECEIVE_PREFIX}${source}_${date}`;

export const receiveOfModal = (
  modal: string,
): { sourceId: IncomeSourceId; date: string } | null => {
  if (!modal.startsWith(RECEIVE_PREFIX)) return null;
  const [sourceId, date] = modal.slice(RECEIVE_PREFIX.length).split('_');
  return sourceId && date
    ? { sourceId: sourceId as IncomeSourceId, date }
    : null;
};

export const investmentModal = (id: InvestmentId): string =>
  `${INVESTMENT_PREFIX}${id}`;

export const investmentOfModal = (modal: string): InvestmentId | null =>
  modal.startsWith(INVESTMENT_PREFIX)
    ? (modal.slice(INVESTMENT_PREFIX.length) as InvestmentId)
    : null;

/** Valuation or contribution form, stacked over the position. */
export const operationModal = (id: InvestmentId, type: OperationType): string =>
  `${OPERATION_PREFIX}${type}_${id}`;

export const operationOfModal = (
  modal: string,
): { id: InvestmentId; type: OperationType } | null => {
  if (!modal.startsWith(OPERATION_PREFIX)) return null;
  const rest = modal.slice(OPERATION_PREFIX.length);
  const at = rest.indexOf('_');
  const type = rest.slice(0, at);
  const id = rest.slice(at + 1);
  return (type === 'valuation' || type === 'contribution') && id
    ? { id: id as InvestmentId, type }
    : null;
};
