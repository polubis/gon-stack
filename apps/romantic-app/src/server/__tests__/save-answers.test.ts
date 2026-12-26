// @vitest-environment node
import { POST as save } from '@/pages/api/user-profile/save-answers';
import { createBrowser } from './browser';
import { signIn } from './supabase-backend';

const saveSignedIn = async (body: unknown) => {
  const browser = createBrowser();
  await signIn(browser);
  return browser.postJson(save, '/api/user-profile/save-answers', body);
};

describe('save answers endpoint', () => {
  it('is closed to visitors', async () => {
    const response = await createBrowser().postJson(
      save,
      '/api/user-profile/save-answers',
      { answers: {} },
    );

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      message: 'Unauthorized',
    });
  });

  it('accepts text and number answers', async () => {
    const response = await saveSignedIn({
      answers: { nickname: 'Sam', age: 30 },
    });

    await expect(response.json()).resolves.toEqual({ code: 200, ok: true });
  });

  it.each([
    ['no answers', {}],
    ['a yes or no answer', { answers: { ready: true } }],
    ['a list of answers', { answers: ['Sam'] }],
  ])('rejects %s', async (_, body) => {
    const response = await saveSignedIn(body);

    expect(response.status).toBe(400);
  });
});
