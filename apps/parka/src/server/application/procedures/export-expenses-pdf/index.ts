import {
  exportExpensesPdfSchema,
  PDF_MAX_EXPENSES,
} from '@schemas/data-export';
import type { PostgrestError } from '@supabase/supabase-js';
import { toRows } from '@/shared/expense-export/rows';

import { withZodSchema } from '../../adapter/zod';
import { privateProcedure } from '../../core/procedure';
import { BadRequest } from '../../core/error-handling';
import { renderExpensePdf } from '../../shared/expense-pdf';
import { fromSupabaseError } from '../../adapter/supabase';

export const exportExpensesPdf = privateProcedure({
  schema: withZodSchema({ schema: exportExpensesPdfSchema }),
})({
  handler: async ({ tz }, { db, user }) => {
    const [expenses, categories] = await Promise.all([
      readAll(
        (from, to) =>
          db
            .from('expenses')
            .select('date, merchant, category_id, amount, payment_method')
            .eq('user_id', user.id)
            .order('date', { ascending: false })
            .order('id')
            .range(from, to),
        // Trimmed page by page: stored text has no limit, Worker memory has.
        (e) => ({
          date: e.date,
          merchant: e.merchant.slice(0, TEXT_KEPT),
          categoryId: e.category_id,
          amount: Number(e.amount),
          paymentMethod: e.payment_method.slice(0, TEXT_KEPT),
        }),
        PDF_MAX_EXPENSES,
      ),
      readAll(
        (from, to) =>
          db
            .from('categories')
            .select('id, name')
            .eq('user_id', user.id)
            .order('id')
            .range(from, to),
        ({ id, name }) => ({ id, name: name.slice(0, TEXT_KEPT) }),
      ),
    ]);

    const rows = toRows(expenses, categories, tz);
    // In grosze: floats drift over thousands of additions.
    const grosze = expenses.reduce(
      (sum, e) => sum + Math.round(e.amount * 100),
      0,
    );

    return {
      code: 200 as const,
      file: {
        name: 'parka-dane.pdf',
        type: 'application/pdf' as const,
        body: await renderExpensePdf({
          rows,
          total: (grosze / 100).toFixed(2),
          generatedOn: new Intl.DateTimeFormat('pl-PL', {
            dateStyle: 'long',
            timeZone: tz,
          }).format(new Date()),
        }),
      },
    };
  },
});

/** PostgREST caps one answer (`max_rows`): page until nothing is left. */
const readAll = async <T, R>(
  page: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; error: PostgrestError | null }>,
  keep: (row: T) => R,
  limit = Number.POSITIVE_INFINITY,
): Promise<R[]> => {
  const all: R[] = [];
  for (;;) {
    const { data, error } = await page(all.length, all.length + PAGE - 1);
    if (error) throw fromSupabaseError(error);
    if (!data?.length) return all;
    all.push(...data.map(keep));
    if (all.length > limit) {
      throw new BadRequest(undefined, `Too many rows for a PDF (max ${limit})`);
    }
  }
};

const PAGE = 500;
/** Above what a PDF cell prints, so the ellipsis still shows a cut. */
const TEXT_KEPT = 1000;
