import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { queryClient } from '@/shared/api/query-client';
import { AUTH_CHANNEL } from '@/shared/auth/session-events';
import { mockDb } from '../mocks/handlers';
import { recordRequests } from '../utils/requests';
import { renderApp } from '../utils/render';

/** The password <input> itself (the checklist is also labelled "Password requirements"). */
const passwordInput = () => screen.getByLabelText('Password', { selector: 'input' });
const heading = (name: string) => screen.findByRole('heading', { level: 1, name });

function signedInAs(email = 'jane@example.com', name = 'Jane Doe') {
  mockDb.seedUser(email, 'Coffee4ever!', name);
  mockDb.signIn(email);
}

describe('Routing & guards', () => {
  it('while checking the session: accessible spinner, no flash of the sign-in form, no premature title', async () => {
    renderApp('/app');
    expect(screen.getByText('Checking your session')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Welcome back' })).not.toBeInTheDocument();
    expect(document.title).toBe('easygenerator');
    await heading('Welcome back');
  });

  it('anonymous /app → /signin, remembering where they were heading', async () => {
    const { path, router } = renderApp('/app');
    await heading('Welcome back');
    expect(path()).toBe('/signin');
    expect((router.state.location.state as { from?: string }).from).toBe('/app');
    await waitFor(() => expect(document.title).toBe('Sign in · easygenerator'));
  });

  it('/ → /app → /signin when anonymous', async () => {
    const { path } = renderApp('/');
    await heading('Welcome back');
    expect(path()).toBe('/signin');
  });

  it('unknown route → 404 page with title', async () => {
    renderApp('/definitely/not/here');
    await heading('Page not found');
    await waitFor(() => expect(document.title).toBe('Page not found · easygenerator'));
  });

  it('signed-in user opening /signin or /signup goes to /app', async () => {
    signedInAs();
    for (const entry of ['/signin', '/signup']) {
      const { path, unmount } = renderApp(entry);
      await heading('Welcome to the application.');
      expect(path()).toBe('/app');
      unmount();
      queryClient.clear();
    }
  });

  it('deep link survives sign-in: /app?tab=x#y → sign in → /app?tab=x#y', async () => {
    mockDb.seedUser('jane@example.com', 'Coffee4ever!');
    const u = userEvent.setup();
    const { router } = renderApp('/app?tab=x#y');
    await heading('Welcome back');
    await u.type(screen.getByLabelText(/email/i), 'jane@example.com');
    await u.type(passwordInput(), 'Coffee4ever!');
    await u.click(screen.getByRole('button', { name: /sign in/i }));
    await heading('Welcome to the application.');
    const { pathname, search, hash } = router.state.location;
    expect(`${pathname}${search}${hash}`).toBe('/app?tab=x#y');
  });

  it('malicious "from" state cannot redirect off-site', async () => {
    signedInAs();
    const { path } = renderApp({ pathname: '/signin', state: { from: '//evil.com/phish' } });
    await heading('Welcome to the application.');
    expect(path()).toBe('/app');
  });

  it('every page has a skip link to #main', async () => {
    renderApp('/signin');
    await heading('Welcome back');
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main');
    expect(document.getElementById('main')).not.toBeNull();
  });
});

describe('Session', () => {
  it('reload restores the session from the cookie (GET /users/me) without a second sign-in', async () => {
    signedInAs();
    const requests = recordRequests();
    renderApp('/app');
    await heading('Welcome to the application.');
    expect(requests).toEqual(['GET /api/users/me']);
  });

  it('sign-up seeds the session directly: no extra /users/me call after it', async () => {
    const u = userEvent.setup();
    renderApp('/signup');
    await heading('Create your account');
    const requests = recordRequests();
    await u.type(screen.getByLabelText(/email/i), 'new@example.com');
    await u.type(screen.getByLabelText(/full name/i), 'Jane Doe');
    await u.type(passwordInput(), 'Coffee4ever!');
    await u.click(screen.getByRole('button', { name: /create account/i }));
    await heading('Welcome to the application.');
    expect(requests).toEqual(['POST /api/auth/signup']);
  });

  it('expiry: a 401 while signed in ends the session calmly ("Your session ended")', async () => {
    signedInAs();
    const { path } = renderApp('/app');
    await heading('Welcome to the application.');
    mockDb.expireSession();
    await act(() => queryClient.invalidateQueries({ queryKey: ['session'] }));
    expect(await screen.findByText('Your session ended', {}, { timeout: 3000 })).toBeInTheDocument();
    await waitFor(() => expect(path()).toBe('/signin'));
  });

  it('another tab signing out signs this tab out too', async () => {
    signedInAs();
    const { path } = renderApp('/app');
    await heading('Welcome to the application.');
    const otherTab = new BroadcastChannel(AUTH_CHANNEL);
    otherTab.postMessage({ type: 'signed-out' });
    expect(await screen.findByText('You signed out in another tab.', {}, { timeout: 3000 })).toBeInTheDocument();
    await waitFor(() => expect(path()).toBe('/signin'));
    otherTab.close();
  });
});
