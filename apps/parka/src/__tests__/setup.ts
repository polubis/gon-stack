import '@testing-library/jest-dom/vitest';

vi.stubEnv('PUBLIC_PARKA_SUPABASE_URL', 'http://localhost:54321');
vi.stubEnv('PUBLIC_PARKA_SUPABASE_PUBLISHABLE_KEY', 'dasdsa-dadasd-231edd');

afterAll(() => {
  vi.unstubAllEnvs();
});

// Radix FocusScope dispatches its unmount event from a 0ms timeout. Let it fire
// while jsdom is still alive, else the last test of a file ends with an
// unhandled "parameter 1 is not of type 'Event'" error that fails the run.
afterEach(async () => {
  if (typeof window === 'undefined') return;
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
});

// Modals live in the URL: never leak an open one into the next test.
afterEach(() => {
  if (typeof window === 'undefined') return;
  window.history.replaceState(null, '', '/');
  window.localStorage.clear();
});

// jsdom 31 added matchMedia (no layout or preferences behind it). App reads a
// missing one as "reduced motion": instant lists, text, sounds. Keep tests on
// that; a test needing media queries stubs its own.
if (typeof window !== 'undefined') Reflect.deleteProperty(window, 'matchMedia');

// Radix Select needs pointer capture, scrolling and resize APIs jsdom lacks.
if (typeof window !== 'undefined') {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.setPointerCapture ??= () => {};
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
