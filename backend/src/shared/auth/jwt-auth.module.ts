import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { JwtAuthGuard } from '@shared/auth/jwt-auth.guard';
import { JwtStrategy } from '@shared/auth/jwt.strategy';
import { JwtTokenService } from '@shared/auth/jwt-token.service';
import { TOKEN_SERVICE } from '@shared/auth/token-service.port';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: config.get('JWT_EXPIRES_IN', '1d') as `${number}d`,
        },
      }),
    }),
  ],
  providers: [
    JwtStrategy,
    JwtAuthGuard,
    { provide: TOKEN_SERVICE, useClass: JwtTokenService },
  ],
  exports: [PassportModule, JwtModule, JwtAuthGuard, TOKEN_SERVICE],
})
export class JwtAuthModule {}
