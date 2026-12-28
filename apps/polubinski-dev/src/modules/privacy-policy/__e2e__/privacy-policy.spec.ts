import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { seedDeclinedConsent } from '@/__e2e__/cookie-consent';
import { test, type Ctx } from '@/__e2e__/test';

const { describe } = test;

const commands = {
  'i have already declined optional cookies': ({ page }) =>
    seedDeclinedConsent(page),
  'im on the home page': ({ page }) => page.goto('/'),
  'im on the privacy policy page': ({ page }) =>
    page.goto('/polityka-prywatnosci/'),
  'i click the privacy policy link in the footer': ({ getByE2e }) =>
    getByE2e('home:footer-policy-link').click(),
  'i follow the footer policy link with the keyboard': ({ getByE2e }) =>
    getByE2e('home:footer-policy-link').press('Enter'),
  'im on the contact section of the privacy policy': ({ page }) =>
    page.goto('/polityka-prywatnosci/#kontakt'),
  'i should see the contact section': ({ page }) =>
    expect(
      page.getByRole('heading', { level: 2, name: '12. Kontakt' }),
    ).toBeInViewport(),
  'i click back to the home page': ({ page }) =>
    page.getByRole('link', { name: 'Wróć' }).click(),
  'i should see the privacy policy heading': ({ page }) =>
    expect(
      page.getByRole('heading', { level: 1, name: 'Polityka prywatności' }),
    ).toBeVisible(),
  'i should be on the privacy policy page': ({ page }) =>
    expect(page).toHaveURL(/\/polityka-prywatnosci\/$/),
  'i should be on the home page': ({ page }) => expect(page).toHaveURL(/\/$/),
  'i should see the e-mail contact link': ({ page }) =>
    expect(
      page.getByRole('link', { name: 'contact@greenonsoftware.com' }),
    ).toHaveAttribute('href', 'mailto:contact@greenonsoftware.com'),
  'i should see the 14 day e-mail retention statement': ({ page }) =>
    expect(page.getByText(/przechowywana zawsze przez 14 dni/)).toBeVisible(),
  'the page should be canonical for the policy': ({ page }) =>
    expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://polubinski.dev/polityka-prywatnosci/',
    ),
} satisfies CommandRegistry<Ctx>;

test('footer leads to the privacy policy and back', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i have already declined optional cookies'],
    ['im on the home page'],
    ['i click the privacy policy link in the footer'],
    ['i should be on the privacy policy page'],
    ['i should see the privacy policy heading'],
    ['i click back to the home page'],
    ['i should be on the home page'],
  );
});

test('policy page is a statically served document with its own canonical url', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(
    ['i have already declined optional cookies'],
    ['im on the privacy policy page'],
    ['i should see the privacy policy heading'],
    ['the page should be canonical for the policy'],
  );
});

test('policy shows e-mail contact and 14 day e-mail retention', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(
    ['i have already declined optional cookies'],
    ['im on the privacy policy page'],
    ['i should see the e-mail contact link'],
    ['i should see the 14 day e-mail retention statement'],
  );
});

test('visitor opens the privacy policy with the keyboard', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i have already declined optional cookies'],
    ['im on the home page'],
    ['i follow the footer policy link with the keyboard'],
    ['i should be on the privacy policy page'],
    ['i should see the privacy policy heading'],
  );
});

test('a shared link opens the policy at its section', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i have already declined optional cookies'],
    ['im on the contact section of the privacy policy'],
    ['i should see the contact section'],
  );
});

describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('policy stays readable', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['im on the privacy policy page'],
      ['i should see the privacy policy heading'],
      ['i should see the e-mail contact link'],
      ['i should see the 14 day e-mail retention statement'],
    );
  });
});
