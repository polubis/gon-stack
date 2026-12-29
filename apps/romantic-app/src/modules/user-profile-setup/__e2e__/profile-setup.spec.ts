import { expect, test, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { config, motto, nickname, vibe } from '../__tests__/fixtures';

const journey = config(
  { label: 'Basics', questions: [nickname] },
  { label: 'Style', questions: [vibe, motto] },
);

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });

const commands = {
  'the questions are available': (page) =>
    page.route('**/api/config/user-profile', (route) =>
      route.fulfill({ json: journey }),
    ),
  'the questions fail to load once': async (page) => {
    await page.route('**/api/config/user-profile', (route) =>
      route.fulfill({ json: journey }),
    );
    await page.route(
      '**/api/config/user-profile',
      (route) => route.fulfill({ status: 500 }),
      { times: 1 },
    );
  },
  'saving works': (page) =>
    page.route('**/api/user-profile/save-answers', (route) =>
      route.fulfill({ json: { code: 200, ok: true } }),
    ),
  'i open profile setup': (page) => page.goto('/user-profile-setup/'),
  'i press': (page, name: string) => button(page, name).click(),
  'i press with the keyboard': async (page, name: string) => {
    // A disabled button (still loading) takes no focus: the key would be lost.
    await expect(button(page, name)).toBeEnabled();
    await button(page, name).focus();
    await expect(button(page, name)).toBeFocused();
    await page.keyboard.press('Enter');
  },
  'i answer': (page, value: string) => page.getByRole('textbox').fill(value),
  'i reload': (page) => page.reload(),
  'i see the heading': (page, name: string) =>
    expect(page.getByRole('heading', { name })).toBeVisible(),
  'i see': (page, text: string) =>
    expect(page.getByText(text, { exact: true })).toBeVisible(),
  'the answer is': (page, value: string) =>
    expect(page.getByRole('textbox')).toHaveValue(value),
} satisfies CommandRegistry<Page>;

test('a partner completes, edits and saves the profile', async ({ page }) => {
  await interpreter(commands, page)(
    ['the questions are available'],
    ['saving works'],
    ['i open profile setup'],
    ['i press', "Let's go"],
    ['i answer', 'Sam'],
    ['i press', 'Continue'],
    ['i press', 'Warm evenings'],
    ['i press', 'Continue'],
    ['i see', 'Sam'],
    ['i see', 'Warm evenings'],
    ['i press', 'Edit answers'],
    ['the answer is', 'Sam'],
    ['i press', 'Continue'],
    ['i press', 'Continue'],
    ['i press', 'Save profile & start playing'],
    ['i see', 'Profile saved. You are ready to start playing.'],
  );
});

test('a partner recovers from a failed load by keyboard', async ({ page }) => {
  await interpreter(commands, page)(
    ['the questions fail to load once'],
    ['i open profile setup'],
    ['i see the heading', "We couldn't load your profile setup"],
    ['i press with the keyboard', 'Retry'],
    ['i press with the keyboard', "Let's go"],
    ['i see the heading', 'Basics'],
  );
});

test('a reload starts the setup again', async ({ page }) => {
  await interpreter(commands, page)(
    ['the questions are available'],
    ['i open profile setup'],
    ['i press', "Let's go"],
    ['i answer', 'Sam'],
    ['i press', 'Continue'],
    ['i reload'],
    ['i press', "Let's go"],
    ['the answer is', ''],
  );
});
