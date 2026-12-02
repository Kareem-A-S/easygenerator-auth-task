import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CookieOptions, Response } from 'express';
import { AUTH_COOKIE_NAME, AUTH_COOKIE_PATH } from '@shared/auth/auth.constants';
import { durationToMs } from '@shared/config/duration';
import { Env } from '@shared/config/env.validation';

/**
 * Owns the auth cookie. The JWT never reaches JavaScript:
 *  - httpOnly  → unreadable by scripts, so XSS can't exfiltrate it
 *  - sameSite  → not attached to cross-site requests (CSRF mitigation)
 *  - secure    → HTTPS only in production
 *  - path/maxAge scoped to the API and aligned with the token's expiry
 */
@Injectable()
export class AuthCookieService {
  private readonly options: CookieOptions;
  private readonly maxAgeMs: number;

  constructor(config: ConfigService<Env, true>) {
    this.maxAgeMs = durationToMs(config.get('JWT_EXPIRES_IN', { infer: true }));
    this.options = {
      httpOnly: true,
      secure: config.get('COOKIE_SECURE', { infer: true }) ?? true,
      sameSite: 'strict',
      path: AUTH_COOKIE_PATH,
    };
  }

  set(res: Response, token: string): void {
    res.cookie(AUTH_COOKIE_NAME, token, { ...this.options, maxAge: this.maxAgeMs });
  }

  /** Browsers only clear a cookie when path/sameSite/secure match the original. */
  clear(res: Response): void {
    res.clearCookie(AUTH_COOKIE_NAME, this.options);
  }
}
