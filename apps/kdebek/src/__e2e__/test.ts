import { createE2eTest, type E2eContext } from '@repo/vibe-test';
import type { E2eId } from './selectors';

export const test = createE2eTest<E2eId>();

// Only what specs pass to `interpreter`.
export type Ctx = Pick<E2eContext<E2eId>, 'page' | 'getByE2e'>;
