import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtSignOptions } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import {
  JWT_ALGORITHM,
  JWT_AUDIENCE,
  JWT_ISSUER,
} from '@shared/auth/auth.constants';
import { AuthCookieService } from '@shared/auth/auth-cookie.service';
import { JwtAuthGuard } from '@shared/auth/jwt-auth.guard';
import { JwtStrategy } from '@shared/auth/jwt.strategy';
import { JwtTokenService } from '@shared/auth/jwt-token.service';
import { TOKEN_SERVICE } from '@shared/auth/token-service.port';
import { Env } from '@shared/config/env.validation';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_SECRET', { infer: true }),
        signOptions: {
          algorithm: JWT_ALGORITHM,
          issuer: JWT_ISSUER,
          audience: JWT_AUDIENCE,
          expiresIn: config.get('JWT_EXPIRES_IN', {
            infer: true,
          }) as JwtSignOptions['expiresIn'],
        },
        verifyOptions: {
          algorithms: [JWT_ALGORITHM],
          issuer: JWT_ISSUER,
          audience: JWT_AUDIENCE,
        },
      }),
    }),
  ],
  providers: [
    JwtStrategy,
    JwtAuthGuard,
    AuthCookieService,
    { provide: TOKEN_SERVICE, useClass: JwtTokenService },
  ],
  exports: [PassportModule, JwtAuthGuard, AuthCookieService, TOKEN_SERVICE],
})
export class JwtAuthModule {}
