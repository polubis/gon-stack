import { expect, test, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';

const posted = new WeakMap<Page, string[]>();

const commands = {
  'account requests are recorded': async (page) => {
    posted.set(page, []);
    await page.route('**/api/auth/register', (route) => {
      posted.get(page)?.push(route.request().postData() ?? '');
      return route.fulfill({ body: 'received' });
    });
  },
  'i open': (page, path: string) => page.goto(path),
  'i follow': (page, name: string) =>
    page.getByRole('link', { name, exact: true }).first().click(),
  'i type into': (page, label: string, value: string) =>
    page.getByLabel(label, { exact: true }).fill(value),
  'i submit the account form': (page) =>
    page.getByRole('button', { name: 'Create account' }).click(),
  'i see the field rejected': (page, label: string) =>
    expect(page.getByLabel(label, { exact: true })).toHaveJSProperty(
      'validity.valid',
      false,
    ),
  'nothing was sent': (page) => expect(posted.get(page)).toEqual([]),
  'the account was sent': (page) =>
    expect
      .poll(() => posted.get(page))
      .toEqual(['email=sam%40example.com&password=long-enough']),
} satisfies CommandRegistry<Page>;

test('a visitor creates an account from the home page', async ({ page }) => {
  await interpreter(commands, page)(
    ['account requests are recorded'],
    ['i open', '/'],
    ['i follow', 'Sign up'],
    ['i type into', 'Email', 'sam@example.com'],
    ['i type into', 'Password', 'short'],
    ['i type into', 'Confirm password', 'short'],
    ['i submit the account form'],
    ['i see the field rejected', 'Password'],
    ['nothing was sent'],
    ['i type into', 'Password', 'long-enough'],
    ['i type into', 'Confirm password', 'long-enough'],
    ['i submit the account form'],
    ['the account was sent'],
  );
});
