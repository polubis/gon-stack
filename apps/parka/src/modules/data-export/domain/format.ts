const EXPENSE_FORMS = new Intl.PluralRules('pl');

/** `1 wydatek`, `2 wydatki`, `5 wydatków`, `22 wydatki`. */
export const expenseCount = (count: number): string => {
  const rule = EXPENSE_FORMS.select(count);
  const form =
    rule === 'one' ? 'wydatek' : rule === 'few' ? 'wydatki' : 'wydatków';
  return `${count} ${form}`;
};
