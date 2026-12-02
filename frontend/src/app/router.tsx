import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { ProtectedRoute, PublicOnlyRoute } from '@/app/guards/RouteGuards';
import { AuthPage, HomePage, UiPreviewPage } from '@/app/lazy-pages';
import { RootLayout, type RouteHandle } from '@/app/RootLayout';
import { NotFoundPage } from '@/pages/NotFoundPage';

const handle = (title: string): RouteHandle => ({ title });

const devRoutes: RouteObject[] = import.meta.env.DEV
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
          {
            // One persistent page for both URLs: the card morphs between modes instead of
            // remounting. Child routes only provide matching + titles; AuthPage reads the mode.
            element: <AuthPage />,
            children: [
              // element: null = "renders nothing" (explicit, so React Router doesn't warn).
              { path: 'signin', element: null, handle: handle('Sign in') },
              { path: 'signup', element: null, handle: handle('Create account') },
            ],
          },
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
