import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createTestApp } from '../utils/create-test-app';
import { clientIp, uniqueEmail, VALID_PASSWORD } from '../utils/helpers';

describe('Errors & validation (e2e)', () => {
  let app: NestExpressApplication;
  const post = (url: string, body: unknown) =>
    request(app.getHttpServer()).post(url).set('X-Forwarded-For', clientIp()).send(body as object);

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(() => app.close());

  const expectErrorShape = (body: Record<string, unknown>) =>
    expect(body).toEqual(
      expect.objectContaining({
        statusCode: expect.any(Number),
        code: expect.any(String),
        message: expect.any(String),
        path: expect.any(String),
        timestamp: expect.any(String),
        requestId: expect.any(String),
      }),
    );

  it('unknown route → 404 in the uniform shape', async () => {
    const res = await request(app.getHttpServer()).get('/api/does-not-exist').expect(404);
    expectErrorShape(res.body);
    expect(res.body.code).toBe('NOT_FOUND');
  });

  it('malformed JSON → 400 "Malformed request" (no parser internals)', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/signin')
      .set('X-Forwarded-For', clientIp())
      .set('Content-Type', 'application/json')
      .send('{bad json')
      .expect(400);
    expectErrorShape(res.body);
    expect(res.body.message).toBe('Malformed request');
  });

  it('body over 10 kB → 413', async () => {
    const res = await post('/api/auth/signin', { email: 'a'.repeat(20_000) }).expect(413);
    expect(res.body.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('validation → 400 with a message per field', async () => {
    const res = await post('/api/auth/signup', { email: 'bad', name: 'Jo', password: 'short' }).expect(400);
    expectErrorShape(res.body);
    expect(res.body.code).toBe('VALIDATION_ERROR');
    const fields = res.body.details.map((d: { field: string }) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['email', 'name', 'password']));
  });

  describe('password rules from the brief', () => {
    it.each(['abcdefgh', 'abcdefg1', '1234567!', 'abc1!'])('weak password %j → 400', async (password) => {
      await post('/api/auth/signup', { email: uniqueEmail(), name: 'Jane Doe', password }).expect(400);
    });

    it('73-character password → 400 (bcrypt truncation guard)', async () => {
      await post('/api/auth/signup', {
        email: uniqueEmail(),
        name: 'Jane Doe',
        password: 'a1!'.repeat(25),
      }).expect(400);
    });
  });

  describe('name rule', () => {
    it.each(['Jane2', 'Jane!', 'Jane-Doe', '<b>Jane</b>'])('%j → 400', async (name) => {
      await post('/api/auth/signup', { email: uniqueEmail(), name, password: VALID_PASSWORD }).expect(400);
    });

    it.each(['José Núñez', 'كريم شعلان'])('%j → 201', async (name) => {
      await post('/api/auth/signup', { email: uniqueEmail(), name, password: VALID_PASSWORD }).expect(201);
    });
  });

  describe('NoSQL injection & mass assignment', () => {
    it.each([
      [{ email: { $ne: null }, password: 'x' }],
      [{ email: 'a@b.co', password: { $gt: '' } }],
      [{ email: { $regex: '.*' }, password: { $ne: null } }],
    ])('operator payload %j on sign-in → 400, never 200', async (body) => {
      await post('/api/auth/signin', body).expect(400);
    });

    it('extra field (role: "admin") → 400 naming the field', async () => {
      const res = await post('/api/auth/signup', {
        email: uniqueEmail(),
        name: 'Jane Doe',
        password: VALID_PASSWORD,
        role: 'admin',
      }).expect(400);
      expect(res.body.details).toEqual(expect.arrayContaining([expect.objectContaining({ field: 'role' })]));
    });
  });
});
