import { JwtService } from '@nestjs/jwt';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { JWT_AUDIENCE, JWT_ISSUER } from '../../src/shared/auth/auth.constants';
import { createTestApp } from '../utils/create-test-app';
import {
  authCookie,
  clientIp,
  rawSetCookie,
  signUp,
  uniqueEmail,
  VALID_PASSWORD,
} from '../utils/helpers';

describe('Auth flow (e2e)', () => {
  let app: NestExpressApplication;
  const http = () => request(app.getHttpServer());
  const signIn = (email: string, password: string) =>
    http().post('/api/auth/signin').set('X-Forwarded-For', clientIp()).send({ email, password });
  const jwt = () => new JwtService({ secret: process.env.JWT_SECRET });

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(() => app.close());

  describe('sign-up', () => {
    it('201, normalises input, never returns the token or hash in the body', async () => {
      const email = uniqueEmail();
      const { res } = await signUp(app, { email: `  ${email.toUpperCase()} `, name: '  Jane    Doe ' });
      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        user: { id: expect.any(String), email, name: 'Jane Doe', createdAt: expect.any(String) },
      });
      expect(JSON.stringify(res.body)).not.toMatch(/token|passwordHash/i);
    });

    it('sets an httpOnly, SameSite=Strict cookie scoped to /api with a 1h lifetime', async () => {
      const { res } = await signUp(app);
      const cookie = rawSetCookie(res);
      expect(cookie).toMatch(/HttpOnly/);
      expect(cookie).toMatch(/SameSite=Strict/);
      expect(cookie).toMatch(/Path=\/api/);
      expect(cookie).toMatch(/Max-Age=3600/);
    });

    it('duplicate email → 409 EMAIL_TAKEN', async () => {
      const { body } = await signUp(app);
      const { res } = await signUp(app, { email: body.email });
      expect(res.status).toBe(409);
      expect(res.body.code).toBe('EMAIL_TAKEN');
    });

    it('race: 10 concurrent sign-ups with one email → exactly one 201, the rest 409 (no 500)', async () => {
      const email = uniqueEmail('race');
      const results = await Promise.all(Array.from({ length: 10 }, () => signUp(app, { email })));
      const statuses = results.map((r) => r.res.status).sort();
      expect(statuses.filter((s) => s === 201)).toHaveLength(1);
      expect(statuses.filter((s) => s === 409)).toHaveLength(9);
    });
  });

  describe('sign-in', () => {
    it('valid credentials → 200 + cookie (email is case/space-insensitive)', async () => {
      const { body } = await signUp(app);
      const res = await signIn(`  ${body.email.toUpperCase()} `, VALID_PASSWORD);
      expect(res.status).toBe(200);
      expect(rawSetCookie(res)).toMatch(/HttpOnly/);
    });

    it('wrong password and unknown email → identical 401 (no account enumeration)', async () => {
      const { body } = await signUp(app);
      const wrong = await signIn(body.email, 'Wrong-pass1!');
      const unknown = await signIn(uniqueEmail('ghost'), 'Wrong-pass1!');
      expect(wrong.status).toBe(401);
      expect(unknown.status).toBe(401);
      expect(wrong.body.code).toBe('INVALID_CREDENTIALS');
      expect(unknown.body.message).toBe(wrong.body.message);
    });
  });

  describe('protected endpoint GET /api/users/me', () => {
    it('no credentials → 401', async () => {
      await http().get('/api/users/me').expect(401);
    });

    it('with the cookie → 200 public profile', async () => {
      const { cookie, body } = await signUp(app);
      const res = await http().get('/api/users/me').set('Cookie', cookie).expect(200);
      expect(res.body.email).toBe(body.email);
      expect(res.body).not.toHaveProperty('passwordHash');
    });

    it('with a Bearer token (non-browser fallback) → 200', async () => {
      const { cookie } = await signUp(app);
      const token = cookie.replace('access_token=', '');
      await http().get('/api/users/me').set('Authorization', `Bearer ${token}`).expect(200);
    });

    describe('rejects forged or invalid tokens', () => {
      const payload = { sub: '6750a1f0c2b9e4a1d3f0a9b1', email: 'x@y.z' };

      it('tampered signature → 401', async () => {
        const { cookie } = await signUp(app);
        await http().get('/api/users/me').set('Cookie', `${cookie.slice(0, -2)}xx`).expect(401);
      });

      it('alg=none (unsigned) → 401', async () => {
        const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
        const unsigned = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ ...payload, iss: JWT_ISSUER, aud: JWT_AUDIENCE })}.`;
        await http().get('/api/users/me').set('Cookie', `access_token=${unsigned}`).expect(401);
      });

      it('signed with another secret → 401', async () => {
        const forged = new JwtService({ secret: 'x'.repeat(40) }).sign(payload, {
          issuer: JWT_ISSUER,
          audience: JWT_AUDIENCE,
        });
        await http().get('/api/users/me').set('Cookie', `access_token=${forged}`).expect(401);
      });

      it('expired → 401', async () => {
        const expired = jwt().sign(
          { ...payload, iat: 1_000, exp: 2_000 },
          { issuer: JWT_ISSUER, audience: JWT_AUDIENCE },
        );
        await http().get('/api/users/me').set('Cookie', `access_token=${expired}`).expect(401);
      });

      it('wrong audience → 401', async () => {
        const token = jwt().sign(payload, { issuer: JWT_ISSUER, audience: 'another-app', expiresIn: '5m' });
        await http().get('/api/users/me').set('Cookie', `access_token=${token}`).expect(401);
      });

      it('valid token for a malformed user id → 404, never 500', async () => {
        const token = jwt().sign(
          { sub: 'not-an-object-id', email: 'x@y.z' },
          { issuer: JWT_ISSUER, audience: JWT_AUDIENCE, expiresIn: '5m' },
        );
        const res = await http().get('/api/users/me').set('Cookie', `access_token=${token}`).expect(404);
        expect(res.body.code).toBe('USER_NOT_FOUND');
      });
    });
  });

  describe('logout', () => {
    it('204 and clears the cookie with matching attributes', async () => {
      const { cookie } = await signUp(app);
      const res = await http().post('/api/auth/logout').set('Cookie', cookie).expect(204);
      const cleared = rawSetCookie(res);
      expect(cleared).toMatch(/^access_token=;/);
      expect(cleared).toMatch(/Expires=Thu, 01 Jan 1970/);
      expect(cleared).toMatch(/Path=\/api/);
    });

    it('works without a session (idempotent)', async () => {
      await http().post('/api/auth/logout').expect(204);
    });
  });

  it('full journey: sign up → me → logout → sign in → me', async () => {
    const { body, cookie } = await signUp(app);
    await http().get('/api/users/me').set('Cookie', cookie).expect(200);
    await http().post('/api/auth/logout').set('Cookie', cookie).expect(204);
    const res = await signIn(body.email, VALID_PASSWORD).expect(200);
    const me = await http().get('/api/users/me').set('Cookie', authCookie(res)).expect(200);
    expect(me.body.name).toBe('Jane Doe');
  });
});
