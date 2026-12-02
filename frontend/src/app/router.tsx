import { lazy } from 'react';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { ProtectedRoute, PublicOnlyRoute } from '@/app/guards/RouteGuards';
import { RootLayout, type RouteHandle } from '@/app/RootLayout';
import { AuthPage } from '@/features/auth/presentation/AuthPage';
import { HomePage } from '@/features/home/presentation/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';

const handle = (title: string): RouteHandle => ({ title });

// Design-system preview — development only; the import is dropped from production builds.
const UiPreviewPage = import.meta.env.DEV
  ? lazy(() => import('@/pages/dev/UiPreviewPage').then((m) => ({ default: m.UiPreviewPage })))
  : null;
const devRoutes: RouteObject[] = UiPreviewPage
  ? [{ path: '_ui', element: <UiPreviewPage />, handle: handle('Design system') }]
  : [];

/** Exported separately so tests can mount the same tree in a memory router. */
export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <Navigate to="/app" replace /> },
      {
        element: <PublicOnlyRoute />,
        children: [
          { path: 'signin', element: <AuthPage mode="signin" />, handle: handle('Sign in') },
          { path: 'signup', element: <AuthPage mode="signup" />, handle: handle('Create account') },
        ],
      },
      {
        element: <ProtectedRoute />,
        children: [{ path: 'app', element: <HomePage />, handle: handle('Home') }],
      },
      ...devRoutes,
      { path: '*', element: <NotFoundPage />, handle: handle('Page not found') },
    ],
  },
];

export const router = createBrowserRouter(routes);
