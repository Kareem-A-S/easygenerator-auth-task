import { IncomingMessage } from 'node:http';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { Env, NodeEnv } from '@shared/config/env.validation';
import { resolveRequestId } from '@shared/http/request-id';


@Module({
  imports: [
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const isDev =
          config.get('NODE_ENV', { infer: true }) === NodeEnv.Development;
        return {
          pinoHttp: {
            level: config.get('LOG_LEVEL', { infer: true }),
            genReqId: resolveRequestId, // already set by requestIdMiddleware; reused here
            // Never let credentials reach the logs.
            redact: {
              paths: [
                'req.headers.authorization',
                'req.headers.cookie',
                'res.headers["set-cookie"]',
                'req.body.password',
              ],
              censor: '[REDACTED]',
            },
            autoLogging: {
              ignore: (req: IncomingMessage) =>
                req.url === '/api/health' || req.url === '/api/ready',
            },
            transport: isDev
              ? { target: 'pino-pretty', options: { singleLine: true } }
              : undefined,
          },
        };
      },
    }),
  ],
})
export class LoggingModule {}
