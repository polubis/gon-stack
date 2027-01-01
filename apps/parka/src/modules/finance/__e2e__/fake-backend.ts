import type { Page, Route } from '@playwright/test';
import { summarizeFinance } from '@/shared/finance-summary/summarize';
import {
  clampPeriod,
  resolvePeriod,
  shiftPeriod,
  todayDay,
  type PeriodKind,
} from '@/shared/period/period';
import {
  dueOccurrences,
  inScope,
  nextOccurrence,
  previousOccurrence,
  type RecurringRule,
  type RecurringScope,
} from '@/shared/recurring/occurrences';

type Row = { id: string };
type Expense = Row & {
  merchant?: string;
  paymentMethod?: string;
  isBill?: boolean;
  source?: string;
  device?: {
    id: string;
    name: string;
    type: string;
    avatar?: string | null;
    model?: string | null;
    os?: string | null;
    browser?: string | null;
    screen?: string | null;
    customName?: string | null;
    photo?: { variants: { size: number; url: string }[] } | null;
  } | null;
  items?: Item[];
  date: string;
  amount: number;
  categoryId: string | null;
  recurringId?: string | null;
  occurrenceDate?: string | null;
};
type Item = {
  id: string;
  name: string;
  unitPrice: number;
  quantity: number;
  discount: number;
  categoryId: string;
};
type Category = Row & { name: string; icon: string; color: string };
type Limit = Row & {
  scope: 'total' | 'category';
  amount: number;
  categoryId?: string;
  alertAt: number;
};
type Recurring = RecurringRule & { paymentMethod: string; items?: Item[] };

type Suggestion = {
  field: 'merchant' | 'paymentMethod';
  value: string;
  useCount: number;
  lastUsed: string | null;
};

type IncomeSource = Row & {
  name: string;
  kind: string;
  amount: number;
  dayOfMonth: number;
  startMonth: string;
  active: boolean;
};
type Income = Row & {
  name: string;
  kind: string;
  amount: number;
  date: string;
  sourceId: string | null;
};
type Operation =
  | { id: string; type: 'contribution'; date: string; amount: number }
  | { id: string; type: 'valuation'; date: string; value: number };
type Investment = Row & { name: string; kind: string; operations: Operation[] };

export type Seed = {
  categories: Category[];
  expenses: Expense[];
  limits: Limit[];
  recurring: Recurring[];
  /** Remembered shop / payment method values; none when omitted. */
  suggestions?: Suggestion[];
  /** Monthly income sources (wealth prototype); none when omitted. */
  incomeSources?: IncomeSource[];
  incomes?: Income[];
  investments?: Investment[];
  /** Every wealth read fails: shows its error screen. */
  wealthFails?: boolean;
};

export type Backend = {
  /** Number of API requests matching `method` and `path`. */
  count: (method: string, path: string) => number;
};

/** What the scan endpoint answers for any photo. */
/** Stands in for the stored WebP variants the server would link. */
const PROFILE_AVATAR_URL = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f97316"/><stop offset="1" stop-color="#7c3aed"/></linearGradient></defs><rect width="64" height="64" fill="url(#g)"/><circle cx="32" cy="26" r="11" fill="#fde68a"/><rect x="14" y="40" width="36" height="30" rx="16" fill="#fde68a"/></svg>',
)}`;

const SCANNED_RECEIPT = {
  merchant: 'Biedronka',
  date: new Date().toISOString(),
  amount: 42.5,
  paymentMethod: 'Karta',
  items: [
    {
      name: 'Chleb',
      unitPrice: 42.5,
      quantity: 1,
      discount: 0,
      category: { status: 'unknown', suggestion: 'Spożywcze' },
    },
  ],
};

const json = (route: Route, body: unknown) =>
  route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(body),
  });

const replace = <T extends Row>(list: T[], item: T): T[] =>
  list.map((x) => (x.id === item.id ? item : x));

const without = <T extends Row>(list: T[], id: string | undefined): T[] =>
  list.filter((x) => x.id !== id);

/**
 * In-memory stand-in for the API behind the finance. Writes change the
 * state and the finance summary is computed from that state with the real
 * server-side domain code, so a test proves the numbers the UI shows after a
 * change, not what a stub was told to say. Reads materialize due recurring
 * charges the way the real server does (same pure `dueOccurrences`).
 */
export const installBackend = async (
  page: Page,
  seed: Seed,
  fixedToday?: string,
): Promise<Backend> => {
  const state = structuredClone(seed);
  state.recurring = state.recurring.map((r) => ({ items: [], ...r }));
  const profiles = new Map<
    string,
    { avatar: string | null; customName: string | null }
  >();
  /** Stands in for the stored variants of a device photo, per device id. */
  const devicePhotos = new Map<
    string,
    { variants: { size: number; url: string }[] }
  >();
  let profileAvatar: { variants: { size: number; url: string }[] } | null =
    null;
  let suggestions: Suggestion[] = state.suggestions ?? [];
  const todayOf = (timeZone?: string): string =>
    fixedToday ?? todayDay(timeZone);
  const requests: { method: string; path: string }[] = [];

  /** Turns due occurrences into expenses, once each, like the server does. */
  const materialize = (timeZone?: string) => {
    const today = todayOf(timeZone);
    for (const rule of state.recurring) {
      const due = dueOccurrences(rule, today);
      for (const day of due) {
        const exists = state.expenses.some(
          (e) => e.recurringId === rule.id && e.occurrenceDate === day,
        );
        if (!exists)
          state.expenses.push({
            id: `${rule.id}:${day}`,
            merchant: rule.name,
            date: `${day}T12:00:00.000Z`,
            amount: rule.cost,
            paymentMethod: rule.paymentMethod,
            isBill: true,
            source: 'manual',
            device: null,
            // Own copies, like the server: a later edit of the rule leaves them.
            items: (rule.items ?? []).map((it) => ({
              ...it,
              id: `${rule.id}:${day}:${it.id}`,
            })),
            categoryId: rule.categoryId,
            recurringId: rule.id,
            occurrenceDate: day,
          });
      }
      const newest = due.at(-1);
      if (newest) rule.lastMaterializedDate = newest;
    }
  };

  /**
   * What a delete of the `anchor` occurrence does to the rule, like the
   * server: the expenses it reaches go, the rule ends before it, after it, or
   * (for a payment not charged yet) is split around it.
   */
  const deleteFromSeries = (
    ruleId: string,
    anchor: string,
    scope: RecurringScope,
  ) => {
    state.expenses = state.expenses.filter(
      (e) =>
        !(
          e.recurringId === ruleId &&
          e.occurrenceDate &&
          inScope(scope, e.occurrenceDate, anchor)
        ),
    );
    const rule = state.recurring.find((r) => r.id === ruleId);
    if (!rule) return;
    const end = (endDate: string | null) => {
      state.recurring =
        endDate === null
          ? without(state.recurring, ruleId)
          : state.recurring.map((r) =>
              r.id === ruleId ? { ...r, endDate } : r,
            );
    };
    if (scope === 'all') return end(null);
    if (scope === 'following') return end(anchor);
    if (scope === 'thisAndFollowing')
      return end(previousOccurrence(rule, anchor));
    const upcoming =
      rule.lastMaterializedDate === null || anchor > rule.lastMaterializedDate;
    if (!upcoming) return;
    const next = nextOccurrence(rule, anchor);
    end(previousOccurrence(rule, anchor));
    if (next !== null)
      state.recurring.push({
        ...rule,
        id: crypto.randomUUID(),
        lastMaterializedDate: anchor,
      });
  };

  /** Writes what an edit of one occurrence shares into the others it reaches. */
  const editSeries = (
    ruleId: string,
    anchor: string,
    scope: RecurringScope,
    values: Pick<
      Expense,
      'merchant' | 'amount' | 'categoryId' | 'paymentMethod'
    >,
    keepId?: string,
  ) => {
    state.expenses = state.expenses.map((e) =>
      e.recurringId === ruleId &&
      e.id !== keepId &&
      e.occurrenceDate &&
      inScope(scope, e.occurrenceDate, anchor)
        ? { ...e, ...values }
        : e,
    );
  };

  const summary = (
    kind: PeriodKind,
    from: string,
    to?: string,
    timeZone?: string,
  ) => {
    const today = todayOf(timeZone);
    const period = clampPeriod(resolvePeriod(kind, from, to), today);
    const previous = shiftPeriod(period, -1);
    const total = state.limits.find((l) => l.scope === 'total');
    return {
      ...summarizeFinance({
        expenses: state.expenses,
        categories: state.categories,
        period,
        previous,
        today,
        monthlyLimit: total ? total.amount : null,
        timeZone,
      }),
      userName: 'Anna',
    };
  };

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const [, , collection, id] = url.pathname.split('/');
    requests.push({ method, path: url.pathname });

    if (collection === 'finance') {
      materialize(url.searchParams.get('tz') ?? undefined);
      return json(route, {
        code: 200,
        data: summary(
          (url.searchParams.get('kind') ?? 'month') as PeriodKind,
          url.searchParams.get('from') ?? todayOf(),
          url.searchParams.get('to') ?? undefined,
          url.searchParams.get('tz') ?? undefined,
        ),
      });
    }

    if (
      collection === 'income-sources' ||
      collection === 'incomes' ||
      collection === 'investments'
    ) {
      if (method === 'GET')
        return state.wealthFails
          ? json(route, { code: 500, message: 'Database unavailable' })
          : json(route, {
              code: 200,
              data:
                collection === 'incomes'
                  ? (state.incomes ?? [])
                  : collection === 'income-sources'
                    ? (state.incomeSources ?? [])
                    : (state.investments ?? []),
            });
      const body = request.postDataJSON();
      if (collection === 'incomes')
        state.incomes = [...(state.incomes ?? []), body];
      if (collection === 'income-sources')
        state.incomeSources = [...(state.incomeSources ?? []), body];
      if (collection === 'investments' && !id)
        state.investments = [...(state.investments ?? []), body];
      if (collection === 'investments' && id)
        state.investments = (state.investments ?? []).map((inv) =>
          inv.id === id
            ? { ...inv, operations: [...inv.operations, body] }
            : inv,
        );
      return json(route, { code: 201, data: body });
    }

    if (collection === 'receipts') {
      return json(route, { code: 200, data: SCANNED_RECEIPT });
    }

    if (collection === 'suggestions') {
      if (method === 'GET')
        return json(route, { code: 200, data: suggestions });
      if (method === 'DELETE' || method === 'PUT') {
        const edit = request.postDataJSON() as Suggestion & {
          newValue?: string;
        };
        const same = (x: Suggestion) =>
          x.field === edit.field &&
          x.value.toLowerCase() === edit.value.trim().toLowerCase();
        suggestions =
          method === 'DELETE'
            ? suggestions.filter((x) => !same(x))
            : suggestions.map((x) =>
                same(x) ? { ...x, value: edit.newValue ?? x.value } : x,
              );
        return json(route, { code: 200, ok: true });
      }
      const body = request.postDataJSON() as Suggestion;
      const key = body.value.trim().toLowerCase();
      const known = suggestions.find(
        (x) => x.field === body.field && x.value.toLowerCase() === key,
      );
      const next: Suggestion = {
        field: body.field,
        value: body.value,
        useCount: (known?.useCount ?? 0) + 1,
        lastUsed: new Date().toISOString(),
      };
      suggestions = [...suggestions.filter((x) => x !== known), next];
      return json(route, { code: 200, ok: true });
    }

    if (collection === 'device-photo' && method === 'POST') {
      const deviceId = /name="deviceId"\r\n\r\n([^\r]+)/.exec(
        request.postDataBuffer()?.toString('latin1') ?? '',
      )?.[1];
      if (!deviceId)
        return json(route, {
          code: 400,
          type: 'bad-request',
          message: 'No device',
        });
      const photo = {
        variants: [32, 64, 128, 256].map((size) => ({
          size,
          url: PROFILE_AVATAR_URL,
        })),
      };
      devicePhotos.set(deviceId, photo);
      return json(route, { code: 200, data: photo });
    }

    if (collection === 'avatar') {
      if (method === 'POST') {
        profileAvatar = {
          variants: [32, 64, 128, 256].map((size) => ({
            size,
            url: PROFILE_AVATAR_URL,
          })),
        };
      }
      return json(route, { code: 200, data: profileAvatar });
    }

    if (collection === 'settings') {
      if (method === 'PUT') {
        const body = request.postDataJSON() as {
          devices: {
            id: string;
            avatar: string | null;
            customName?: string | null;
          }[];
        };
        for (const d of body.devices)
          profiles.set(d.id, {
            avatar: d.avatar,
            customName: d.customName ?? null,
          });
        return json(route, { code: 200, data: body });
      }
      const devices = new Map<string, NonNullable<Expense['device']>>();
      for (const e of state.expenses)
        if (e.device && !devices.has(e.device.id))
          devices.set(e.device.id, {
            ...e.device,
            avatar: profiles.get(e.device.id)?.avatar ?? null,
            customName: profiles.get(e.device.id)?.customName ?? null,
            photo: devicePhotos.get(e.device.id) ?? null,
          });
      return json(route, {
        code: 200,
        data: {
          profile: { name: 'Anna' },
          notifications: {
            push: true,
            email: false,
            limitWarnings: true,
            receiptConfirmations: true,
            limitAlerts: true,
          },
          devices: [...devices.values()],
        },
      });
    }

    if (collection === 'notifications') {
      return json(route, { code: 200, data: [] });
    }

    if (method === 'GET') {
      if (collection === 'expenses' || collection === 'recurring')
        materialize(url.searchParams.get('tz') ?? undefined);
      const lists = {
        expenses: state.expenses,
        categories: state.categories,
        limits: state.limits,
        recurring: state.recurring,
      } as Record<string, Row[]>;
      if (!(collection in lists)) return route.fallback();
      if (collection === 'expenses')
        return json(route, {
          code: 200,
          data: state.expenses.map((e) =>
            e.device
              ? {
                  ...e,
                  device: {
                    ...e.device,
                    avatar: profiles.get(e.device.id)?.avatar ?? null,
                    customName: profiles.get(e.device.id)?.customName ?? null,
                    photo: devicePhotos.get(e.device.id) ?? null,
                  },
                }
              : e,
          ),
        });
      return json(route, { code: 200, data: lists[collection] });
    }

    if (method === 'DELETE') {
      const payload = (request.postDataJSON() ?? {}) as {
        scope?: RecurringScope;
        occurrenceDate?: string;
      };
      const scope = payload.scope ?? 'this';
      if (collection === 'expenses') {
        const opened = state.expenses.find((e) => e.id === id);
        if (opened?.recurringId && opened.occurrenceDate && scope !== 'this')
          deleteFromSeries(opened.recurringId, opened.occurrenceDate, scope);
        else state.expenses = without(state.expenses, id);
      }
      if (collection === 'limits') state.limits = without(state.limits, id);
      if (collection === 'recurring') {
        if (payload.occurrenceDate && id)
          deleteFromSeries(id, payload.occurrenceDate, scope);
        else {
          state.recurring = without(state.recurring, id);
          state.expenses = state.expenses.map((e) =>
            e.recurringId === id ? { ...e, recurringId: null } : e,
          );
        }
      }
      return json(route, { code: 200, ok: true });
    }

    const body = request.postDataJSON();
    const scope = (body?.scope ?? 'this') as RecurringScope;
    if (collection === 'expenses' && method !== 'POST') {
      const opened = state.expenses.find((e) => e.id === body.id);
      if (opened?.recurringId && opened.occurrenceDate && scope !== 'this') {
        const shared = {
          merchant: body.merchant,
          amount: body.amount,
          categoryId: body.categoryId,
          paymentMethod: body.paymentMethod,
        };
        editSeries(
          opened.recurringId,
          opened.occurrenceDate,
          scope,
          shared,
          body.id,
        );
        state.recurring = state.recurring.map((r) =>
          r.id === opened.recurringId
            ? {
                ...r,
                name: body.merchant,
                cost: body.amount,
                categoryId: body.categoryId,
                paymentMethod: body.paymentMethod,
              }
            : r,
        );
        if (scope === 'following')
          return json(route, { code: 200, data: opened });
      }
    }
    if (
      collection === 'recurring' &&
      method !== 'POST' &&
      typeof body.occurrenceDate === 'string'
    ) {
      const rule = state.recurring.find((r) => r.id === body.id);
      if (rule) {
        const anchor = body.occurrenceDate as string;
        const upcoming =
          rule.lastMaterializedDate === null ||
          anchor > rule.lastMaterializedDate;
        const edited = {
          name: body.name,
          cost: body.cost,
          interval: body.interval,
          startDate: body.startDate,
          endDate: body.endDate,
          paymentMethod: body.paymentMethod,
          categoryId: body.categoryId,
          items: body.items ?? [],
        };
        editSeries(rule.id, anchor, scope, {
          merchant: edited.name,
          amount: edited.cost,
          categoryId: edited.categoryId,
          paymentMethod: edited.paymentMethod,
        });
        const previous = previousOccurrence(rule, anchor);
        const next = nextOccurrence(rule, anchor);
        const split =
          upcoming &&
          (scope === 'this' ||
            scope === 'following' ||
            (scope === 'thisAndFollowing' && previous !== null));
        if (!split) {
          if (scope !== 'this' || !upcoming)
            state.recurring = state.recurring.map((r) =>
              r.id === rule.id ? { ...r, ...edited } : r,
            );
        } else {
          const before = scope === 'following' ? anchor : previous;
          state.recurring = state.recurring.flatMap((r) =>
            r.id !== rule.id
              ? [r]
              : before === null
                ? []
                : [{ ...r, endDate: before }],
          );
          if (scope === 'this')
            state.recurring.push({
              ...rule,
              ...edited,
              id: crypto.randomUUID(),
              startDate: anchor,
              endDate: anchor,
              lastMaterializedDate: null,
            });
          else
            state.recurring.push({
              ...rule,
              ...edited,
              id: crypto.randomUUID(),
              lastMaterializedDate: scope === 'following' ? anchor : previous,
            });
          if (scope === 'this' && next !== null)
            state.recurring.push({
              ...rule,
              id: crypto.randomUUID(),
              lastMaterializedDate: anchor,
            });
        }
        return json(route, { code: 200, data: body });
      }
    }
    const created = method === 'POST';
    if (collection === 'expenses')
      state.expenses = created
        ? [...state.expenses, body]
        : replace(state.expenses, body);
    if (collection === 'limits')
      state.limits = created
        ? [...state.limits, body]
        : replace(state.limits, body);
    if (collection === 'recurring')
      state.recurring = created
        ? [...state.recurring, { ...body, lastMaterializedDate: null }]
        : state.recurring.map((r) =>
            // Like the server: the mark is never taken from the request.
            r.id === body.id
              ? { ...body, lastMaterializedDate: r.lastMaterializedDate }
              : r,
          );
    return json(route, { code: created ? 201 : 200, data: body });
  });

  return {
    count: (method, path) =>
      requests.filter((r) => r.method === method && r.path === path).length,
  };
};
