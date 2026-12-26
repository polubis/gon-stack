import type { z } from 'zod';
import { getAvatarSchema } from '@schemas/avatar';
import { createSharedRead } from '@/shared/request-cache/request-cache';
import { API_ROUTER } from '@/shared/router/routes';
import type { Avatar } from '../domain/models';

type GetAvatarOut = z.infer<ReturnType<typeof getAvatarSchema>>['out'];

const requestAvatar = async (): Promise<Avatar | null> => {
  const response = await fetch(API_ROUTER.avatar(), {
    headers: { Accept: 'application/json' },
  });
  const json = (await response.json()) as GetAvatarOut;
  if (json.code !== 200) throw new Error(json.message);
  return json.data
    ? { variants: json.data.variants.map((v) => ({ ...v })) }
    : null;
};

const shared = createSharedRead(requestAvatar);

/** Callers booting together share one request. */
export const fetchAvatar = (): Promise<Avatar | null> => shared.read();

/** Call around a write, so the next read asks the server again. */
export const resetAvatarReads = (): void => shared.reset();
