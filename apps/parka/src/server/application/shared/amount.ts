import { MIN_AMOUNT } from '@/shared/expense-form/configuration/constraints';
import { BadRequest } from '../core/error-handling';

/**
 * Refuses an amount of zero or less. A row already stored with 0 (`stored`) may
 * keep it, so old data can still be moved or renamed.
 */
export const assertPositiveAmount = (amount: number, stored?: number): void => {
  if (amount >= MIN_AMOUNT || (amount === 0 && stored === 0)) return;
  throw new BadRequest(undefined, 'Amount must be greater than 0');
};
