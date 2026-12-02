import { useSession } from '@/shared/auth/session';

/** Protected app page. STUB for 2d: top bar, headline animation and cards arrive in 2g. */
export function HomePage() {
  const { user } = useSession();
  return (
    <main id="main" tabIndex={-1}>
      <h1>Welcome to the application.</h1>
      <p>Signed in as {user?.name}</p>
    </main>
  );
}
