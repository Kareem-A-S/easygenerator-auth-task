import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSession } from '@/shared/auth/session';
import { safeRedirectPath } from '@/shared/lib/safe-redirect';
import { FullPageSpinner } from '@/shared/ui/spinner/FullPageSpinner';

/** Location state carried from a protected page to the sign-in page. */
export interface RedirectState {
  from?: string;
}

/** Signed-in only. Anonymous visitors go to /signin, remembering where they were heading. */
export function ProtectedRoute() {
  const { status } = useSession();
  const location = useLocation();

  if (status === 'loading') return <FullPageSpinner label="Checking your session" />;
  if (status === 'anonymous') {
    const from = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/signin" replace state={{ from } satisfies RedirectState} />;
  }
  return <Outlet />;
}

/** Signed-out only (sign-in / sign-up). Signed-in users continue to where they were heading. */
export function PublicOnlyRoute() {
  const { status } = useSession();
  const location = useLocation();

  if (status === 'loading') return <FullPageSpinner label="Checking your session" />;
  if (status === 'authenticated') {
    const from = (location.state as RedirectState | null)?.from;
    return <Navigate to={safeRedirectPath(from)} replace />;
  }
  return <Outlet />;
}
