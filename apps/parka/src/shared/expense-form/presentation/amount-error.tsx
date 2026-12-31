import { AMOUNT_ERROR } from '../configuration/constraints';

const ID = 'expense-amount-error';

/** Ties the amount input to its error; nothing while valid, so the hint stays. */
export const amountErrorProps = (invalid: boolean) =>
  invalid ? { 'aria-invalid': true, 'aria-describedby': ID } : {};

export const AmountError = () => (
  <p
    id={ID}
    role="alert"
    data-e2e="expense-form:amount-error"
    className="-mt-2 text-sm text-danger"
  >
    {AMOUNT_ERROR}
  </p>
);
