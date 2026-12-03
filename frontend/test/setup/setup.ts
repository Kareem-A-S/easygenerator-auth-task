import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { queryClient } from '@/shared/api/query-client';
import { mockDb } from '../mocks/handlers';
import { server } from '../mocks/server';

// ── Browser APIs jsdom lacks (every real browser has them) ─────────────────
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList;
}
window.scrollTo = () => {};

// ── Fake API: any request without a handler fails the test loudly ─────────
// (MSW 3 renamed `onUnhandledRequest` → `onUnhandledFrame`; the old key is silently ignored.)
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  cleanup(); // unmount everything, even after a failed test
  server.resetHandlers(); // drop per-test overrides
  mockDb.reset();
  queryClient.clear();
  localStorage.clear();
  document.documentElement.dataset.theme = 'light';
});
afterAll(() => server.close());
