import { getConnectionToken } from '@nestjs/mongoose';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Connection } from 'mongoose';
import request from 'supertest';
import { createTestApp } from '../utils/create-test-app';

/** Own app instance: closing its DB connection can't affect the other suites. */
describe('Readiness when MongoDB is unreachable (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createTestApp();
    await app.get<Connection>(getConnectionToken()).close();
  });
  afterAll(() => app.close());

  it('/api/health stays 200 (liveness must not restart the container for a DB blip)', async () => {
    await request(app.getHttpServer()).get('/api/health').expect(200);
  });

  it('/api/ready → 503 in the uniform shape, no internals leaked', async () => {
    const res = await request(app.getHttpServer()).get('/api/ready').expect(503);
    expect(res.body).toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
      message: 'Service temporarily unavailable',
    });
    expect(JSON.stringify(res.body)).not.toMatch(/mongo|27017|Mongoose/i);
  });
});
