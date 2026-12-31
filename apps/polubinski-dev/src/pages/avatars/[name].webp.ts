import type { APIRoute, GetStaticPaths } from 'astro';
import { getPublishedTestimonials } from '@/modules/home/integration/avatars';

export const prerender = true;

export const getStaticPaths = (async () => {
  const { files } = await getPublishedTestimonials();

  return [...files].map(([name, body]) => ({
    params: { name },
    props: { body },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ body: Buffer }> = ({ props }) =>
  new Response(new Uint8Array(props.body), {
    headers: { 'Content-Type': 'image/webp' },
  });
