import { countLabel } from '@/shared/i18n/plural';

/** `1 wydatek`, `2 wydatki`, `5 wydatków`, `22 wydatki`. */
export const expenseCount = (count: number): string =>
  countLabel(count, ['wydatek', 'wydatki', 'wydatków']);
