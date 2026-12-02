import { Link } from 'react-router-dom';

/** 404. Styled in 2e. */
export function NotFoundPage() {
  return (
    <main id="main" tabIndex={-1}>
      <h1>Page not found</h1>
      <p>The page you’re looking for doesn’t exist or has moved.</p>
      <Link to="/app">Go to the app</Link>
    </main>
  );
}
