import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import {
  InjectThrottlerOptions,
  InjectThrottlerStorage,
  ThrottlerGuard,
  ThrottlerModuleOptions,
  ThrottlerRequest,
  ThrottlerStorage,
} from '@nestjs/throttler';
import { Env } from '@shared/config/env.validation';
import {
  AUTH_RATE_LIMIT_KEY,
  AuthRateLimitKind,
} from '@shared/rate-limit/auth-rate-limit.decorator';

/**
 * Global throttler that swaps in the env-configured auth limits on routes
 * marked with @AuthRateLimit(). Keeps a single `default` throttler, so the
 * standard `Retry-After` header is sent.
 */
@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  private readonly authLimits: Record<AuthRateLimitKind, number>;
  private readonly authTtlMs: number;

  constructor(
    @InjectThrottlerOptions() options: ThrottlerModuleOptions,
    @InjectThrottlerStorage() storageService: ThrottlerStorage,
    reflector: Reflector,
    config: ConfigService<Env, true>,
  ) {
    super(options, storageService, reflector);
    this.authLimits = {
      signin: config.get('AUTH_SIGNIN_LIMIT', { infer: true }),
      signup: config.get('AUTH_SIGNUP_LIMIT', { infer: true }),
    };
    this.authTtlMs = config.get('AUTH_THROTTLE_TTL_MS', { infer: true });
  }

  protected handleRequest(requestProps: ThrottlerRequest): Promise<boolean> {
    const kind = this.reflector.getAllAndOverride<AuthRateLimitKind | undefined>(
      AUTH_RATE_LIMIT_KEY,
      [requestProps.context.getHandler(), requestProps.context.getClass()],
    );

    if (!kind) {
      return super.handleRequest(requestProps);
    }

    return super.handleRequest({
      ...requestProps,
      limit: this.authLimits[kind],
      ttl: this.authTtlMs,
    });
  }
}
