import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createTestApp } from '../utils/create-test-app';
import { clientIp, uniqueEmail, VALID_PASSWORD } from '../utils/helpers';

describe('HTTP security layer (e2e)', () => {
  let app: NestExpressApplication;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(() => app.close());

  describe('helmet headers', () => {
    it('sends security headers and hides the framework', async () => {
      const res = await http().get('/api/health');
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['content-security-policy']).toContain("default-src 'self'");
      expect(res.headers['x-frame-options']).toBeDefined();
      expect(res.headers['x-powered-by']).toBeUndefined();
    });
  });

  describe('request ids', () => {
    it('generates one when absent', async () => {
      const res = await http().get('/api/health');
      expect(res.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
    });

    it('echoes a safe incoming id (log correlation across services)', async () => {
      const res = await http().get('/api/health').set('x-request-id', 'trace-abc_123');
      expect(res.headers['x-request-id']).toBe('trace-abc_123');
    });

    it('replaces an unsafe id (no log/header injection)', async () => {
      const res = await http().get('/api/health').set('x-request-id', 'bad id<script>');
      expect(res.headers['x-request-id']).not.toContain('script');
    });
  });

  describe('CORS allow-list', () => {
    it('allowed origin gets ACAO + credentials', async () => {
      const res = await http().get('/api/health').set('Origin', 'http://localhost:5173');
      expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
      expect(res.headers['access-control-allow-credentials']).toBe('true');
    });

    it('foreign origin gets no ACAO (browser blocks the response)', async () => {
      const res = await http().get('/api/health').set('Origin', 'https://evil.example');
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('foreign preflight is not approved', async () => {
      const res = await http()
        .options('/api/auth/signin')
        .set('Origin', 'https://evil.example')
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'content-type');
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    });
  });

  describe('CSRF: JSON-only request bodies', () => {
    it.each([
      ['application/x-www-form-urlencoded', 'email=a%40b.co&name=Attacker&password=Coffee4ever!'],
      ['text/plain', '{"email":"a@b.co","password":"x"}'],
    ])('%s body → 415 and no cookie (what HTML forms can send)', async (type, body) => {
      const res = await http()
        .post('/api/auth/signup')
        .set('X-Forwarded-For', clientIp())
        .set('Content-Type', type)
        .send(body);
      expect(res.status).toBe(415);
      expect(res.body.code).toBe('UNSUPPORTED_MEDIA_TYPE');
      expect(res.headers['set-cookie']).toBeUndefined();
    });

    it('multipart form → 415', async () => {
      const res = await http()
        .post('/api/auth/signin')
        .set('X-Forwarded-For', clientIp())
        .field('email', 'a@b.co')
        .field('password', 'x');
      expect(res.status).toBe(415);
    });

    it('JSON with charset is accepted', async () => {
      const res = await http()
        .post('/api/auth/signup')
        .set('X-Forwarded-For', clientIp())
        .set('Content-Type', 'application/json; charset=utf-8')
        .send(JSON.stringify({ email: uniqueEmail(), name: 'Jane Doe', password: VALID_PASSWORD }));
      expect(res.status).toBe(201);
    });

    it('regression: GET with a stray JSON content-type is not 415', async () => {
      await http().get('/api/users/me').set('Content-Type', 'application/json').expect(401);
    });

    it('regression: body-less POST without content-type (browser logout) is not 415', async () => {
      await http().post('/api/auth/logout').expect(204);
    });
  });
});
