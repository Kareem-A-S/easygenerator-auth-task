import { MongoMemoryServer } from 'mongodb-memory-server';
import { TEST_ENV } from './test-env';

/**
 * Runs once before the e2e suite: starts an isolated in-memory MongoDB and sets
 * the test env. Never touches a developer's database or running backend.
 * (Tests run in-band, so process.env set here is visible to every test file.)
 */
export default async function globalSetup(): Promise<void> {
  const mongod = await MongoMemoryServer.create();
  (globalThis as { __MONGOD__?: MongoMemoryServer }).__MONGOD__ = mongod;

  Object.assign(process.env, TEST_ENV, {
    MONGODB_URI: `${mongod.getUri()}easygenerator-e2e`,
  });
}
