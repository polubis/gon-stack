import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { installBackend } from '@/modules/finance/__e2e__/fake-backend';
import { APP_ROUTER } from '@/shared/router/routes';

type Geometry = {
  columnHeight: number;
  scrollHeight: number;
  scrollTop: number;
  navHeight: number;
  /** Space between the bottom of the add button and the top of the nav. */
  buttonToNav: number;
  /** Space between the bottom of the add button and the screen bottom. */
  buttonToScreen: number;
};

/** Distance the add button had from the nav before the nav stopped moving the layout. */
const REST_BUTTON_TO_NAV = 20;
const VIEWPORT = { width: 390, height: 844 };

let resting: Geometry;

const geometry = (page: Page): Promise<Geometry> =>
  page.evaluate(() => {
    const nav = [...document.querySelectorAll('nav')].find(
      (n) => n.offsetParent !== null,
    )!;
    let slot = nav as Element;
    while (
      slot.parentElement &&
      ![...slot.parentElement.children].some(
        (c) => c !== slot && getComputedStyle(c).overflowY === 'auto',
      )
    )
      slot = slot.parentElement;
    const column = [...slot.parentElement!.children].find(
      (c) => getComputedStyle(c).overflowY === 'auto',
    )!;
    const button = document
      .querySelector('[data-e2e="finance:expense-fab"]')!
      .getBoundingClientRect();
    return {
      columnHeight: column.getBoundingClientRect().height,
      scrollHeight: column.scrollHeight,
      scrollTop: column.scrollTop,
      navHeight: (slot as HTMLElement).offsetHeight,
      buttonToNav: nav.getBoundingClientRect().top - button.bottom,
      buttonToScreen: window.innerHeight - button.bottom,
    };
  });

/** Bottom fade of the page scroll area, the sibling right before the fab layer. */
const fadeOf = (page: Page): Promise<string> =>
  page.evaluate(
    () =>
      getComputedStyle(
        document.getElementById('fab-layer')!.previousElementSibling!,
      ).maskImage,
  );

const NO_FROST = {
  backgroundColor: 'rgba(0, 0, 0, 0)',
  backdropFilter: 'none',
  boxShadow: 'none',
};

/** Frosted look of the bottom nav: fill, blur and shadow. */
const frostOf = (page: Page) =>
  page.evaluate(() => {
    const nav = [
      ...document.querySelectorAll<HTMLElement>(
        '[aria-label="Nawigacja główna"]',
      ),
    ].find((n) => n.closest('[data-overlay-hidden]'))!;
    const { backgroundColor, backdropFilter, boxShadow } =
      getComputedStyle(nav);
    return { backgroundColor, backdropFilter, boxShadow };
  });

/**
 * While the menu is open the scroll column grows over the empty nav space and
 * pads its content by the same amount, so what stays put is the overflow
 * (scrollable distance), the scroll position and the nav slot.
 */
const layoutOf = ({
  columnHeight,
  scrollHeight,
  scrollTop,
  navHeight,
}: Geometry) => ({
  overflow: scrollHeight - columnHeight,
  scrollTop,
  navHeight,
});

/**
 * Gradients painted inside the bottom nav slot, on elements or on their
 * `::before`/`::after`, that a user can see (not hidden, not transparent).
 */
const navGradients = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const slot = [...document.querySelectorAll('[data-overlay-hidden]')].find(
      (n) => n.querySelector('[aria-label="Nawigacja główna"]'),
    )!;
    const seen = (el: Element) => {
      for (
        let n: Element | null = el;
        n && n !== slot.parentElement;
        n = n.parentElement
      ) {
        const { opacity, visibility } = getComputedStyle(n);
        if (opacity === '0' || visibility === 'hidden') return false;
      }
      return true;
    };
    const found: string[] = [];
    for (const el of [slot, ...slot.querySelectorAll('*')])
      for (const pseudo of [null, '::before', '::after'] as const) {
        const { backgroundImage, maskImage } = getComputedStyle(el, pseudo);
        const image = [backgroundImage, maskImage].find(
          (i) => i && i !== 'none',
        );
        if (image && seen(el))
          found.push(`${el.tagName}${pseudo ?? ''}: ${image}`);
      }
    return found;
  });

/** The page column reaches the bottom of the screen. */
const columnBottom = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const fabLayer = document.getElementById('fab-layer')!;
    return Math.round(
      fabLayer.previousElementSibling!.getBoundingClientRect().bottom,
    );
  });

const commands = {
  'i open the finance': async ({ page, getByE2e }) => {
    await signInAsTestUser(page);
    await installBackend(page, {
      categories: [],
      expenses: [],
      limits: [],
      recurring: [],
    });
    await page.goto(APP_ROUTER.finance());
    await page.waitForLoadState('networkidle');
    await expect(getByE2e('finance:expense-fab')).toBeVisible();
    await page.waitForTimeout(500);
    resting = await geometry(page);
  },
  'i open the add menu': async ({ getByE2e }) => {
    await getByE2e('finance:expense-fab').click();
    await expect(getByE2e('finance:add-menu')).toBeVisible();
  },
  'i close the add menu': async ({ page, getByE2e }) => {
    await page.keyboard.press('Escape');
    await expect(getByE2e('finance:add-menu')).toHaveCount(0);
  },
  'the bottom nav is hidden': async ({ page }) => {
    await expect(
      page.getByRole('navigation', { name: 'Nawigacja główna' }),
    ).toBeHidden();
  },
  'the bottom nav is back': async ({ page }) => {
    await expect(
      page.getByRole('navigation', { name: 'Nawigacja główna' }),
    ).toBeVisible();
  },
  'the nav has no background, blur or shadow': async ({ page }) => {
    await expect.poll(() => frostOf(page)).toEqual(NO_FROST);
  },
  'the nav has its frosted background': async ({ page }) => {
    await expect
      .poll(async () => (await frostOf(page)).backdropFilter)
      .not.toBe('none');
    await expect
      .poll(async () => (await frostOf(page)).backgroundColor)
      .not.toBe(NO_FROST.backgroundColor);
  },
  'no gradient is painted by the nav': async ({ page }) => {
    await expect.poll(() => navGradients(page)).toEqual([]);
  },
  'the nav paints its gradient': async ({ page }) => {
    await expect
      .poll(async () => (await navGradients(page)).length)
      .toBeGreaterThan(0);
  },
  'the page runs to the screen bottom': async ({ page }) => {
    await expect.poll(() => columnBottom(page)).toBe(VIEWPORT.height);
  },
  'the page ends above the nav': async ({ page }) => {
    await expect
      .poll(() => columnBottom(page))
      .toBeLessThan(VIEWPORT.height - 40);
  },
  'no fade is left over the page bottom': async ({ page }) => {
    await expect.poll(() => fadeOf(page)).toBe('none');
  },
  'the page bottom fades into the nav': async ({ page }) => {
    await expect.poll(() => fadeOf(page)).not.toBe('none');
  },
  'the layout is unchanged': async ({ page }) => {
    await expect
      .poll(async () => layoutOf(await geometry(page)))
      .toEqual(layoutOf(resting));
  },
  'the add button rests at its usual distance from the nav': async ({
    page,
  }) => {
    expect(resting.buttonToNav).toBeCloseTo(REST_BUTTON_TO_NAV, 0);
    await expect
      .poll(async () => (await geometry(page)).buttonToNav)
      .toBeCloseTo(REST_BUTTON_TO_NAV, 0);
  },
  'the add button sits in the nav corner': async ({ page }) => {
    await expect
      .poll(async () => (await geometry(page)).buttonToScreen)
      .toBeLessThanOrEqual(REST_BUTTON_TO_NAV);
  },
} satisfies CommandRegistry<Ctx>;

test.describe('on a narrow screen', () => {
  test.use({ viewport: VIEWPORT });

  test('the add button rests close above the nav', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the finance'],
      ['the add button rests at its usual distance from the nav'],
    );
  });

  test('opening the add menu does not move the layout', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the finance'],
      ['i open the add menu'],
      ['the layout is unchanged'],
    );
  });

  test('the add button moves to the corner while the menu is open', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i open the finance'],
      ['i open the add menu'],
      ['the add button sits in the nav corner'],
    );
  });

  test('closing the add menu restores layout and button place', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i open the finance'],
      ['i open the add menu'],
      ['i close the add menu'],
      ['the layout is unchanged'],
      ['the add button rests at its usual distance from the nav'],
    );
  });

  test('the whole frosted nav leaves with the add menu and returns', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i open the finance'],
      ['i open the add menu'],
      ['the bottom nav is hidden'],
      ['i close the add menu'],
      ['the bottom nav is back'],
    );
  });

  test('no blurry fade stays behind the open add menu', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the finance'],
      ['the page bottom fades into the nav'],
      ['i open the add menu'],
      ['no fade is left over the page bottom'],
      ['i close the add menu'],
      ['the page bottom fades into the nav'],
    );
  });

  test('the nav background is gone while the add menu is open and back after', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i open the finance'],
      ['the nav has its frosted background'],
      ['i open the add menu'],
      ['the nav has no background, blur or shadow'],
      ['i close the add menu'],
      ['the nav has its frosted background'],
    );
  });

  test('no gradient is left behind the add button while the menu is open', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i open the finance'],
      ['the nav paints its gradient'],
      ['the page ends above the nav'],
      ['i open the add menu'],
      ['no gradient is painted by the nav'],
      ['the page runs to the screen bottom'],
      ['i close the add menu'],
      ['the nav paints its gradient'],
      ['the page ends above the nav'],
    );
  });
});
