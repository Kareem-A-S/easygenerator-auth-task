import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse, delay } from 'msw';
import { describe, expect, it } from 'vitest';
import { apiError, mockDb } from '../mocks/handlers';
import { server } from '../mocks/server';
import { recordRequests } from '../utils/requests';
import { renderApp } from '../utils/render';

const user = () => userEvent.setup();
const field = (name: RegExp) => screen.getByLabelText(name);
/** The password <input> itself (the checklist is also labelled "Password requirements"). */
const passwordInput = () => screen.getByLabelText('Password', { selector: 'input' });
const submitButton = (name: RegExp) => screen.getByRole('button', { name });

async function openSignUp() {
  const view = renderApp('/signup');
  await screen.findByRole('heading', { level: 1, name: 'Create your account' });
  return view;
}

async function openSignIn() {
  const view = renderApp('/signin');
  await screen.findByRole('heading', { level: 1, name: 'Welcome back' });
  return view;
}

describe('Auth card — validation (client side)', () => {
  it('shows an error when leaving an invalid field, and clears it live while fixing', async () => {
    const u = user();
    await openSignUp();
    await u.type(field(/email/i), 'not-an-email');
    await u.tab();
    expect(await screen.findByText('Email must be a valid email address')).toBeInTheDocument();
    expect(field(/email/i)).toHaveAttribute('aria-invalid', 'true');
    expect(field(/email/i)).toHaveAccessibleDescription('Email must be a valid email address');

    await u.clear(field(/email/i));
    await u.type(field(/email/i), 'jane@example.com');
    await waitFor(() => expect(field(/email/i)).not.toHaveAttribute('aria-invalid'));
  });

  it('applies the brief\'s rules with the backend\'s exact wording', async () => {
    const u = user();
    await openSignUp();
    await u.type(field(/full name/i), 'J1');
    await u.type(passwordInput(), 'abcdefgh');
    await u.tab();
    await u.click(submitButton(/create account/i));
    expect(await screen.findByText('Name must be at least 3 characters')).toBeInTheDocument();
    expect(screen.getByText('Password must contain at least one number')).toBeInTheDocument();
  });

  it('invalid submit focuses the first invalid field in PAGE order (regression: Name registers last)', async () => {
    const u = user();
    renderApp('/signin');
    await screen.findByRole('heading', { level: 1, name: 'Welcome back' });
    await u.click(screen.getByRole('link', { name: 'Create account' })); // Name field appears now
    await screen.findByLabelText(/full name/i);
    await u.type(field(/email/i), 'jane@example.com');
    await u.click(passwordInput());
    await u.keyboard('{Enter}');
    await waitFor(() => expect(field(/full name/i)).toHaveFocus());
  });

  it('live password checklist + strength level', async () => {
    const u = user();
    await openSignUp();
    const rules = screen.getByRole('list', { name: 'Password requirements' });
    await u.type(passwordInput(), 'abc');
    expect(within(rules).getByText(/one letter/i).closest('li')).toHaveAttribute('data-met');
    expect(within(rules).getByText(/one number/i).closest('li')).not.toHaveAttribute('data-met');
    await u.type(passwordInput(), 'defg1!');
    await waitFor(() => expect(screen.getByText('Strong')).toBeInTheDocument());
  });

  it('inputs carry the agreed autocomplete / autocorrect / autocapitalize behaviour', async () => {
    await openSignUp();
    expect(field(/email/i)).toHaveAttribute('autocomplete', 'email');
    expect(field(/email/i)).toHaveAttribute('autocapitalize', 'none');
    expect(field(/email/i)).toHaveAttribute('autocorrect', 'off');
    expect(field(/full name/i)).toHaveAttribute('autocapitalize', 'words');
    expect(passwordInput()).toHaveAttribute('autocomplete', 'new-password');
    expect(passwordInput()).toHaveAttribute('autocorrect', 'off');
  });

  it('show/hide password toggle is an accessible pressed button', async () => {
    const u = user();
    await openSignIn();
    const toggle = screen.getByRole('button', { name: 'Show password' });
    expect(passwordInput()).toHaveAttribute('type', 'password');
    await u.click(toggle);
    expect(passwordInput()).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('Auth card — mode switch', () => {
  it('keeps the email, clears the password, swaps headline and Name field', async () => {
    const u = user();
    const { path } = await openSignIn();
    await u.type(field(/email/i), 'jane@example.com');
    await u.type(passwordInput(), 'secret');
    await u.click(screen.getByRole('link', { name: 'Create account' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Create your account' })).toBeInTheDocument();
    expect(path()).toBe('/signup');
    expect(field(/email/i)).toHaveValue('jane@example.com');
    expect(passwordInput()).toHaveValue('');
    expect(field(/full name/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create account' })).toHaveAttribute('aria-current', 'page');
  });
});

describe('Auth card — talking to the API', () => {
  it('sign-up success → signed in and on /app with the welcome message', async () => {
    const u = user();
    const { path } = await openSignUp();
    await u.type(field(/email/i), 'new@example.com');
    await u.type(field(/full name/i), 'Jane Doe');
    await u.type(passwordInput(), 'Coffee4ever!');
    await u.click(submitButton(/create account/i));

    expect(await screen.findByRole('heading', { level: 1, name: 'Welcome to the application.' })).toBeInTheDocument();
    expect(path()).toBe('/app');
  });

  it('duplicate email → error under Email with a "Sign in instead" link that keeps the email', async () => {
    mockDb.seedUser('taken@example.com', 'Coffee4ever!');
    const u = user();
    const { path } = await openSignUp();
    await u.type(field(/email/i), 'taken@example.com');
    await u.type(field(/full name/i), 'Jane Doe');
    await u.type(passwordInput(), 'Coffee4ever!');
    await u.click(submitButton(/create account/i));

    expect(await screen.findByText(/an account with this email already exists/i)).toBeInTheDocument();
    await waitFor(() => expect(field(/email/i)).toHaveFocus());
    await u.click(screen.getByRole('link', { name: 'Sign in instead' }));
    await screen.findByRole('heading', { level: 1, name: 'Welcome back' });
    expect(path()).toBe('/signin');
    expect(field(/email/i)).toHaveValue('taken@example.com');
  });

  it('wrong password → one generic message on the card', async () => {
    mockDb.seedUser('jane@example.com', 'Coffee4ever!');
    const u = user();
    await openSignIn();
    await u.type(field(/email/i), 'jane@example.com');
    await u.type(passwordInput(), 'Wrong-pass1!');
    await u.click(submitButton(/sign in/i));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
  });

  it('rate limited → calm status notice (role=status, not an alert)', async () => {
    server.use(http.post('*/api/auth/signin', () => apiError(429, 'TOO_MANY_REQUESTS', 'Too many requests')));
    const u = user();
    await openSignIn();
    await u.type(field(/email/i), 'jane@example.com');
    await u.type(passwordInput(), 'whatever');
    await u.click(submitButton(/sign in/i));
    await waitFor(() =>
      expect(screen.getAllByRole('status').some((el) => el.textContent?.includes('Too many attempts'))).toBe(true),
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('server unreachable → friendly message', async () => {
    server.use(http.post('*/api/auth/signin', () => HttpResponse.error()));
    const u = user();
    await openSignIn();
    await u.type(field(/email/i), 'jane@example.com');
    await u.type(passwordInput(), 'whatever');
    await u.click(submitButton(/sign in/i));
    expect(await screen.findByRole('alert')).toHaveTextContent(/can.t reach the server/i);
  });

  it('server validation errors land under the matching field', async () => {
    server.use(
      http.post('*/api/auth/signup', () =>
        apiError(400, 'VALIDATION_ERROR', 'Validation failed', {
          details: [{ field: 'name', messages: ['Name can only contain letters and single spaces between words'] }],
        }),
      ),
    );
    const u = user();
    await openSignUp();
    await u.type(field(/email/i), 'jane@example.com');
    await u.type(field(/full name/i), 'Jane Doe');
    await u.type(passwordInput(), 'Coffee4ever!');
    await u.click(submitButton(/create account/i));
    expect(await screen.findByText('Name can only contain letters and single spaces between words')).toBeInTheDocument();
    await waitFor(() => expect(field(/full name/i)).toHaveFocus());
  });

  it('double submit is blocked: one request, button busy while pending', async () => {
    server.use(
      http.post('*/api/auth/signin', async () => {
        await delay(300);
        return apiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
      }),
    );
    const requests = recordRequests();
    const u = user();
    await openSignIn();
    await u.type(field(/email/i), 'jane@example.com');
    await u.type(passwordInput(), 'whatever');
    await u.click(submitButton(/sign in/i));
    expect(screen.getByRole('button', { name: /signing in/i })).toHaveAttribute('aria-busy', 'true');
    await u.click(screen.getByRole('button', { name: /signing in/i }));
    await screen.findByRole('alert');
    expect(requests.filter((r) => r === 'POST /api/auth/signin')).toHaveLength(1);
  });
});
