import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { MotionConfig } from 'motion/react';
import { StrictMode } from 'react';
import { createMemoryRouter, RouterProvider, type InitialEntry } from 'react-router-dom';
import { routes } from '@/app/router';
import { queryClient } from '@/shared/api/query-client';
import { SessionProvider } from '@/shared/auth/SessionProvider';
import { ThemeProvider } from '@/shared/theme/ThemeProvider';

/**
 * Renders the REAL app (same route tree, guards and providers as main.tsx) at a URL,
 * in StrictMode, with animations off. Returns the router to assert on navigation.
 */
export function renderApp(entry: InitialEntry = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [entry] });
  const utils = render(
    <StrictMode>
      <ThemeProvider>
        <MotionConfig reducedMotion="always">
          <QueryClientProvider client={queryClient}>
            <SessionProvider>
              <RouterProvider router={router} />
            </SessionProvider>
          </QueryClientProvider>
        </MotionConfig>
      </ThemeProvider>
    </StrictMode>,
  );
  const path = () => router.state.location.pathname;
  return { ...utils, router, path };
}
