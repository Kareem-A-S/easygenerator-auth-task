import { Suspense, useEffect } from 'react';
import { Outlet, ScrollRestoration, useMatches } from 'react-router-dom';
import { useSession } from '@/shared/auth/session';
import { SignOutOverlay } from '@/shared/auth/SignOutOverlay';
import { FullPageSpinner } from '@/shared/ui/spinner/FullPageSpinner';

const APP_NAME = 'easygenerator';

/** Route metadata declared on each route via `handle`. */
export interface RouteHandle {
  title?: string;
}

/**
 * App shell for every route: per-route document titles, a skip link, and a
 * polite live region so screen-reader users hear when the page changes.
 */
export function RootLayout() {
  const matches = useMatches();
  const { status } = useSession();
  const routeTitle = [...matches]
    .reverse()
    .map((match) => (match.handle as RouteHandle | undefined)?.title)
    .find(Boolean);
  // While the guards are still deciding where the user lands, don't title or
  // announce a page they may never see (e.g. "Home" before redirecting to sign-in).
  const title = status === 'loading' ? undefined : routeTitle;

  // document.title is an external system → effect. The announcement is derived during render.
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
  }, [title]);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Suspense fallback={<FullPageSpinner />}>
        <Outlet />
      </Suspense>
      <div className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
        {title ?? ''}
      </div>
      <SignOutOverlay />
      <ScrollRestoration />
    </>
  );
}
