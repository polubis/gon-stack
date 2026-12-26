import type { z } from 'zod';
import { uploadAvatarSchema, uploadDevicePhotoSchema } from '@schemas/avatar';
import { getSettingsSchema, updateSettingsSchema } from '@schemas/settings';
import { subscribePushSchema } from '@schemas/push';
import { resetAvatarReads } from '@/shared/avatar/integration/fetch-avatar';
import {
  BOOT_SHARE_MS,
  createRequestCache,
} from '@/shared/request-cache/request-cache';
import { API_ROUTER } from '@/shared/router/routes';
import type { DevicePhoto } from '@/shared/device/domain/models';
import type { Avatar, Settings } from '../domain/models';
import { toAvatar, toSettings, toSettingsDto } from './mappers';
import type { PushSubscriptionDto } from './push';

type GetSettingsOut = z.infer<ReturnType<typeof getSettingsSchema>>['out'];
type UpdateSettingsOut = z.infer<
  ReturnType<typeof updateSettingsSchema>
>['out'];

const reads = createRequestCache(BOOT_SHARE_MS);

export const resetSettingsReads = (): void => {
  reads.clear();
  resetAvatarReads();
};

/** A write makes remembered reads stale, both before and after it lands. */
const write = async <T>(run: () => Promise<T>): Promise<T> => {
  resetSettingsReads();
  try {
    return await run();
  } finally {
    resetSettingsReads();
  }
};

/** Nothing else in this module fetches. Callers booting together share one request. */
export const fetchSettings = (): Promise<Settings> =>
  reads.read('settings', async () => {
    const response = await fetch(API_ROUTER.settings(), {
      headers: { Accept: 'application/json' },
    });
    const json = (await response.json()) as GetSettingsOut;
    if (json.code !== 200) throw new Error(json.message);
    return toSettings(json.data);
  });

export const putSettings = (settings: Settings): Promise<Settings> =>
  write(async () => {
    const response = await fetch(API_ROUTER.settings(), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(toSettingsDto(settings)),
    });
    const json = (await response.json()) as UpdateSettingsOut;
    if (json.code !== 200) throw new Error(json.message);
    return toSettings(json.data);
  });

type UploadAvatarOut = z.infer<ReturnType<typeof uploadAvatarSchema>>['out'];

export const postAvatar = (file: File): Promise<Avatar | null> =>
  write(async () => {
    const body = new FormData();
    body.set('file', file);
    const response = await fetch(API_ROUTER.avatar(), { method: 'POST', body });
    const json = (await response.json()) as UploadAvatarOut;
    if (json.code !== 200) throw new Error(json.message);
    return toAvatar(json.data);
  });

type UploadDevicePhotoOut = z.infer<
  ReturnType<typeof uploadDevicePhotoSchema>
>['out'];

export const postDevicePhoto = (
  deviceId: string,
  file: File,
): Promise<DevicePhoto> =>
  write(async () => {
    const body = new FormData();
    body.set('deviceId', deviceId);
    body.set('file', file);
    const response = await fetch(API_ROUTER.devicePhoto(), {
      method: 'POST',
      body,
    });
    const json = (await response.json()) as UploadDevicePhotoOut;
    if (json.code !== 200) throw new Error(json.message);
    return { variants: json.data.variants.map((v) => ({ ...v })) };
  });

type SubscribePushOut = z.infer<ReturnType<typeof subscribePushSchema>>['out'];

export const putPushSubscription = async (
  subscription: PushSubscriptionDto,
): Promise<void> => {
  const response = await fetch(API_ROUTER.push(), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(subscription),
  });
  const json = (await response.json()) as SubscribePushOut;
  if (json.code !== 200) throw new Error(json.message);
};
