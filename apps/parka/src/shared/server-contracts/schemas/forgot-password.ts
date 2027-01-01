import z from 'zod';
import { errorOut } from './general';

export const schema = () =>
  z.object({
    in: z.object({ email: z.string().trim().toLowerCase().pipe(z.email()) }),
    out: z.union([
      z.object({
        code: z.literal(200),
        ok: z.literal(true),
      }),
      errorOut(),
    ]),
  });

export type Schema = z.infer<ReturnType<typeof schema>>;
