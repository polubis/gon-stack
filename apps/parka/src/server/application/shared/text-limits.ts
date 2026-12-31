import { PRODUCT_NAME_MAX_LENGTH } from '@/shared/expense-form/configuration/constraints';
import { SUGGESTION_MAX_LENGTH } from '@/shared/form-memory/configuration/constraints';
import { BadRequest } from '../core/error-handling';

/** Longest free text of expenses and recurring rules: what the forms accept. */
const LIMITS = {
  merchant: SUGGESTION_MAX_LENGTH,
  name: SUGGESTION_MAX_LENGTH,
  paymentMethod: SUGGESTION_MAX_LENGTH,
  productName: PRODUCT_NAME_MAX_LENGTH,
};

type Field = keyof typeof LIMITS;
type Texts = Partial<Record<Field, string[]>>;

/**
 * Refuses a text over its limit unless it is already stored: a row saved before
 * the limit existed comes back with every edit (trimmed by the forms), so only a
 * changed text has to fit. `loadStored` runs only when something is too long.
 */
export const assertTextsFit = async (
  texts: Texts,
  loadStored: () => Promise<Texts> = async () => ({}),
): Promise<void> => {
  const long = (Object.keys(texts) as Field[]).flatMap((field) =>
    texts[field]!.filter((value) => value.length > LIMITS[field]).map(
      (value) => ({ field, value }),
    ),
  );
  if (long.length === 0) return;

  const stored = await loadStored();
  const refused = long.find(
    ({ field, value }) =>
      !stored[field]?.some((old) => old === value || old.trim() === value),
  );
  if (refused)
    throw new BadRequest(
      undefined,
      `${refused.field} is longer than ${LIMITS[refused.field]} characters`,
    );
};
