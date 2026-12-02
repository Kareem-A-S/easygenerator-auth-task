import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { ProtectedRoute, PublicOnlyRoute } from '@/app/guards/RouteGuards';
import { RootLayout, type RouteHandle } from '@/app/RootLayout';
import { AuthPage } from '@/features/auth/presentation/AuthPage';
import { HomePage } from '@/features/home/presentation/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';

const handle = (title: string): RouteHandle => ({ title });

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
      { path: '*', element: <NotFoundPage />, handle: handle('Page not found') },
    ],
  },
];

export const router = createBrowserRouter(routes);
