import type { NestExpressApplication } from '@nestjs/platform-express';
import request, { type Response } from 'supertest';

let ipCounter = 0;

/** A fresh fake client IP per call → its own rate-limit counter (TRUST_PROXY=1 in tests). */
export function clientIp(): string {
  ipCounter += 1;
  return `10.${(ipCounter >> 16) & 255}.${(ipCounter >> 8) & 255}.${ipCounter & 255}`;
}

let emailCounter = 0;
export function uniqueEmail(prefix = 'user'): string {
  emailCounter += 1;
  return `${prefix}.${Date.now()}.${emailCounter}@example.com`;
}

export const VALID_PASSWORD = 'Coffee4ever!';

/** Extracts `access_token=…` from a response's Set-Cookie header (for follow-up requests). */
export function authCookie(res: Response): string {
  const header = res.headers['set-cookie'] as unknown as string[] | undefined;
  const cookie = header?.find((c) => c.startsWith('access_token='));
  if (!cookie) throw new Error('No access_token cookie in response');
  return cookie.split(';')[0]!;
}

export function rawSetCookie(res: Response): string {
  const header = res.headers['set-cookie'] as unknown as string[] | undefined;
  return header?.find((c) => c.startsWith('access_token=')) ?? '';
}

/** Signs up a user from a fresh IP; returns the response and the auth cookie. */
export async function signUp(
  app: NestExpressApplication,
  overrides: Partial<{ email: string; name: string; password: string }> = {},
) {
  const body = { email: uniqueEmail(), name: 'Jane Doe', password: VALID_PASSWORD, ...overrides };
  const res = await request(app.getHttpServer())
    .post('/api/auth/signup')
    .set('X-Forwarded-For', clientIp())
    .send(body);
  return { res, body, cookie: res.status === 201 ? authCookie(res) : '' };
}
