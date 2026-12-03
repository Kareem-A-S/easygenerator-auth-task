import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createTestApp } from '../utils/create-test-app';
import { clientIp, uniqueEmail, VALID_PASSWORD } from '../utils/helpers';

const SIGNIN_LIMIT = Number(process.env.AUTH_SIGNIN_LIMIT); // 5 in test env
const SIGNUP_LIMIT = Number(process.env.AUTH_SIGNUP_LIMIT); // 5 in test env

describe('Rate limiting (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(() => app.close());

  it(`sign-in: ${SIGNIN_LIMIT} attempts allowed per IP per window, then 429 with Retry-After`, async () => {
    const ip = clientIp();
    const statuses: number[] = [];
    let last: request.Response | undefined;
    for (let i = 0; i <= SIGNIN_LIMIT; i++) {
      last = await request(app.getHttpServer())
        .post('/api/auth/signin')
        .set('X-Forwarded-For', ip)
        .send({ email: 'nobody@example.com', password: 'Wrong-pass1!' });
      statuses.push(last.status);
    }
    expect(statuses.slice(0, SIGNIN_LIMIT).every((s) => s === 401)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
    expect(Number(last!.headers['retry-after'])).toBeGreaterThan(0);
    expect(last!.body).toMatchObject({ code: 'TOO_MANY_REQUESTS', message: expect.any(String) });
  });

  it('successful sign-ins count too (otherwise an attacker could "reset" with their own account)', async () => {
    const ip = clientIp();
    const email = uniqueEmail();
    await request(app.getHttpServer())
      .post('/api/auth/signup')
      .set('X-Forwarded-For', clientIp())
      .send({ email, name: 'Jane Doe', password: VALID_PASSWORD })
      .expect(201);
    const statuses: number[] = [];
    for (let i = 0; i <= SIGNIN_LIMIT; i++) {
      const res = await request(app.getHttpServer())
        .post('/api/auth/signin')
        .set('X-Forwarded-For', ip)
        .send({ email, password: VALID_PASSWORD });
      statuses.push(res.status);
    }
    expect(statuses.at(-1)).toBe(429);
  });

  it(`sign-up: ${SIGNUP_LIMIT} per IP per window, then 429`, async () => {
    const ip = clientIp();
    const statuses: number[] = [];
    for (let i = 0; i <= SIGNUP_LIMIT; i++) {
      const res = await request(app.getHttpServer())
        .post('/api/auth/signup')
        .set('X-Forwarded-For', ip)
        .send({ email: uniqueEmail(), name: 'Jane Doe', password: VALID_PASSWORD });
      statuses.push(res.status);
    }
    expect(statuses.slice(0, SIGNUP_LIMIT).every((s) => s === 201)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
  });

  it('counters are per client: one blocked IP does not block another', async () => {
    const blocked = clientIp();
    for (let i = 0; i <= SIGNIN_LIMIT; i++) {
      await request(app.getHttpServer())
        .post('/api/auth/signin')
        .set('X-Forwarded-For', blocked)
        .send({ email: 'nobody@example.com', password: 'x' });
    }
    await request(app.getHttpServer())
      .post('/api/auth/signin')
      .set('X-Forwarded-For', clientIp())
      .send({ email: 'nobody@example.com', password: 'x' })
      .expect(401);
  });
});
