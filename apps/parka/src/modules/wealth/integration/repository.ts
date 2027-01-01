import { z } from 'zod';
import type {
  Income,
  IncomeId,
  IncomeSource,
  IncomeSourceId,
  Investment,
  InvestmentId,
  Operation,
  OperationId,
  WealthData,
} from '../domain/models';

/**
 * Prototype boundary: these endpoints exist only in the e2e fake backend
 * (`finance/__e2e__/fake-backend.ts`), not in `src/pages/api` yet.
 */
const API = {
  sources: '/api/income-sources/',
  incomes: '/api/incomes/',
  investments: '/api/investments/',
  operations: (id: InvestmentId) => `/api/investments/${id}/operations/`,
} as const;

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const incomeKind = z.enum([
  'salary',
  'freelance',
  'rental',
  'benefit',
  'other',
]);

const sourceSchema = z.object({
  id: z.string().transform((v) => v as IncomeSourceId),
  name: z.string(),
  kind: incomeKind,
  amount: z.number(),
  dayOfMonth: z.number().int().min(1).max(28),
  startMonth: z.string().regex(/^\d{4}-\d{2}$/),
  active: z.boolean(),
});

const incomeSchema = z.object({
  id: z.string().transform((v) => v as IncomeId),
  name: z.string(),
  kind: incomeKind,
  amount: z.number(),
  date: day,
  sourceId: z
    .string()
    .nullable()
    .transform((v) => v as IncomeSourceId | null),
});

const opId = z.string().transform((v) => v as OperationId);

const operationSchema = z.discriminatedUnion('type', [
  z.object({
    id: opId,
    type: z.literal('contribution'),
    date: day,
    amount: z.number(),
  }),
  z.object({
    id: opId,
    type: z.literal('valuation'),
    date: day,
    value: z.number(),
  }),
]);

const investmentSchema = z.object({
  id: z.string().transform((v) => v as InvestmentId),
  name: z.string(),
  kind: z.enum(['etf', 'stocks', 'bonds', 'deposit', 'retirement', 'crypto']),
  operations: z.array(operationSchema),
});

const failure = z.object({ code: z.number(), message: z.string() });

const envelope = <T extends z.ZodType>(data: T) =>
  z.union([z.object({ code: z.literal(200), data }), failure]);

const created = <T extends z.ZodType>(data: T) =>
  z.union([z.object({ code: z.literal(201), data }), failure]);

const read = async <T extends z.ZodType>(
  url: string,
  schema: T,
  signal?: AbortSignal,
): Promise<z.output<T>> => {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal,
  });
  const json = envelope(schema).parse(await response.json());
  if (json.code !== 200)
    throw new Error((json as z.infer<typeof failure>).message);
  return (json as { data: z.output<T> }).data;
};

const write = async <T extends z.ZodType>(
  url: string,
  body: unknown,
  schema: T,
): Promise<z.output<T>> => {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = created(schema).parse(await response.json());
  if (json.code !== 201)
    throw new Error((json as z.infer<typeof failure>).message);
  return (json as { data: z.output<T> }).data;
};

export const fetchWealth = async (
  signal?: AbortSignal,
): Promise<WealthData> => {
  const [sources, incomes, investments] = await Promise.all([
    read(API.sources, z.array(sourceSchema), signal),
    read(API.incomes, z.array(incomeSchema), signal),
    read(API.investments, z.array(investmentSchema), signal),
  ]);
  return { sources, incomes, investments };
};

export const postIncomeSource = (source: IncomeSource): Promise<IncomeSource> =>
  write(API.sources, source, sourceSchema);

export const postIncome = (income: Income): Promise<Income> =>
  write(API.incomes, income, incomeSchema);

export const postInvestment = (investment: Investment): Promise<Investment> =>
  write(API.investments, investment, investmentSchema);

export const postOperation = (
  investmentId: InvestmentId,
  operation: Operation,
): Promise<Operation> =>
  write(API.operations(investmentId), operation, operationSchema);
