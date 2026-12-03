import { NodeEnv, validateEnv } from '@shared/config/env.validation';

const base = {
  MONGODB_URI: 'mongodb://localhost:27017/test',
  JWT_SECRET: 'x'.repeat(32),
  CORS_ORIGINS: 'http://localhost:5173',
};

describe('validateEnv — fail fast on bad configuration', () => {
  it('applies safe defaults', () => {
    const env = validateEnv(base);
    expect(env).toMatchObject({
      NODE_ENV: NodeEnv.Development,
      PORT: 3000,
      JWT_EXPIRES_IN: '1h',
      TRUST_PROXY: 0,
      THROTTLE_LIMIT: 100,
      AUTH_SIGNIN_LIMIT: 5,
      AUTH_SIGNUP_LIMIT: 5,
      COOKIE_SECURE: false, // defaults to true only in production
      API_DOCS_ENABLED: true, // defaults to false only in production
    });
  });

  it('parses comma-separated CORS origins', () => {
    expect(validateEnv({ ...base, CORS_ORIGINS: 'http://a.com, http://b.com' }).CORS_ORIGINS).toEqual([
      'http://a.com',
      'http://b.com',
    ]);
  });

  it('API docs are off in production unless explicitly enabled', () => {
    expect(validateEnv({ ...base, NODE_ENV: 'production' }).API_DOCS_ENABLED).toBe(false);
    expect(validateEnv({ ...base, NODE_ENV: 'production', API_DOCS_ENABLED: 'true' }).API_DOCS_ENABLED).toBe(true);
    expect(validateEnv({ ...base, API_DOCS_ENABLED: 'false' }).API_DOCS_ENABLED).toBe(false);
  });

  it('COOKIE_SECURE defaults to true in production', () => {
    expect(validateEnv({ ...base, NODE_ENV: 'production' }).COOKIE_SECURE).toBe(true);
  });

  it.each([
    [{ JWT_SECRET: undefined }, 'JWT_SECRET is required'],
    [{ JWT_SECRET: 'short' }, 'JWT_SECRET must be at least 32 characters'],
    [{ MONGODB_URI: 'http://x' }, 'MONGODB_URI must start with mongodb://'],
    [{ CORS_ORIGINS: undefined }, 'CORS_ORIGINS is required'],
    [{ JWT_EXPIRES_IN: 'forever' }, 'JWT_EXPIRES_IN must look like'],
    [{ COOKIE_SECURE: 'maybe' }, 'COOKIE_SECURE must be a boolean'],
    [{ PORT: '99999' }, 'PORT'],
    [{ LOG_LEVEL: 'loud' }, 'LOG_LEVEL must be one of'],
  ])('%j → throws "%s"', (override, message) => {
    expect(() => validateEnv({ ...base, ...override })).toThrow(message);
  });

  it('reports every problem at once, one line per variable', () => {
    expect(() => validateEnv({ JWT_SECRET: 'short' })).toThrow(
      /MONGODB_URI is required[\s\S]*JWT_SECRET must be at least 32[\s\S]*CORS_ORIGINS is required/,
    );
  });
});
