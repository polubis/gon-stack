/** Sub-views of the finance; `expenses` is the landing one (no query param). */
export type FinanceSection = 'expenses' | 'income' | 'investments';

export const FINANCE_SECTIONS: readonly FinanceSection[] = [
  'expenses',
  'income',
  'investments',
];

export const SECTION_LABEL: Record<FinanceSection, string> = {
  expenses: 'Wydatki',
  income: 'Przychody',
  investments: 'Inwestycje',
};

/** `?section=` value; anything unknown (or none) lands on expenses. */
export const sectionFromQuery = (value: string | null): FinanceSection =>
  FINANCE_SECTIONS.find((s) => s === value) ?? 'expenses';

export const sectionToQuery = (section: FinanceSection): string | null =>
  section === 'expenses' ? null : section;
