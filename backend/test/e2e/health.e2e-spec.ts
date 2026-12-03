import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createTestApp } from '../utils/create-test-app';

describe('Health (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health → 200 { status: "ok" } (liveness never touches the DB)', async () => {
    const res = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('GET /api/ready → 200 with mongodb up (readiness pings the in-memory DB)', async () => {
    const res = await request(app.getHttpServer()).get('/api/ready').expect(200);
    expect(res.body.info.mongodb.status).toBe('up');
  });

  it('health endpoints are never rate limited', async () => {
    const codes = await Promise.all(
      Array.from({ length: 30 }, () => request(app.getHttpServer()).get('/api/health')),
    );
    expect(codes.every((r) => r.status === 200)).toBe(true);
  });
});
