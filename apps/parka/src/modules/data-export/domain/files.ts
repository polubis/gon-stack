import { toCsv } from '@/shared/csv/csv';
import { toRows } from '@/shared/expense-export/rows';
import type { Category, Expense, ExportFile } from './models';

export const toCsvFile = (
  expenses: Expense[],
  categories: Category[],
): ExportFile => ({
  name: 'parka-dane.csv',
  type: 'text/csv;charset=utf-8',
  content: toCsv(toRows(expenses, categories)),
});
