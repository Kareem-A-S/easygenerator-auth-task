import { QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { lazy, Suspense, type ReactNode } from 'react';
import { queryClient } from '@/shared/api/query-client';
import { SessionProvider } from '@/shared/auth/SessionProvider';
import { ThemeProvider } from '@/shared/theme/ThemeProvider';

// Dev-only. `import.meta.env.DEV` is a build-time constant, so this branch is removed from production bundles.
const QueryDevtools = import.meta.env.DEV
  ? lazy(() =>
      import('@tanstack/react-query-devtools').then((m) => ({
        default: m.ReactQueryDevtools,
      })),
    )
  : () => null;

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      {/* reducedMotion="user": every Motion animation honours the OS setting. */}
      <MotionConfig reducedMotion="user">
        <QueryClientProvider client={queryClient}>
          <SessionProvider>{children}</SessionProvider>
          <Suspense fallback={null}>
            <QueryDevtools buttonPosition="bottom-left" />
          </Suspense>
        </QueryClientProvider>
      </MotionConfig>
    </ThemeProvider>
  );
}
