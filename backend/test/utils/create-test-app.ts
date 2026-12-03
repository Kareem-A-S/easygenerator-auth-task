import { getConnectionToken } from '@nestjs/mongoose';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { Connection } from 'mongoose';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';

/**
 * Boots the REAL application (same modules, same global pipes/filters/middleware
 * via configureApp) against the in-memory MongoDB from global-setup.
 */
export async function createTestApp(): Promise<NestExpressApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({ bufferLogs: true });
  configureApp(app);
  await app.init();
  await app.get<Connection>(getConnectionToken()).syncIndexes(); // unique email index ready before tests
  return app;
}

/** Empties collections between tests (keeps indexes, unlike dropDatabase). */
export async function resetDatabase(app: NestExpressApplication): Promise<void> {
  const connection = app.get<Connection>(getConnectionToken());
  await Promise.all(
    Object.values(connection.collections).map((collection) => collection.deleteMany({})),
  );
}
