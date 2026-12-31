import { createHash } from 'node:crypto';
import sharp from 'sharp';
import type { Testimonial } from '../domain/models';
import { getTestimonialsData, type TestimonialsData } from './repository';

// Build time only. The CSP allows images from our own origin, so every remote
// avatar is downloaded once and shipped as a static file.

// Twice the 48px it is shown at, for dense screens.
const AVATAR_SIZE = 96;
const DOWNLOAD_TIMEOUT_MS = 10_000;

type AvatarFiles = Map<string, Buffer>;

const downloadAvatar = async (url: string) => {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
    });
    if (!res.ok) return null;

    const body = await sharp(Buffer.from(await res.arrayBuffer()))
      .resize(AVATAR_SIZE, AVATAR_SIZE)
      .webp()
      .toBuffer();
    const name = createHash('sha256').update(body).digest('hex').slice(0, 16);

    return { name, body };
  } catch {
    // Unreachable or not an image: the initials stand in for it.
    return null;
  }
};

const selfHostAvatars = async (testimonials: Testimonial[]) => {
  const files: AvatarFiles = new Map();
  const hosted = await Promise.all(
    testimonials.map(async ({ avatar, ...testimonial }) => {
      const file = avatar && (await downloadAvatar(avatar.url));
      if (!file) return testimonial;

      files.set(file.name, file.body);
      return {
        ...testimonial,
        avatar: { ...avatar, url: `/avatars/${file.name}.webp` },
      };
    }),
  );

  return { testimonials: hosted, files };
};

let published: Promise<TestimonialsData & { files: AvatarFiles }> | undefined;

// The page and the avatar files are prerendered separately: both must see the
// same downloads, or the page could point at a file that was never written.
const getPublishedTestimonials = () =>
  (published ??= getTestimonialsData().then(
    async ({ testimonials, stats }) => ({
      ...(await selfHostAvatars(testimonials)),
      stats,
    }),
  ));

export { getPublishedTestimonials, selfHostAvatars };
