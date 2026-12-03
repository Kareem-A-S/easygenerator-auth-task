/**
 * Environment for the e2e suite. Applied by global-setup BEFORE the app module is
 * imported (ConfigModule validates env at import time). TRUST_PROXY=1 lets each test
 * act as a distinct client via X-Forwarded-For, so rate-limit counters never collide.
 */
export const TEST_ENV: Record<string, string> = {
  NODE_ENV: 'test',
  JWT_SECRET: 'e2e-test-secret-that-is-at-least-32-chars-long',
  JWT_EXPIRES_IN: '1h',
  CORS_ORIGINS: 'http://localhost:5173',
  COOKIE_SECURE: 'false',
  TRUST_PROXY: '1',
  THROTTLE_TTL_MS: '60000',
  THROTTLE_LIMIT: '100',
  AUTH_THROTTLE_TTL_MS: '60000',
  AUTH_SIGNIN_LIMIT: '5',
  AUTH_SIGNUP_LIMIT: '5',
  LOG_LEVEL: 'silent',
};
