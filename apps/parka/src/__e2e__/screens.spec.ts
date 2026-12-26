import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from './test';
import { API_ROUTER, APP_ROUTER } from '@/shared/router/routes';
import {
  installBackend,
  type Seed,
} from '@/modules/finance/__e2e__/fake-backend';
import { expectNoA11yViolations } from './axe';
import { signInAsTestUser } from './session';
import type { E2eId } from './selectors';

type Screen = {
  path: string;
  root: E2eId;
  heading: RegExp;
  /** Text the screen shows only once its data has arrived. */
  loaded: string | RegExp;
};

const SCREENS: Screen[] = [
  {
    path: APP_ROUTER.home(),
    root: 'home:main',
    heading: /Parka/,
    loaded: /Parka/,
  },
  {
    path: APP_ROUTER.signIn(),
    root: 'auth:main',
    heading: /Witaj ponownie/,
    loaded: /Witaj ponownie/,
  },
  {
    path: APP_ROUTER.signUp(),
    root: 'auth:main',
    heading: /Załóż konto/,
    loaded: /Załóż konto/,
  },
  {
    path: APP_ROUTER.finance(),
    root: 'finance:main',
    heading: /Finanse/,
    loaded: 'Piekarnia',
  },
  {
    path: APP_ROUTER.finance(),
    root: 'finance:limits',
    heading: /Limity/,
    loaded: /500/,
  },
  {
    path: APP_ROUTER.newExpense(),
    root: 'expenses-management:modal',
    heading: /Nowy wydatek/,
    loaded: 'Spożywcze',
  },
  {
    path: APP_ROUTER.reports(),
    root: 'reports:main',
    heading: /Raport/,
    loaded: /40,00/,
  },
  {
    path: APP_ROUTER.notifications(),
    root: 'notifications:main',
    heading: /Powiadomienia/,
    loaded: 'Przypomnienie testowe',
  },
  {
    path: APP_ROUTER.settings(),
    root: 'settings:main',
    heading: /Ustawienia/,
    loaded: 'Telefon Anny',
  },
  {
    path: APP_ROUTER.categories(),
    root: 'categories:main',
    heading: /Kategorie/,
    loaded: 'Spożywcze',
  },
  {
    path: APP_ROUTER.privacy(),
    root: 'privacy:main',
    heading: /RODO \/ Prywatność/,
    loaded: /RODO \/ Prywatność/,
  },
  {
    path: APP_ROUTER.aiInfo(),
    root: 'ai-info:main',
    heading: /AI — jak to działa/,
    loaded: /AI — jak to działa/,
  },
  {
    path: APP_ROUTER.dataExport(),
    root: 'data-export:main',
    heading: /Eksport danych/,
    loaded: 'Eksportuj',
  },
  {
    path: APP_ROUTER.accessTokens(),
    root: 'access-tokens:main',
    heading: /Tokeny MCP/,
    loaded: 'Claude Desktop',
  },
];

const CATEGORY = {
  id: 'cat-1',
  name: 'Spożywcze',
  icon: 'cart',
  color: '#0f7a4f',
};

const seed = (): Seed => ({
  categories: [CATEGORY],
  expenses: [
    {
      id: 'e-1',
      merchant: 'Piekarnia',
      date: new Date().toISOString(),
      amount: 40,
      categoryId: CATEGORY.id,
      paymentMethod: 'Karta',
      isBill: false,
      source: 'manual',
      device: { id: 'd-1', name: 'Telefon Anny', type: 'mobile' },
      items: [],
    },
  ],
  limits: [{ id: 'l-1', scope: 'total', amount: 500, alertAt: 80 }],
  recurring: [],
});

const NOTIFICATIONS = {
  code: 200,
  data: [
    {
      id: 'n-1',
      title: 'Przypomnienie testowe',
      body: 'Treść powiadomienia',
      createdAt: new Date().toISOString(),
      read: false,
      kind: 'other',
      payload: null,
    },
  ],
  nextCursor: null,
  unread: 1,
};

const TOKENS = {
  code: 200,
  data: [
    {
      id: 't-1',
      name: 'Claude Desktop',
      hint: 'prk_',
      tail: 'a1b2',
      status: 'active',
      ttlDays: 30,
      expiresAt: new Date(Date.now() + 30 * 24 * 3_600_000).toISOString(),
      lastUsedAt: null,
      rotatedAt: null,
      createdAt: new Date().toISOString(),
    },
  ],
};

const commands = {
  'the screen has its data': async ({ page }: Ctx, screen: Screen) => {
    // Signed-out screens need no data, only the answer "nobody is signed in".
    if (!screen.path.startsWith(APP_ROUTER.finance())) return;
    await signInAsTestUser(page);
    await installBackend(page, seed());
    for (const [url, body] of [
      [API_ROUTER.notifications(), NOTIFICATIONS],
      [API_ROUTER.mcpTokens(), TOKENS],
    ] as const)
      await page.route(`**${url}**`, (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(body),
        }),
      );
  },
  'the loaded screen has no wcag violations': async (
    { page, getByE2e }: Ctx,
    screen: Screen,
  ) => {
    await page.goto(screen.path);
    const root = getByE2e(screen.root);
    await expect(root).toContainText(screen.heading);
    await expect(root).toContainText(screen.loaded);
    await expectNoA11yViolations(page);
  },
} satisfies CommandRegistry<Ctx>;

for (const screen of SCREENS) {
  test(`${screen.path} ${screen.root} renders and has no WCAG violations`, async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['the screen has its data', screen],
      ['the loaded screen has no wcag violations', screen],
    );
  });
}
