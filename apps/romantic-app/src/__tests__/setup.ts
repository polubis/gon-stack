import '@testing-library/jest-dom/vitest';
import { server } from './mock-server';
import { cleanup, configure } from '@testing-library/react';

// findBy/waitFor give up after 1 s by default, too short on a loaded machine.
configure({ asyncUtilTimeout: 10_000 });

vi.stubEnv('PUBLIC_SUPABASE_URL', 'http://127.0.0.1:54321');
vi.stubEnv('PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'test-publishable-key');

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver = ResizeObserverMock;

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
});

afterAll(() => {
  server.close();
  vi.unstubAllEnvs();
});
