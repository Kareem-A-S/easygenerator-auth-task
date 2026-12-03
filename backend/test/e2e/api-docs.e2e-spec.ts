import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';

/**
 * Boots the app with a given API_DOCS_ENABLED value. The env is read when AppModule is
 * imported, so each app is loaded in its own module registry after the env is set.
 */
async function bootWithDocs(enabled: 'true' | 'false'): Promise<NestExpressApplication> {
  const previous = process.env.API_DOCS_ENABLED;
  process.env.API_DOCS_ENABLED = enabled;
  let app!: NestExpressApplication;
  await jest.isolateModulesAsync(async () => {
    const { createTestApp } = await import('../utils/create-test-app');
    app = await createTestApp();
  });
  if (previous === undefined) delete process.env.API_DOCS_ENABLED;
  else process.env.API_DOCS_ENABLED = previous;
  return app;
}

describe('API docs (e2e)', () => {
  describe('enabled', () => {
    let app: NestExpressApplication;
    beforeAll(async () => {
      app = await bootWithDocs('true');
    });
    afterAll(() => app.close());

    it('GET /api/docs serves the Swagger UI', async () => {
      const res = await request(app.getHttpServer()).get('/api/docs').redirects(1).expect(200);
      expect(res.headers['content-type']).toContain('text/html');
      expect(res.text).toContain('swagger-ui');
    });

    it('the OpenAPI document lists every endpoint', async () => {
      const res = await request(app.getHttpServer()).get('/api/docs-json').expect(200);
      expect(Object.keys(res.body.paths)).toEqual(
        expect.arrayContaining([
          '/api/auth/signup',
          '/api/auth/signin',
          '/api/auth/logout',
          '/api/users/me',
          '/api/health',
          '/api/ready',
        ]),
      );
    });
  });

  describe('disabled', () => {
    let app: NestExpressApplication;
    beforeAll(async () => {
      app = await bootWithDocs('false');
    });
    afterAll(() => app.close());

    it('GET /api/docs and the OpenAPI document → 404', async () => {
      await request(app.getHttpServer()).get('/api/docs').expect(404);
      await request(app.getHttpServer()).get('/api/docs-json').expect(404);
    });
  });
});
