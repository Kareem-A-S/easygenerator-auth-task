import { IncomingMessage } from 'node:http';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { Env, NodeEnv } from '@shared/config/env.validation';
import { resolveRequestId } from '@shared/http/request-id';
import { serializeReq, serializeRes } from './log-serializers';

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
            // One compact line per request: id, method, url, ip, status, time. No headers.
            serializers: { req: serializeReq, res: serializeRes },
            // Never let credentials reach the logs, even if a log call passes them explicitly.
            redact: {
              paths: [
                'password',
                '*.password',
                'authorization',
                '*.authorization',
                'cookie',
                '*.cookie',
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
