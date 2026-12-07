/** One cache for every read of the module: a write or an event drops them all. */
import { createCache } from '@/libs/cache/cache';

export const timeCache = createCache();
