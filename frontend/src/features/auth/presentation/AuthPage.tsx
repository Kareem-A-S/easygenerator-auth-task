import { Link } from 'react-router-dom';

export type AuthMode = 'signin' | 'signup';

/**
 * Sign-in / sign-up page. STUB for 2d (routing): the morphing auth card,
 * animated background and forms arrive in 2e–2f.
 */
export function AuthPage({ mode }: { mode: AuthMode }) {
  const isSignIn = mode === 'signin';
  return (
    <main id="main" tabIndex={-1}>
      <h1>{isSignIn ? 'Sign in' : 'Create your account'}</h1>
      <p>
        {isSignIn ? 'New here? ' : 'Already have an account? '}
        <Link to={isSignIn ? '/signup' : '/signin'}>{isSignIn ? 'Create an account' : 'Sign in'}</Link>
      </p>
    </main>
  );
}
