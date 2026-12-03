import type { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { AuthCookieService } from '@shared/auth/auth-cookie.service';
import type { Env } from '@shared/config/env.validation';

function service(secure: boolean) {
  const values: Partial<Env> = { JWT_EXPIRES_IN: '1h', COOKIE_SECURE: secure };
  const config = { get: (key: keyof Env) => values[key] } as unknown as ConfigService<Env, true>;
  return new AuthCookieService(config);
}

function responseSpy() {
  const res = { cookie: jest.fn(), clearCookie: jest.fn() };
  return res as unknown as Response & typeof res;
}

describe('AuthCookieService', () => {
  it('sets an httpOnly, SameSite=Strict cookie scoped to /api, aligned with the JWT expiry', () => {
    const res = responseSpy();
    service(true).set(res, 'jwt.value');
    expect(res.cookie).toHaveBeenCalledWith('access_token', 'jwt.value', {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/api',
      maxAge: 3_600_000,
    });
  });

  it('respects COOKIE_SECURE=false (plain-http localhost)', () => {
    const res = responseSpy();
    service(false).set(res, 'jwt.value');
    expect(res.cookie.mock.calls[0][2]).toMatchObject({ secure: false });
  });

  it('clears with the SAME attributes (browsers ignore a mismatched clear)', () => {
    const res = responseSpy();
    service(true).clear(res);
    expect(res.clearCookie).toHaveBeenCalledWith('access_token', {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/api',
    });
  });
});
