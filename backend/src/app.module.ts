import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule } from '@nestjs/throttler';
import mongoose from 'mongoose';
import { AuthModule } from '@modules/auth/auth.module';
import { UsersModule } from '@modules/users/users.module';
import { Env, validateEnv } from '@shared/config/env.validation';
import { HealthModule } from '@shared/health/health.module';
import { JsonOnlyMiddleware } from '@shared/http/json-only.middleware';
import { LoggingModule } from '@shared/logging/logging.module';
import { AppThrottlerGuard } from '@shared/rate-limit/app-throttler.guard';

// NoSQL-injection defence in depth: any `$`-operator smuggled into a query
// filter is wrapped in `$eq`, and filters on unknown fields are dropped.
mongoose.set('sanitizeFilter', true);
mongoose.set('strictQuery', true);

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: ['.env.local', '.env'],
      // Tests are hermetic: only the env set by the test setup, never a developer's .env.
      ignoreEnvFile: process.env.NODE_ENV === 'test',
      validate: validateEnv,
    }),
    LoggingModule,
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        throttlers: [
          {
            ttl: config.get('THROTTLE_TTL_MS', { infer: true }),
            limit: config.get('THROTTLE_LIMIT', { infer: true }),
          },
        ],
      }),
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        uri: config.get('MONGODB_URI', { infer: true }),
        serverSelectionTimeoutMS: 5_000,
      }),
    }),
    HealthModule,
    UsersModule,
    AuthModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: AppThrottlerGuard }],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(JsonOnlyMiddleware)
      .forRoutes({ path: '*splat', method: RequestMethod.ALL });
  }
}
