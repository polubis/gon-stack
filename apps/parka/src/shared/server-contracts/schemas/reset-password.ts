import z from 'zod';
import { errorOut } from './general';

export const schema = () =>
  z.object({
    in: z.object({
      tokenHash: z.string().min(1).max(200),
      password: z.string().min(6).max(72),
    }),
    out: z.union([
      z.object({
        code: z.literal(200),
        ok: z.literal(true),
      }),
      errorOut(),
    ]),
  });

export type Schema = z.infer<ReturnType<typeof schema>>;
