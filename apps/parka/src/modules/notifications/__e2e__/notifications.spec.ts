import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { API_ROUTER, APP_ROUTER } from '@/shared/router/routes';

const AT = new Date().toISOString();
const PAGE = 20;
const TOTAL = 45;

const expense = (merchant: string, amount: number) => ({
  merchant,
  amount,
  date: AT,
  category: 'Spożywcze',
  paymentMethod: 'Karta',
  isBill: false,
});

/** Newest first; every third one is an edit so a diff is always on screen. */
const notification = (i: number) =>
  i % 3 === 0
    ? {
        id: `n-${i}`,
        kind: 'expense-updated',
        title: 'Zmieniono wydatek',
        body: `Lidl ${i}`,
        createdAt: AT,
        read: false,
        payload: {
          before: expense('Biedronka', 45.2),
          after: expense(`Lidl ${i}`, 50),
        },
      }
    : {
        id: `n-${i}`,
        kind: 'category-created',
        title: 'Dodano kategorię',
        body: `Kawa ${i}`,
        createdAt: AT,
        read: false,
        payload: {
          category: { name: `Kawa ${i}`, icon: 'coffee', color: '#aabbcc' },
        },
      };

const json = (body: unknown) => ({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify(body),
});

/** `held`: the list answers only once it resolves. */
type Options = { total: number; held?: Promise<void> };

/** In-memory paginated notifications API: list by cursor, mark one, mark all, delete. */
const installBackend = async (
  page: Page,
  { total, held }: Options,
): Promise<{ pages: () => number }> => {
  const state = Array.from({ length: total }, (_, i) => notification(i));
  let served = 0;
  await page.route(`**${API_ROUTER.notifications()}**`, async (route) => {
    const url = new URL(route.request().url());
    if (route.request().method() === 'GET') {
      served += 1;
      const from = Number(url.searchParams.get('cursor') ?? 0);
      const items = state.slice(from, from + PAGE);
      const next = from + PAGE < state.length ? String(from + PAGE) : null;
      await held;
      return route.fulfill(
        json({
          code: 200,
          data: items,
          nextCursor: next,
          unread: state.filter((n) => !n.read).length,
        }),
      );
    }
    if (route.request().method() === 'DELETE') {
      const { ids } = route.request().postDataJSON() as { ids: string[] };
      const gone = new Set(ids);
      state.splice(0, state.length, ...state.filter((n) => !gone.has(n.id)));
    } else if (url.pathname === API_ROUTER.notificationsReadAll()) {
      state.forEach((n) => (n.read = true));
    } else {
      const id = url.pathname.split('/').filter(Boolean).at(-1);
      state.forEach((n) => {
        if (n.id === id) n.read = true;
      });
    }
    return route.fulfill(json({ code: 200, ok: true }));
  });
  return { pages: () => served };
};

const rows = (getByE2ePrefix: Ctx['getByE2ePrefix']) =>
  getByE2ePrefix('notifications:row:');

const open = async (page: Page, options: Options): Promise<void> => {
  await signInAsTestUser(page);
  await installBackend(page, options);
  await page.goto(APP_ROUTER.notifications());
  // A held list keeps the network busy until the test lets it answer.
  if (options.held) return;
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(200);
};

/** Lets the held list answer; set by the step that opens a loading view. */
let release = () => {};

const commands = {
  'i open the notifications': async ({ page }) => {
    await open(page, { total: TOTAL });
  },
  'i open the notifications while they load': async ({ page }) => {
    const held = new Promise<void>((resolve) => (release = resolve));
    await open(page, { total: TOTAL, held });
  },
  'the list arrives': async () => release(),
  'i open the notifications of a fresh account': async ({ page }) => {
    await open(page, { total: 0 });
  },
  'a placeholder shaped like a notification card shows': async ({
    getByE2e,
  }) => {
    const skeleton = getByE2e('notifications:skeleton');
    await expect(skeleton).toBeVisible();
    await expect(
      getByE2e('notifications:skeleton-card', skeleton).first(),
    ).toBeVisible();
  },
  'the first page of 20 is listed': async ({ getByE2ePrefix }) => {
    await expect(rows(getByE2ePrefix)).toHaveCount(PAGE);
  },
  'i see 45 unread notifications': async ({ getByE2e }) => {
    await expect(getByE2e('notifications:unread-count')).toHaveText(
      '45 nieprzeczytanych',
    );
  },
  'i scroll to the end of the list': async ({ getByE2e }) => {
    await getByE2e('notifications:end')
      .or(getByE2e('notifications:sentinel'))
      .scrollIntoViewIfNeeded();
  },
  'the next pages load as i scroll down': async ({ page, getByE2ePrefix }) => {
    await expect
      .poll(
        async () => {
          await rows(getByE2ePrefix)
            .last()
            .scrollIntoViewIfNeeded()
            .catch(() => {});
          return rows(getByE2ePrefix).count();
        },
        { timeout: 15_000 },
      )
      .toBe(TOTAL);
    await page.waitForTimeout(300);
  },
  'the list ends with a closing line': async ({ getByE2e }) => {
    await expect(getByE2e('notifications:end')).toBeVisible();
  },
  'every notification appears once': async ({ getByE2ePrefix }) => {
    const ids = await getByE2ePrefix('notifications:row:').evaluateAll(
      (nodes) => nodes.map((n) => n.getAttribute('data-e2e')),
    );
    expect(new Set(ids).size).toBe(TOTAL);
  },
  'the edit shows "Biedronka" struck through and "Lidl 0" highlighted': async ({
    getByE2e,
  }) => {
    const diff = getByE2e('notifications:diff:n-0');
    await expect(
      getByE2e('notifications:diff-removed', diff).first(),
    ).toContainText('Biedronka');
    await expect(
      getByE2e('notifications:diff-added', diff).first(),
    ).toContainText('Lidl 0');
  },
  'i mark the first notification as read': async ({ getByE2e }) => {
    await getByE2e('notifications:mark-read:n-0').click();
  },
  'it stays in the list marked as read': async ({
    getByE2e,
    getByE2ePrefix,
  }) => {
    await expect(getByE2e('notifications:read:n-0')).toBeVisible();
    await expect(getByE2e('notifications:mark-read:n-0')).toHaveCount(0);
    await expect(rows(getByE2ePrefix)).toHaveCount(PAGE);
  },
  'i see 44 unread notifications': async ({ getByE2e }) => {
    await expect(getByE2e('notifications:unread-count')).toHaveText(
      '44 nieprzeczytanych',
    );
  },
  'i mark all loaded as read from the actions menu': async ({ getByE2e }) => {
    await getByE2e('notifications:select-toggle').click();
    await getByE2e('notifications:select-all').click();
    await getByE2e('notifications:actions-trigger').click();
    await getByE2e('notifications:mark-selected-read').click();
  },
  'the loaded ones are read and still listed': async ({
    getByE2e,
    getByE2ePrefix,
  }) => {
    await expect(getByE2e('notifications:unread-count')).toHaveText(
      `${45 - PAGE} nieprzeczytanych`,
    );
    await expect(rows(getByE2ePrefix)).toHaveCount(PAGE);
  },
  'i mark all as read from the header': async ({ getByE2e }) => {
    await getByE2e('notifications:mark-all-read').click();
  },
  'everything is read and still listed': async ({
    getByE2e,
    getByE2ePrefix,
  }) => {
    await expect(getByE2e('notifications:unread-count')).toHaveText(
      'Wszystko przeczytane',
    );
    await expect(getByE2e('notifications:mark-all-read')).toBeDisabled();
    await expect(rows(getByE2ePrefix)).toHaveCount(PAGE);
  },
  'i select two notifications': async ({ getByE2e }) => {
    await getByE2e('notifications:select-toggle').click();
    await getByE2e('notifications:select:n-0').check();
    await getByE2e('notifications:select:n-1').check();
  },
  'i start selecting and tick one notification': async ({ getByE2e }) => {
    await getByE2e('notifications:select-toggle').click();
    await getByE2e('notifications:select:n-0').check();
  },
  'the ticked row is highlighted and the others are not': async ({
    getByE2e,
  }) => {
    const shadow = (id: string) =>
      getByE2e(`notifications:row:${id}`).evaluate(
        (el) => getComputedStyle(el).boxShadow,
      );
    expect(await shadow('n-0')).toContain('rgb');
    expect(await shadow('n-1')).not.toBe(await shadow('n-0'));
  },
  'every selection control is at least 24 by 24 pixels': async ({
    getByE2e,
  }) => {
    const controls = [
      getByE2e('notifications:select:n-0'),
      getByE2e('notifications:select-all'),
      getByE2e('notifications:cancel-select'),
    ];
    for (const control of controls) {
      const box = await control.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(24);
      expect(box!.height).toBeGreaterThanOrEqual(24);
    }
  },
  'i delete the selected ones from the actions menu': async ({
    page,
    getByE2e,
  }) => {
    await getByE2e('notifications:actions-trigger').click();
    await expect(getByE2e('notifications:actions-menu')).toBeVisible();
    await getByE2e('notifications:delete-selected').click();
    expect(new URL(page.url()).searchParams.toString()).not.toBe('');
    await getByE2e('finance:delete-confirm').click();
  },
  'the two are gone and the rest stays': async ({
    getByE2e,
    getByE2ePrefix,
  }) => {
    await expect(getByE2e('notifications:row:n-0')).toHaveCount(0);
    await expect(getByE2e('notifications:row:n-1')).toHaveCount(0);
    await expect(rows(getByE2ePrefix)).toHaveCount(PAGE - 2);
  },
  'the screen says old notifications vanish after 30 days': async ({
    getByE2e,
  }) => {
    await expect(getByE2e('notifications:retention-note')).toContainText(
      '30 dni',
    );
  },
  'the empty state has an icon, a title, a description and an add expense action':
    async ({ getByE2e }) => {
      const empty = getByE2e('notifications:empty');
      await expect(getByE2e('ui:empty-icon', empty)).toBeVisible();
      await expect(getByE2e('ui:empty-title', empty)).toHaveText(
        'Brak powiadomień',
      );
      await expect(getByE2e('ui:empty-description', empty)).not.toBeEmpty();
      await expect(
        getByE2e('notifications:empty-new-expense', empty),
      ).toHaveAttribute('href', /\/app\/expenses\/new\//);
    },
} satisfies CommandRegistry<Ctx>;

test.describe('notifications', () => {
  test('a user sees placeholders, then pages load while scrolling down', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i open the notifications while they load'],
      ['a placeholder shaped like a notification card shows'],
      ['the list arrives'],
      ['the first page of 20 is listed'],
      ['i scroll to the end of the list'],
      ['the next pages load as i scroll down'],
      ['every notification appears once'],
      ['the list ends with a closing line'],
    );
  });

  test('a user reads what changed and marks one notification as read', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i open the notifications'],
      ['i see 45 unread notifications'],
      ['the edit shows "Biedronka" struck through and "Lidl 0" highlighted'],
      ['i mark the first notification as read'],
      ['it stays in the list marked as read'],
      ['i see 44 unread notifications'],
    );
  });

  test('a user selects notifications and marks them as read, they stay listed', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i open the notifications'],
      ['i mark all loaded as read from the actions menu'],
      ['the loaded ones are read and still listed'],
    );
  });

  test('a user marks all notifications as read from the header and they stay listed', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i open the notifications'],
      ['i mark all as read from the header'],
      ['everything is read and still listed'],
    );
  });

  test('a user selects notifications and deletes them after confirming', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i open the notifications'],
      ['the screen says old notifications vanish after 30 days'],
      ['i select two notifications'],
      ['i delete the selected ones from the actions menu'],
      ['the two are gone and the rest stays'],
    );
  });

  test('a user sees which notifications are ticked and can hit the controls', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i open the notifications'],
      ['i start selecting and tick one notification'],
      ['the ticked row is highlighted and the others are not'],
      ['every selection control is at least 24 by 24 pixels'],
    );
  });

  test('a fresh account sees an explained empty state', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the notifications of a fresh account'],
      [
        'the empty state has an icon, a title, a description and an add expense action',
      ],
    );
  });
});
