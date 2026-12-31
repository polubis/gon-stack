import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { seedDeclinedConsent } from '@/__e2e__/cookie-consent';
import { test, type Ctx } from '@/__e2e__/test';

const { describe } = test;

type Tab = 'private' | 'company';

/** Toggle is named by its content, title first; state is `aria-expanded`. */
const toggle = (page: Page, title: string) =>
  page.getByRole('button', { name: new RegExp(`^${title}`) });

const commands = {
  'i have already declined optional cookies': ({ page }) =>
    seedDeclinedConsent(page),
  'im on the home page': ({ page }) => page.goto('/'),

  'i choose the offer tab': ({ getByE2e }, tab: Tab) =>
    getByE2e(`home:offer-tab:${tab}`).click(),
  'i press enter on the offer tab': ({ getByE2e }, tab: Tab) =>
    getByE2e(`home:offer-tab:${tab}`).press('Enter'),
  'i focus the offer tab': ({ getByE2e }, tab: Tab) =>
    getByE2e(`home:offer-tab:${tab}`).focus(),
  'i press the key': ({ page }, key: string) => page.keyboard.press(key),
  'the offer tab should have focus': ({ getByE2e }, tab: Tab) =>
    expect(getByE2e(`home:offer-tab:${tab}`)).toBeFocused(),
  'the offer tab should be the only stop in the tab order': async (
    { getByE2e },
    tab: Tab,
  ) => {
    const other: Tab = tab === 'private' ? 'company' : 'private';
    await expect(getByE2e(`home:offer-tab:${tab}`)).toHaveAttribute(
      'tabindex',
      '0',
    );
    await expect(getByE2e(`home:offer-tab:${other}`)).toHaveAttribute(
      'tabindex',
      '-1',
    );
  },
  'i expand the service': ({ page }, title: string) =>
    toggle(page, title).click(),
  'i collapse the service': ({ page }, title: string) =>
    toggle(page, title).click(),

  'the offer tab should be selected': ({ getByE2e }, tab: Tab) =>
    expect(getByE2e(`home:offer-tab:${tab}`)).toHaveAttribute(
      'aria-selected',
      'true',
    ),
  'the service should be expanded': ({ page }, title: string) =>
    expect(toggle(page, title)).toHaveAttribute('aria-expanded', 'true'),
  'the service should be collapsed': ({ page }, title: string) =>
    expect(toggle(page, title)).toHaveAttribute('aria-expanded', 'false'),
  'the service should not be offered': ({ page }, title: string) =>
    expect(toggle(page, title)).toHaveCount(0),
  'the service button should be named by what it shows': (
    { page },
    title: string,
    price: string,
  ) =>
    expect(toggle(page, title)).toHaveAccessibleName(
      new RegExp(`^${title}.+${price}`),
    ),
  'the price of the option should be shown': async (
    { page },
    option: string,
    price: string,
  ) => {
    const row = page.getByRole('listitem').filter({ hasText: option });
    await expect(row).toBeVisible();
    await expect(row).toContainText(price);
  },
  'the option should be hidden': ({ page }, option: string) =>
    expect(page.getByText(option)).toBeHidden(),
  'the service should lead to online booking': ({ getByE2e }, id: string) =>
    expect(
      getByE2e(`home:offer-service:${id}`).getByRole('link', {
        name: 'Umów wizytę',
      }),
    ).toHaveAttribute('href', /^https:\/\/booksy\.com\//),
  'the price list should lead to online booking': async ({ page }) => {
    for (const name of ['UMÓW WIZYTĘ ONLINE', 'Zobacz pełen cennik']) {
      await expect(
        page.locator('#oferta').getByRole('link', { name }),
      ).toHaveAttribute('href', /^https:\/\/booksy\.com\//);
    }
  },
  'the opening hours should cover the whole week': async ({ getByE2e }) => {
    const days = getByE2e('home:opening-hours').getByRole('listitem');
    await expect(days).toHaveCount(7);
    await expect(days.nth(3)).toContainText('Czwartek');
    await expect(days.nth(3)).toContainText('17:30 - 18:30');
    await expect(days.nth(4)).toContainText('Zamknięte');
  },
} satisfies CommandRegistry<Ctx>;

describe('home offer', () => {
  test('opens on private massages with the first one explained', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['the offer tab should be selected', 'private'],
      ['the service should be expanded', 'Masaż leczniczy'],
      ['the service should be collapsed', 'Masaż klasyczny'],
      [
        'the service button should be named by what it shows',
        'Masaż leczniczy',
        'zł',
      ],
      [
        'the price of the option should be shown',
        'Masaż leczniczy pierwsza wizyta',
        '150,00 zł',
      ],
      ['the service should lead to online booking', 'therapeutic-massage'],
    );
  });

  test('visitor compares services side by side', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['i expand the service', 'Masaż klasyczny'],
      ['the service should be expanded', 'Masaż klasyczny'],
      ['the service should be expanded', 'Masaż leczniczy'],
      [
        'the price of the option should be shown',
        'Masaż klasyczny całego ciała',
        '150,00 zł',
      ],
      ['i collapse the service', 'Masaż klasyczny'],
      ['the service should be collapsed', 'Masaż klasyczny'],
      ['the option should be hidden', 'Masaż klasyczny całego ciała'],
    );
  });

  test('switching tabs swaps the offer and starts it fresh', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['i collapse the service', 'Masaż leczniczy'],
      ['i choose the offer tab', 'company'],
      ['the offer tab should be selected', 'company'],
      ['the service should be expanded', 'Masaż biurowy'],
      ['the service should not be offered', 'Masaż leczniczy'],
      ['i choose the offer tab', 'private'],
      ['the service should be expanded', 'Masaż leczniczy'],
      ['the service should not be offered', 'Masaż biurowy'],
    );
  });

  test('tabs work with the keyboard', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['i press enter on the offer tab', 'company'],
      ['the offer tab should be selected', 'company'],
    );
  });

  test('arrow keys, Home and End move and select the offer tabs', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['i focus the offer tab', 'private'],
      ['the offer tab should be the only stop in the tab order', 'private'],
      ['i press the key', 'ArrowRight'],
      ['the offer tab should have focus', 'company'],
      ['the offer tab should be selected', 'company'],
      ['the offer tab should be the only stop in the tab order', 'company'],
      ['i press the key', 'ArrowRight'],
      ['the offer tab should have focus', 'private'],
      ['the offer tab should be selected', 'private'],
      ['i press the key', 'ArrowLeft'],
      ['the offer tab should have focus', 'company'],
      ['the offer tab should be selected', 'company'],
      ['i press the key', 'Home'],
      ['the offer tab should have focus', 'private'],
      ['the offer tab should be selected', 'private'],
      ['i press the key', 'End'],
      ['the offer tab should have focus', 'company'],
      ['the offer tab should be selected', 'company'],
    );
  });

  test('offers booking next to the price list', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['the price list should lead to online booking'],
    );
  });

  test('shows opening hours for the whole week', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['the opening hours should cover the whole week'],
    );
  });
});
