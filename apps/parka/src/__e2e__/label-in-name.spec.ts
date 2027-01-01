import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { installBackend } from '@/modules/finance/__e2e__/fake-backend';
import { todayDay } from '@/shared/period/period';
import { API_ROUTER, APP_ROUTER } from '@/shared/router/routes';
import { expectNoA11yViolations } from './axe';
import { signInAsTestUser } from './session';
import { test, type Ctx } from './test';

/**
 * WCAG 2.5.3: a control's name holds the text it shows. Scans the states the
 * other axe specs never reach: seeded rows, active filters, open add menu.
 */

const TODAY = todayDay();

/** Answers one exact endpoint, whatever its query. */
const stub = (page: Page, path: string, data: unknown) =>
  page.route(
    (url) => url.pathname === path.split('?')[0],
    (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ code: 200, data }),
      }),
  );

const CATEGORY = { id: 'cat-1', name: 'Praca', color: '#0f7a4f' };

const TIME = {
  categories: [{ ...CATEGORY, icon: 'briefcase' }],
  priorities: [{ id: 'p-1', name: 'Średni', value: 5 }],
  statuses: [],
  tasks: [
    {
      id: 't-1',
      key: null,
      title: 'Raport',
      description: null,
      categoryId: CATEGORY.id,
      priorityId: 'p-1',
      day: TODAY,
      at: '10:30',
      done: false,
      inProgress: false,
      statusId: null,
      device: null,
      recurringId: null,
      recurringInterval: null,
      occurrenceDate: null,
    },
  ],
  backlog: [
    {
      id: 'b-1',
      key: null,
      title: 'Dentysta',
      description: null,
      categoryId: CATEGORY.id,
      priorityId: 'p-1',
      device: null,
    },
  ],
  templates: [
    {
      id: 'tpl-1',
      title: 'Przegląd',
      description: '',
      categoryId: CATEGORY.id,
      priorityId: 'p-1',
      at: '09:30',
    },
  ],
};

const stamp = '2026-01-01T00:00:00.000Z';

const KNOWLEDGE = {
  categories: [{ ...CATEGORY, position: 0 }],
  catalogs: [
    {
      id: 'k-1',
      categoryId: CATEGORY.id,
      name: 'Angielski',
      description: '',
      position: 0,
    },
  ],
  tags: [],
  topics: [
    {
      id: 'tp-1',
      catalogId: 'k-1',
      title: 'Phrasal verbs',
      description: '',
      position: 0,
      studyDay: TODAY,
      inBacklog: false,
      tagIds: [],
      reelCount: 4,
      doneCount: 1,
      createdAt: stamp,
      updatedAt: stamp,
    },
  ],
  summary: {
    topics: 1,
    startedTopics: 1,
    doneTopics: 0,
    reels: 4,
    doneReels: 1,
  },
};

const SHARES = {
  shares: [
    {
      id: 's-1',
      slug: 'kurs',
      name: 'Kurs dla zespołu',
      hasPassword: true,
      expiresAt: null,
      maxViews: 5,
      viewCount: 2,
      createdAt: stamp,
      catalogIds: ['k-1'],
      topicIds: [],
      reelIds: [],
      reelTopics: {},
    },
  ],
};

const SHARED = {
  name: 'Kurs dla zespołu',
  expiresAt: null,
  remainingViews: null,
  catalogs: [
    {
      id: 'c-1',
      name: 'SQL',
      description: '',
      topics: [
        {
          id: 't-1',
          title: 'Joiny',
          description: 'Łączenie tabel',
          reels: [{ id: 'r-1', body: 'Joiny' }],
        },
      ],
    },
  ],
};

const openMenu = (page: Page) =>
  page
    .getByRole('button', { name: 'Dodaj', exact: true })
    .locator('visible=true')
    .first()
    .click();

const commands = {
  'i have rows in time and knowledge': async ({ page }) => {
    await signInAsTestUser(page);
    await stub(page, API_ROUTER.time({ to: '' }), TIME);
    await stub(page, '/api/time/moves/', { items: [] });
    await stub(page, API_ROUTER.knowledge(), KNOWLEDGE);
    await stub(page, API_ROUTER.knowledgeShares(), SHARES);
  },
  'i have expenses in finance': async ({ page }) => {
    await signInAsTestUser(page);
    await installBackend(page, {
      categories: [{ ...CATEGORY, icon: 'cart' }],
      expenses: [
        {
          id: 'e-1',
          merchant: 'Piekarnia',
          date: `${TODAY}T10:00:00.000Z`,
          amount: 20,
          categoryId: CATEGORY.id,
          paymentMethod: 'Karta',
          isBill: false,
          source: 'manual',
          items: [],
        },
      ],
      limits: [],
      recurring: [],
    });
  },

  'i open the dashboard': async ({ page }) => {
    await page.goto(APP_ROUTER.dashboard());
  },
  'the listed task and topic are named with their time and day': async ({
    page,
  }) => {
    await expect(
      page.getByRole('link', { name: /^Szczegóły zadania: Raport/ }),
    ).toHaveAccessibleName(/Raport\s+10:30$/);
    await expect(
      page.getByRole('link', { name: /^Rolki lekcji: Phrasal verbs/ }),
    ).toHaveAccessibleName(/Phrasal verbs\s+\S/);
  },

  'i open the finance': async ({ page }) => {
    await page.goto(APP_ROUTER.finance());
    await page.waitForLoadState('networkidle');
  },
  'i pick a category filter': async ({ getByE2e }) => {
    await getByE2e('finance:filters-open').click();
    await getByE2e('finance:filters-drawer')
      .getByRole('button', { name: CATEGORY.name })
      .click();
    await getByE2e('finance:filters-apply').click();
    await expect(getByE2e('finance:filters-drawer')).toBeHidden();
  },
  'the finance filters button is named with its count': async ({
    getByE2e,
  }) => {
    await expect(getByE2e('finance:filters-open')).toHaveAccessibleName(
      /^Filtry\s+1\s+\(aktywne\)$/,
    );
  },
  'i open the finance add menu': async ({ page }) => {
    await openMenu(page);
  },
  'the finance options are named with their shortcuts': async ({ page }) => {
    await expect(
      page.getByRole('menuitem', { name: /^Wydatek\s+N$/ }),
    ).toBeVisible();
  },

  'i open time with a category filter': async ({ page }) => {
    await page.goto(`${APP_ROUTER.time({ date: TODAY })}&cat=${CATEGORY.id}`);
  },
  'the time header buttons are named with their counts': async ({
    getByE2e,
  }) => {
    await expect(getByE2e('time:filters-open')).toHaveAccessibleName(
      /^Filtry\s+1\s+\(aktywne\)$/,
    );
    await expect(getByE2e('time:backlog-open')).toHaveAccessibleName(
      /^Backlog\s+1\s+\(liczba zadań\)$/,
    );
  },
  'i open the time add menu': async ({ getByE2e }) => {
    await getByE2e('time:add-trigger').click();
  },
  'the time options are named with their shortcuts': async ({ page }) => {
    await expect(
      page.getByRole('menuitem', { name: /^Zadanie\s+N$/ }),
    ).toBeVisible();
  },
  'i open the task templates': async ({ page }) => {
    await page.goto(`${APP_ROUTER.time({ date: TODAY })}&modal=templates`);
  },
  'the template row is named with its details': async ({ page }) => {
    await expect(
      page.getByRole('button', { name: /^Edytuj szablon\s+Przegląd/ }),
    ).toHaveAccessibleName(/Praca · 09:30$/);
  },
  'i open the year view': async ({ page }) => {
    await page.goto(APP_ROUTER.timeYear({ date: TODAY }));
  },
  'the month is named with its task count': async ({ getByE2e }) => {
    await expect(
      getByE2e(`time:year-open:${Number(TODAY.slice(5, 7)) - 1}`),
    ).toHaveAccessibleName(/^\S+\s+1 zadanie$/);
  },

  'i open the month view': async ({ page }) => {
    await page.goto(APP_ROUTER.timeMonth({ date: TODAY }));
  },
  'the day is named with the task titles it shows': async ({ getByE2e }) => {
    await expect(getByE2e(`time:month-open:${TODAY}`)).toHaveAccessibleName(
      /: pokaż 1 zadanie\s+Raport$/,
    );
  },

  'a shared link holds a lesson': async ({ page }) => {
    await stub(page, API_ROUTER.shareOpen(), SHARED);
    await stub(page, API_ROUTER.shareProgress(), {
      done: [],
      savedTo: 'device',
    });
    await stub(page, API_ROUTER.shareRating(), { ratings: {} });
  },
  'i open the shared link': async ({ page }) => {
    await page.goto('/share/kurs/');
  },
  'the lesson is named with all its row shows': async ({ getByE2e }) => {
    await expect(getByE2e('share-preview:open:t-1')).toHaveAccessibleName(
      /^Otwórz lekcję:\s+Joiny\s+Łączenie tabel\s+0\/1 rolek$/,
    );
  },

  'i open the knowledge': async ({ page }) => {
    await page.goto(APP_ROUTER.knowledge());
  },
  'the topic is named with its progress': async ({ getByE2e }) => {
    await expect(getByE2e('knowledge:topic-play:tp-1')).toHaveAccessibleName(
      /^Phrasal verbs\s+1\/4 rolek/,
    );
  },
  'i open the knowledge add menu': async ({ getByE2e }) => {
    await getByE2e('knowledge:add-trigger').click();
  },
  'the knowledge options are named with their shortcuts': async ({ page }) => {
    await expect(
      page.getByRole('menuitem', { name: /^Lekcja\s+N$/ }),
    ).toBeVisible();
  },
  'i pick the catalogs option': async ({ page }) => {
    await page.getByRole('menuitem', { name: 'Katalogi' }).click();
  },
  'the catalog row is named with its category': async ({ getByE2e }) => {
    await expect(getByE2e('knowledge:list-edit:k-1')).toHaveAccessibleName(
      /^Edytuj katalog:\s+Angielski\s+Praca$/,
    );
  },
  'i pick the shared links option': async ({ page }) => {
    await page.getByRole('menuitem', { name: 'Udostępnione' }).click();
  },
  'the shared link row is named with its details': async ({ getByE2e }) => {
    await expect(getByE2e('knowledge:share-edit:s-1')).toHaveAccessibleName(
      /^Edytuj link:\s+Kurs dla zespołu\s+\/share\/kurs\/\s+Hasło\s+2\/5 wejść$/,
    );
  },

  'the page has no a11y violations': async ({ page }) => {
    await expectNoA11yViolations(page);
  },
} satisfies CommandRegistry<Ctx>;

test.describe('label in name', () => {
  // Wide screen: the header buttons and shortcuts show their text.
  test.use({ viewport: { width: 1440, height: 900 } });

  test('dashboard rows', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have rows in time and knowledge'],
      ['i open the dashboard'],
      ['the listed task and topic are named with their time and day'],
      ['the page has no a11y violations'],
    );
  });

  test('finance active filters and add menu', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have expenses in finance'],
      ['i open the finance'],
      ['i pick a category filter'],
      ['the finance filters button is named with its count'],
      ['the page has no a11y violations'],
      ['i open the finance add menu'],
      ['the finance options are named with their shortcuts'],
      ['the page has no a11y violations'],
    );
  });

  test('time rows, active filters and add menu', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have rows in time and knowledge'],
      ['i open time with a category filter'],
      ['the time header buttons are named with their counts'],
      ['the page has no a11y violations'],
      ['i open the time add menu'],
      ['the time options are named with their shortcuts'],
      ['the page has no a11y violations'],
      ['i open the task templates'],
      ['the template row is named with its details'],
      ['the page has no a11y violations'],
      ['i open the year view'],
      ['the month is named with its task count'],
      ['the page has no a11y violations'],
      ['i open the month view'],
      ['the day is named with the task titles it shows'],
      ['the page has no a11y violations'],
    );
  });

  test('shared link lessons', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['a shared link holds a lesson'],
      ['i open the shared link'],
      ['the lesson is named with all its row shows'],
      ['the page has no a11y violations'],
    );
  });

  test('knowledge rows, lists and add menu', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have rows in time and knowledge'],
      ['i open the knowledge'],
      ['the topic is named with its progress'],
      ['the page has no a11y violations'],
      ['i open the knowledge add menu'],
      ['the knowledge options are named with their shortcuts'],
      ['the page has no a11y violations'],
      ['i pick the catalogs option'],
      ['the catalog row is named with its category'],
      ['the page has no a11y violations'],
      ['i open the knowledge'],
      ['i open the knowledge add menu'],
      ['i pick the shared links option'],
      ['the shared link row is named with its details'],
      ['the page has no a11y violations'],
    );
  });
});
