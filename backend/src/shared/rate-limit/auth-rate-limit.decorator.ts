import { SetMetadata } from '@nestjs/common';

export type AuthRateLimitKind = 'signin' | 'signup';

export const AUTH_RATE_LIMIT_KEY = 'auth-rate-limit';

/**
 * Applies the stricter, env-configured auth limit to a route
 * (AUTH_SIGNIN_LIMIT / AUTH_SIGNUP_LIMIT per AUTH_THROTTLE_TTL_MS).
 */
export const AuthRateLimit = (kind: AuthRateLimitKind) =>
  SetMetadata(AUTH_RATE_LIMIT_KEY, kind);
