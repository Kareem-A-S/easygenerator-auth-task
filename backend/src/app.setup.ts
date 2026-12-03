import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { AUTH_COOKIE_NAME } from '@shared/auth/auth.constants';
import { Env, NodeEnv } from '@shared/config/env.validation';
import { AllExceptionsFilter } from '@shared/http/all-exceptions.filter';
import { requestIdMiddleware } from '@shared/http/request-id';
import { validationExceptionFactory } from '@shared/http/validation.exception';

export const API_PREFIX = 'api';

/**
 * Global HTTP configuration shared by `main.ts` and the e2e tests,
 * so tests exercise exactly what runs in production.
 */
export function configureApp(app: NestExpressApplication): void {
  const config = app.get(ConfigService<Env, true>);

  app.useLogger(app.get(Logger));

  // First middleware: every request gets an id, even ones that fail body parsing.
  app.use(requestIdMiddleware);

  // Client IP comes from X-Forwarded-For only for the number of proxies we
  // actually run behind; otherwise rate limiting could be bypassed by spoofing it.
  app.set('trust proxy', config.get('TRUST_PROXY', { infer: true }));
  app.disable('x-powered-by');

  app.use(helmet());
  app.use(cookieParser());
  app.useBodyParser('json', { limit: '10kb' });

  app.setGlobalPrefix(API_PREFIX);
  app.enableCors({
    origin: config.get('CORS_ORIGINS', { infer: true }),
    credentials: true,
    methods: ['GET', 'HEAD', 'POST'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: validationExceptionFactory,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();

  if (config.get('NODE_ENV', { infer: true }) !== NodeEnv.Production) {
    setupSwagger(app);
  }
}

function setupSwagger(app: NestExpressApplication): void {
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('EasyGenerator Auth API')
      .setDescription(
        'Sign up / sign in with an httpOnly JWT cookie. Bearer auth is accepted as a fallback for non-browser clients.',
      )
      .setVersion('1.0.0')
      .addCookieAuth(AUTH_COOKIE_NAME)
      .addBearerAuth()
      .build(),
  );
  SwaggerModule.setup(`${API_PREFIX}/docs`, app, document);
}
