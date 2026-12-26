// @vitest-environment node
import { http, HttpResponse } from 'msw';
import { server } from '@/__tests__/mock-server';
import { GET as questions } from '@/pages/api/config/user-profile';
import type { Config } from '../../modules/user-profile-setup/__tests__/fixtures';
import { createBrowser } from './browser';
import { signIn, SUPABASE, user } from './supabase-backend';

const row = (id: number, group: string, overrides: object) => ({
  id,
  key: `question-${id}`,
  label: `Question ${id}`,
  group_key: group,
  group_label: `${group} label`,
  group_description: `${group} description`,
  question_type: 'text',
  required: true,
  min_value: null,
  max_value: null,
  default_text: null,
  default_numeric: null,
  badge_min: null,
  badge_max: null,
  select_options: null,
  ...overrides,
});

const table = (rows: object[]) =>
  server.use(
    http.get(`${SUPABASE}/rest/v1/profile_questions`, () =>
      HttpResponse.json(rows),
    ),
  );

const load = async (browser = createBrowser()) =>
  browser.send(questions, {
    path: '/api/config/user-profile',
    method: 'GET',
  });

const loadSignedIn = async () => {
  const browser = createBrowser();
  await signIn(browser);
  return load(browser);
};

describe('profile questions endpoint', () => {
  it('is closed to visitors', async () => {
    const response = await load();

    expect(response.status).toBe(401);
  });

  it('is closed to an account without email', async () => {
    const browser = createBrowser();
    await signIn(browser, { ...user, email: '' });

    const response = await load(browser);

    expect(response.status).toBe(401);
  });

  it('groups questions in their defined order', async () => {
    table([row(3, 'basics', {}), row(2, 'style', {}), row(1, 'basics', {})]);

    const response = await loadSignedIn();

    await expect(response.json()).resolves.toMatchObject({
      groups: [
        {
          id: 0,
          key: 'basics',
          label: 'basics label',
          description: 'basics description',
          questions: [{ id: 1 }, { id: 3 }],
        },
        { id: 1, key: 'style', questions: [{ id: 2 }] },
      ],
    });
  });

  it('describes each kind of question', async () => {
    table([
      row(1, 'all', { default_text: 'Sam' }),
      row(2, 'all', {
        question_type: 'numeric',
        min_value: 18,
        max_value: 120,
        default_numeric: 30,
      }),
      row(3, 'all', {
        question_type: 'slide',
        badge_min: 'Low',
        badge_max: 'High',
      }),
      row(4, 'all', {
        question_type: 'select',
        select_options: [{ value: 'a', label: 'A' }, { value: 'b' }, 'junk'],
      }),
    ]);

    const response = await loadSignedIn();

    const { groups } = (await response.json()) as Config;
    expect(groups[0].questions).toMatchObject([
      {
        type: 'text',
        value: 'Sam',
        constraints: { min: 0, max: 0, required: true },
      },
      { type: 'numeric', value: 30, constraints: { min: 18, max: 120 } },
      { type: 'slide', value: 0, badges: { min: 'Low', max: 'High' } },
      { type: 'select', value: '', options: [{ value: 'a', label: 'A' }] },
    ]);
  });

  it('returns no steps when none are defined', async () => {
    table([]);

    const response = await loadSignedIn();

    await expect(response.json()).resolves.toEqual({ code: 200, groups: [] });
  });

  it('hides database details when loading fails', async () => {
    server.use(
      http.get(`${SUPABASE}/rest/v1/profile_questions`, () =>
        HttpResponse.json({ message: 'relation is missing' }, { status: 404 }),
      ),
    );

    const response = await loadSignedIn();

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toMatchObject({
      message: 'Failed to fetch profile questions',
    });
  });
});
