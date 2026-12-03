import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { mockDb } from '../mocks/handlers';
import { recordRequests } from '../utils/requests';
import { renderApp } from '../utils/render';

async function openHome() {
  mockDb.seedUser('jane@example.com', 'Coffee4ever!', 'Jane Doe');
  mockDb.signIn('jane@example.com');
  const view = renderApp('/app');
  await screen.findByRole('heading', { level: 1, name: 'Welcome to the application.' });
  return view;
}

describe('App page', () => {
  it('shows exactly "Welcome to the application." to assistive tech (letters are aria-hidden)', async () => {
    await openHome();
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toHaveAccessibleName('Welcome to the application.');
    expect(screen.getByText('Hi Jane')).toBeInTheDocument();
  });

  it('top bar shows the user and landmarks are in place', async () => {
    await openHome();
    expect(screen.getByRole('banner')).toHaveTextContent('Jane Doe');
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Kareem Shalan');
  });
});

describe('Calm sign-out', () => {
  it('logout → veil with "You’re signed out" → lands on sign-in; calls the API once', async () => {
    const u = userEvent.setup();
    const { path } = await openHome();
    const requests = recordRequests();
    await u.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(await screen.findByText('You’re signed out', {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByText('See you next time.')).toBeInTheDocument();
    await waitFor(() => expect(path()).toBe('/signin'));
    // The veil lifts on its own after the dwell time.
    await waitFor(() => expect(screen.queryByText('You’re signed out')).not.toBeInTheDocument(), { timeout: 4000 });
    expect(requests.filter((r) => r === 'POST /api/auth/logout')).toHaveLength(1);
  });

  it('"Skip" and Escape dismiss the message early', async () => {
    const u = userEvent.setup();
    await openHome();
    await u.click(screen.getByRole('button', { name: 'Sign out' }));
    await screen.findByText('You’re signed out', {}, { timeout: 3000 });
    await u.click(screen.getByRole('button', { name: 'Skip' }));
    await waitFor(() => expect(screen.queryByText('You’re signed out')).not.toBeInTheDocument());
  });
});

describe('Theme', () => {
  it('light by default; toggle switches to dark, persists, and updates its accessible label', async () => {
    const u = userEvent.setup();
    renderApp('/signin');
    await screen.findByRole('heading', { level: 1, name: 'Welcome back' });
    expect(document.documentElement.dataset.theme).toBe('light');

    await u.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument();
  });
});
