import '@testing-library/jest-dom/vitest';

vi.stubEnv('PUBLIC_SUPABASE_URL', 'http://127.0.0.1:54321');
vi.stubEnv('PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'dasdsa-dadasd-231edd');
vi.stubEnv('AUTH_CALLBACK_URL', 'http://localhost:4321/api/auth/callback/');

afterAll(() => {
  vi.unstubAllEnvs();
});
