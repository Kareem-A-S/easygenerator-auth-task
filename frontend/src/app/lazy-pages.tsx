import { lazy, type ComponentType } from 'react';

/** Route-level code splitting: each page downloads only what it needs. */
export const AuthPage = lazy(() =>
  import('@/features/auth/presentation/AuthPage').then((m) => ({ default: m.AuthPage })),
);

export const HomePage = lazy(() =>
  import('@/features/home/presentation/HomePage').then((m) => ({ default: m.HomePage })),
);

/** Design-system preview — development only; `import.meta.env.DEV` drops it from production builds. */
export const UiPreviewPage = lazy<ComponentType>(() =>
  import.meta.env.DEV
    ? import('@/pages/dev/UiPreviewPage').then((m) => ({ default: m.UiPreviewPage }))
    : Promise.resolve({ default: () => null }),
);
