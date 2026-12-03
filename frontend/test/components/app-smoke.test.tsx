import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ApiError } from '@/shared/api/api-error';
import { authApi } from '@/shared/auth/auth.api';
import { mockDb } from '../mocks/handlers';
import { renderApp } from '../utils/render';

describe('test harness', () => {
  it('real API module → axios → MSW fake API', async () => {
    await expect(authApi.me()).rejects.toBeInstanceOf(ApiError);
    mockDb.seedUser('jane@example.com', 'Coffee4ever!');
    mockDb.signIn('jane@example.com');
    await expect(authApi.me()).resolves.toMatchObject({ email: 'jane@example.com' });
  });

  it('renders the real app: anonymous visitor lands on the sign-in page', async () => {
    const { path } = renderApp('/app');
    expect(await screen.findByRole('heading', { level: 1, name: 'Welcome back' })).toBeInTheDocument();
    expect(path()).toBe('/signin');
  });
});
