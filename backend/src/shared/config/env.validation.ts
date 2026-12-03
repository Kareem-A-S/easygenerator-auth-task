import { plainToInstance, Transform } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';
import { DURATION_PATTERN } from '@shared/config/duration';

export enum NodeEnv {
  Development = 'development',
  Test = 'test',
  Production = 'production',
}

const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;

const toInt = ({ value }: { value: unknown }) =>
  value === undefined || value === '' ? undefined : Number(value);

const toBool = ({ value }: { value: unknown }) => {
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === '1') return true;
  if (value === 'false' || value === '0') return false;
  return value;
};

/**
 * Typed, validated environment. The app refuses to boot if any rule fails,
 * so misconfiguration is caught at deploy time instead of at first request.
 */
export class Env {
  @IsEnum(NodeEnv)
  NODE_ENV: NodeEnv = NodeEnv.Development;

  @Transform(toInt)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT = 3000;

  @Matches(/^mongodb(\+srv)?:\/\//, {
    message: 'MONGODB_URI must start with mongodb:// or mongodb+srv://',
  })
  MONGODB_URI!: string;

  /** HS256 needs a high-entropy secret: generate with `openssl rand -base64 48`. */
  @IsString()
  @MinLength(32, { message: 'JWT_SECRET must be at least 32 characters' })
  JWT_SECRET!: string;

  @Matches(DURATION_PATTERN, {
    message: 'JWT_EXPIRES_IN must look like 15m, 1h or 1d',
  })
  JWT_EXPIRES_IN = '1h';

  /** Comma-separated allow-list. Required: the API never reflects arbitrary origins. */
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value
          .split(',')
          .map((origin) => origin.trim())
          .filter(Boolean)
      : value,
  )
  @IsArray()
  @ArrayNotEmpty({ message: 'CORS_ORIGINS must list at least one origin' })
  @IsString({ each: true })
  CORS_ORIGINS!: string[];

  /** Defaults to true in production (cookie only sent over HTTPS). */
  @IsOptional()
  @Transform(toBool)
  @IsBoolean()
  COOKIE_SECURE?: boolean;

  /** Serve Swagger at /api/docs. Defaults to off in production, on elsewhere. */
  @IsOptional()
  @Transform(toBool)
  @IsBoolean()
  API_DOCS_ENABLED?: boolean;

  /** Number of reverse-proxy hops to trust for the client IP (0 = none). */
  @Transform(toInt)
  @IsInt()
  @Min(0)
  TRUST_PROXY = 0;

  @Transform(toInt)
  @IsInt()
  @Min(1000)
  THROTTLE_TTL_MS = 60_000;

  @Transform(toInt)
  @IsInt()
  @Min(1)
  THROTTLE_LIMIT = 100;

  /** Stricter limits for brute-force targets (per client IP, per window). */
  @Transform(toInt)
  @IsInt()
  @Min(1000)
  AUTH_THROTTLE_TTL_MS = 60_000;

  @Transform(toInt)
  @IsInt()
  @Min(1)
  AUTH_SIGNIN_LIMIT = 5;

  @Transform(toInt)
  @IsInt()
  @Min(1)
  AUTH_SIGNUP_LIMIT = 5;

  @IsIn(LOG_LEVELS)
  LOG_LEVEL: (typeof LOG_LEVELS)[number] = 'info';
}

export function validateEnv(config: Record<string, unknown>): Env {
  const env = plainToInstance(Env, config, { exposeDefaultValues: true });
  const errors = validateSync(env, { skipMissingProperties: false });

  if (errors.length > 0) {
    // One line per variable.
    const details = errors
      .map((error) => {
        if (error.value === undefined || error.value === '') {
          return `  - ${error.property} is required`;
        }
        const [first] = Object.values(error.constraints ?? {});
        return `  - ${first ?? `${error.property} is invalid`}`;
      })
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${details}`);
  }

  env.COOKIE_SECURE ??= env.NODE_ENV === NodeEnv.Production;
  env.API_DOCS_ENABLED ??= env.NODE_ENV !== NodeEnv.Production;
  return env;
}
