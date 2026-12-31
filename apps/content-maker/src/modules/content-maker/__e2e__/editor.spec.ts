import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';

const { describe } = test;

// The editor is third party: our id scopes it, its own roles and names do the rest.
const richText = ({ getByE2e }: Ctx) =>
  getByE2e('content-maker:editor').getByRole('textbox', {
    name: 'editable markdown',
  });

// CodeMirror gives the markdown source no name; it is the only textbox shown.
const source = ({ getByE2e }: Ctx) =>
  getByE2e('content-maker:editor').getByRole('textbox');

const commands = {
  'im on the editor': ({ page }) => page.goto('/'),
  'i write a new line under the title': async (ctx, text: string) => {
    await richText(ctx).getByRole('heading', { name: 'Welcome' }).click();
    await ctx.page.keyboard.press('End');
    await ctx.page.keyboard.press('Enter');
    await ctx.page.keyboard.type(text);
  },
  'i add frontmatter': async ({ page }, key: string, value: string) => {
    await page.getByRole('button', { name: 'Insert frontmatter' }).click();
    const dialog = page.getByRole('dialog', {
      name: 'Edit document frontmatter',
    });
    await dialog.getByRole('textbox', { name: 'Key' }).fill(key);
    await dialog.getByRole('textbox', { name: 'Value' }).fill(value);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();
  },
  'i switch to': ({ page }, mode: 'Rich text' | 'Source mode') =>
    page.getByRole('radio', { name: mode }).click(),

  'the document should be shown': async (ctx) => {
    await expect(
      richText(ctx).getByRole('heading', { name: 'Welcome' }),
    ).toBeVisible();
    await expect(ctx.page.getByRole('toolbar')).toBeVisible();
  },
  'the text should be in the document': (ctx, text: string) =>
    expect(
      richText(ctx).getByRole('paragraph').filter({ hasText: text }),
    ).toBeVisible(),
  'the markdown should contain': (ctx, markdown: string) =>
    expect(source(ctx)).toContainText(markdown),
  // Source lines are separate blocks, so the block is matched line by line.
  'the markdown should start with frontmatter': (ctx, entry: string) =>
    expect(source(ctx)).toHaveText(new RegExp(`^---\\s*${entry}\\s*---`), {
      useInnerText: true,
    }),
  'the frontmatter should hold': async (
    { page },
    key: string,
    value: string,
  ) => {
    await page.getByRole('button', { name: 'Edit frontmatter' }).click();
    const dialog = page.getByRole('dialog', {
      name: 'Edit document frontmatter',
    });
    await expect(dialog.getByRole('textbox', { name: 'Key' })).toHaveValue(key);
    await expect(dialog.getByRole('textbox', { name: 'Value' })).toHaveValue(
      value,
    );
  },
} satisfies CommandRegistry<Ctx>;

describe('content maker editor', () => {
  test('writer opens the editor with a ready document', async ({
    page,
    e2e,
  }) => {
    const errors: Error[] = [];
    page.on('pageerror', (error) => errors.push(error));

    await interpreter(commands, e2e)(
      ['im on the editor'],
      ['the document should be shown'],
    );

    expect(errors).toEqual([]);
  });

  test('writer types and finds the text in the markdown', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['im on the editor'],
      ['i write a new line under the title', 'Typed by the writer'],
      ['the text should be in the document', 'Typed by the writer'],
      ['i switch to', 'Source mode'],
      ['the markdown should contain', 'Typed by the writer'],
    );
  });

  test('writer adds frontmatter and it survives the source view', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['im on the editor'],
      ['the document should be shown'],
      ['i add frontmatter', 'title', 'My article'],
      ['i switch to', 'Source mode'],
      ['the markdown should start with frontmatter', 'title: My article'],
      ['i switch to', 'Rich text'],
      ['the frontmatter should hold', 'title', 'My article'],
    );
  });
});
