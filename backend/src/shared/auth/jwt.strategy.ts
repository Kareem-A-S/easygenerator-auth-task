import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import {
  AUTH_COOKIE_NAME,
  JWT_ALGORITHM,
  JWT_AUDIENCE,
  JWT_ISSUER,
} from '@shared/auth/auth.constants';
import { AuthenticatedUser } from '@shared/auth/current-user.decorator';
import { TokenPayload } from '@shared/auth/token-service.port';
import { Env } from '@shared/config/env.validation';

const fromAuthCookie = (req: Request): string | null => {
  const token: unknown = req?.cookies?.[AUTH_COOKIE_NAME];
  return typeof token === 'string' && token.length > 0 ? token : null;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService<Env, true>) {
    super({
      // Browser clients use the httpOnly cookie; Bearer stays as a fallback
      // for non-browser clients (curl, Swagger, mobile).
      jwtFromRequest: ExtractJwt.fromExtractors([
        fromAuthCookie,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: config.get('JWT_SECRET', { infer: true }),
      algorithms: [JWT_ALGORITHM],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
  }

  validate(payload: TokenPayload): AuthenticatedUser {
    return { userId: payload.sub, email: payload.email };
  }
}
