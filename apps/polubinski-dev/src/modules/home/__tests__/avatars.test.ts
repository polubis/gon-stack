// @vitest-environment node
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import sharp from 'sharp';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { selfHostAvatars } from '../integration/avatars';

const URL = 'https://img.test/ada.png';

const server = setupServer(
  http.get(URL, async () => {
    const photo = await sharp({
      create: { width: 300, height: 200, channels: 3, background: '#123456' },
    })
      .png()
      .toBuffer();

    return HttpResponse.arrayBuffer(new Uint8Array(photo).buffer);
  }),
);

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const ada = {
  name: 'Ada',
  content: 'Great',
  avatar: { url: URL, alt: 'Ada', title: 'Ada' },
};

describe('Self-hosted avatars', () => {
  it('points the opinion at a file of the same fixed width', async () => {
    const { testimonials, files } = await selfHostAvatars([ada]);
    const [[name, body]] = [...files] as [[string, Buffer]];

    expect(testimonials).toEqual([
      { ...ada, avatar: { ...ada.avatar, url: `/avatars/${name}.webp` } },
    ]);
    await expect(sharp(body).metadata()).resolves.toMatchObject({
      format: 'webp',
      width: 96,
      height: 96,
    });
  });

  it.each([
    ['is missing', () => new HttpResponse(null, { status: 404 })],
    ['cannot be reached', () => HttpResponse.error()],
    ['is not an image', () => HttpResponse.text('<html></html>')],
  ])('drops an avatar which %s', async (_, respond) => {
    server.use(http.get(URL, respond));

    const { testimonials, files } = await selfHostAvatars([ada]);

    expect(testimonials).toEqual([{ name: 'Ada', content: 'Great' }]);
    expect(files.size).toBe(0);
  });

  it('leaves an opinion without avatar as it is', async () => {
    const opinion = { name: 'Bob', content: 'Fine' };

    await expect(selfHostAvatars([opinion])).resolves.toMatchObject({
      testimonials: [opinion],
    });
  });
});
