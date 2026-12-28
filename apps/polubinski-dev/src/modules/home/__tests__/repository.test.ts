import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  expectTypeOf,
  it,
  vi,
} from 'vitest';

import { appConfig } from '../configuration/constraints';
import type { Article, ScoreStats, Testimonial } from '../domain/models';
import {
  scoreStatsFixture,
  testimonialFixtures,
} from '../integration/fixtures';
import { getArticles, getTestimonialsData } from '../integration/repository';

const ENDPOINT =
  'https://us-central1-markdown-b9f5e.cloudfunctions.net/getUserProfile';

const nothing = { testimonials: [], stats: null };

const profileResponse = {
  result: {
    profile: { scoreAverage: 9.5, scoreCount: 2, perfect: 1, good: 1 },
    comments: [
      {
        content: 'Great mentor',
        ownerProfile: { displayName: 'Ada', bio: 'Dev', avatar: null },
      },
      {
        content: 'Worth it',
        ownerProfile: { displayName: null, bio: null, avatar: null },
      },
    ],
  },
};

const server = setupServer(
  // Answers only when asked for the mentor's own profile.
  http.post(ENDPOINT, async ({ request }) => {
    const body = (await request.json()) as { data?: { profileId?: string } };

    return body.data?.profileId === appConfig.opinionsSection.profileId
      ? HttpResponse.json(profileResponse)
      : new HttpResponse(null, { status: 404 });
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  vi.unstubAllEnvs();
});
afterAll(() => server.close());

describe('Testimonials data', () => {
  it('brings opinions and rating of the mentor profile', async () => {
    await expect(getTestimonialsData()).resolves.toEqual({
      testimonials: [
        { content: 'Great mentor', name: 'Ada', position: 'Dev' },
        { content: 'Worth it', name: 'Anonymous' },
      ],
      stats: {
        average: 9.5,
        count: 2,
        breakdown: { perfect: 1, good: 1, decent: 0, bad: 0, ugly: 0 },
      },
    });
  });

  it.each([
    [
      'the service fails',
      () => HttpResponse.json(profileResponse, { status: 500 }),
    ],
    ['the network is down', () => HttpResponse.error()],
    ['the answer is not JSON', () => HttpResponse.text('<html></html>')],
    ['the answer has another shape', () => HttpResponse.json({ error: 'x' })],
  ])('brings nothing when %s', async (_, respond) => {
    server.use(http.post(ENDPOINT, respond));

    await expect(getTestimonialsData()).resolves.toEqual(nothing);
  });

  it('brings frozen data without calling the service in the e2e build', async () => {
    vi.stubEnv('MODE', 'e2e');

    await expect(getTestimonialsData()).resolves.toEqual({
      testimonials: testimonialFixtures,
      stats: scoreStatsFixture,
    });
  });

  it('is typed as opinions with optional rating', () => {
    expectTypeOf(getTestimonialsData).returns.resolves.toEqualTypeOf<{
      testimonials: Testimonial[];
      stats: ScoreStats | null;
    }>();
  });
});

describe('Published articles', () => {
  it('come newest first', async () => {
    const dates = (await getArticles()).map(({ cdate }) => Date.parse(cdate));

    expect(dates.length).toBeGreaterThan(0);
    expect(dates).toEqual([...dates].sort((a, b) => b - a));
  });

  it('are unique and hosted on 4markdown', async () => {
    const articles = await getArticles();

    expect(new Set(articles.map(({ id }) => id)).size).toBe(articles.length);
    expect(new Set(articles.map(({ url }) => url)).size).toBe(articles.length);
    for (const { url } of articles) {
      expect(url).toMatch(/^https:\/\/4markdown\.com\//);
    }
  });

  it('are typed as a list of articles', () => {
    expectTypeOf(getArticles).returns.resolves.toEqualTypeOf<Article[]>();
  });
});
