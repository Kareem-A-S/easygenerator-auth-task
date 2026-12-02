import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';

describe('Health (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    // Lightweight smoke placeholder — expand once Mongo is available in CI.
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [],
      providers: [],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('boots the Nest testing module', () => {
    expect(app).toBeDefined();
  });

  it('responds via supertest when a route exists', async () => {
    await request(app.getHttpServer()).get('/').expect(404);
  });
});
