import { http, HttpResponse } from 'msw';
import type { User } from '@/shared/auth/types';

/**
 * A tiny stateful fake of the auth API (MSW): users in memory and one "session",
 * mirroring the real API's contract (status codes, error codes, error shape).
 * Tests override single endpoints with server.use(...) for edge cases (429, offline…).
 */
interface StoredUser extends User {
  password: string;
}

const users = new Map<string, StoredUser>();
let session: User | null = null;
let nextId = 1;

export const mockDb = {
  reset() {
    users.clear();
    session = null;
    nextId = 1;
  },
  seedUser(email: string, password: string, name = 'Jane Doe'): User {
    const user = { id: String(nextId++), email, name, password, createdAt: '2026-12-03T10:00:00.000Z' };
    users.set(email, user);
    return publicUser(user);
  },
  signIn(email: string) {
    const user = users.get(email);
    if (user) session = publicUser(user);
  },
  /** Simulates the cookie expiring / being cleared behind the app's back. */
  expireSession() {
    session = null;
  },
  get session() {
    return session;
  },
};

const publicUser = ({ password: _password, ...user }: StoredUser): User => user;

export const apiError = (statusCode: number, code: string, message: string, extra: object = {}) =>
  HttpResponse.json(
    { statusCode, code, message, path: '/api', timestamp: new Date().toISOString(), requestId: 'test', ...extra },
    { status: statusCode },
  );

export const handlers = [
  http.post('*/api/auth/signup', async ({ request }) => {
    const body = (await request.json()) as { email: string; name: string; password: string };
    if (users.has(body.email)) return apiError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
    const user = mockDb.seedUser(body.email, body.password, body.name);
    session = user;
    return HttpResponse.json({ user }, { status: 201 });
  }),

  http.post('*/api/auth/signin', async ({ request }) => {
    const body = (await request.json()) as { email: string; password: string };
    const user = users.get(body.email);
    if (!user || user.password !== body.password) {
      return apiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }
    session = publicUser(user);
    return HttpResponse.json({ user: session });
  }),

  http.post('*/api/auth/logout', () => {
    session = null;
    return new HttpResponse(null, { status: 204 });
  }),

  http.get('*/api/users/me', () =>
    session ? HttpResponse.json(session) : apiError(401, 'UNAUTHORIZED', 'Unauthorized'),
  ),
];
