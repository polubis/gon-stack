import type { z } from 'zod';
import type { listExpensesSchema } from '@schemas/expenses';
import type { listCategoriesSchema } from '@schemas/categories';
import { API_ROUTER } from '@/shared/router/routes';
import type { Category, Expense, ExportFile } from '../domain/models';
import { toCategory, toExpense } from './mappers';

type ListExpensesOut = z.infer<ReturnType<typeof listExpensesSchema>>['out'];
type ListCategoriesOut = z.infer<
  ReturnType<typeof listCategoriesSchema>
>['out'];

/** Nothing else in this module fetches. */
export const fetchExpenses = async (
  signal: AbortSignal,
): Promise<Expense[]> => {
  const response = await fetch(API_ROUTER.expenses(), {
    headers: { Accept: 'application/json' },
    signal,
  });
  const json = (await response.json()) as ListExpensesOut;
  if (json.code !== 200) throw new Error(json.message);
  return json.data.map(toExpense);
};

export const fetchCategories = async (
  signal: AbortSignal,
): Promise<Category[]> => {
  const response = await fetch(API_ROUTER.categories(), {
    headers: { Accept: 'application/json' },
    signal,
  });
  const json = (await response.json()) as ListCategoriesOut;
  if (json.code !== 200) throw new Error(json.message);
  return json.data.map(toCategory);
};

/** The server renders the whole PDF; the browser only saves it. */
export const fetchPdfFile = async (
  signal: AbortSignal,
): Promise<ExportFile> => {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const response = await fetch(API_ROUTER.exportPdf({ tz }), { signal });
  const type = response.headers.get('content-type') ?? '';

  if (response.ok && type.startsWith('application/pdf')) {
    return {
      name: 'parka-dane.pdf',
      type: 'application/pdf',
      content: await response.blob(),
    };
  }

  // A Worker that ran out of resources answers with a page, not with JSON.
  const json = (await response.json().catch(() => null)) as {
    code?: number;
    message?: string;
  } | null;
  if (json?.code === 400) throw new Error(TOO_LARGE);
  throw new Error(json?.message ?? '');
};

const TOO_LARGE =
  'Za dużo wydatków na jeden plik PDF. Pobierz dane w formacie CSV.';
