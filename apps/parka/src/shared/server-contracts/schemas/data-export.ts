import z from 'zod';
import { isTimeZone } from '@/shared/date/date';
import { errorOut } from './general';

/** Most expenses one PDF holds; keeps the Worker within its CPU and memory. */
export const PDF_MAX_EXPENSES = 5000;

export const exportExpensesPdfSchema = () =>
  z.object({
    in: z.object({
      /** Zone the dates are printed in. */
      tz: z.string().refine(isTimeZone, 'Unknown time zone'),
    }),
    out: z.union([
      z.object({
        code: z.literal(200),
        file: z.object({
          name: z.string(),
          type: z.literal('application/pdf'),
          body: z.instanceof(Uint8Array),
        }),
      }),
      errorOut(),
    ]),
  });
