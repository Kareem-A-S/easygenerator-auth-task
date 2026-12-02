# 02 — Backend Plan

NestJS 11 + Mongoose 8. The architecture (modules → application/use-cases → domain → infrastructure, ports via DI symbols) is already good — **keep it, harden it**.

## 1. Dependencies to add

```bash
npm i helmet cookie-parser @nestjs/throttler @nestjs/swagger nestjs-pino pino-http
npm i -D pino-pretty @types/cookie-parser mongodb-memory-server oxlint
```
Remove the stray `vitest.config.ts` / `vitest.config.e2e.ts` (Jest is wired in `package.json`). Fix `lint` script → `oxlint`.

## 2. `main.ts` — bootstrap order

```ts
const app = await NestFactory.create(AppModule, { bufferLogs: true });
const config = app.get(ConfigService<Env, true>);

app.useLogger(app.get(Logger));                 // nestjs-pino
app.set('trust proxy', 1);                       // real client IP behind nginx → correct rate limiting
app.use(helmet());                               // security headers
app.use(cookieParser());                         // read httpOnly auth cookie
app.setGlobalPrefix('api');
app.enableCors({
  origin: config.get('CORS_ORIGINS'),            // explicit allow-list, REQUIRED, never `true`
  credentials: true,
  methods: ['GET', 'POST'],
});
app.useGlobalPipes(new ValidationPipe({
  whitelist: true, forbidNonWhitelisted: true, transform: true,
  exceptionFactory: toValidationException,       // field-level `details`
}));
app.useGlobalFilters(new AllExceptionsFilter(...));
app.enableShutdownHooks();
if (config.get('NODE_ENV') !== 'production') setupSwagger(app);
await app.listen(config.get('PORT'));
```

## 3. Environment config (`shared/config/env.validation.ts`)

Replace the hand-rolled check with a typed class validated by `class-validator` (already a dependency):

| Var | Rule | Default |
|-----|------|---------|
| `NODE_ENV` | `development \| test \| production` | `development` |
| `PORT` | int 1–65535 | `3000` |
| `MONGODB_URI` | required, `mongodb://` or `mongodb+srv://` | — |
| `JWT_SECRET` | required, **min 32 chars** | — |
| `JWT_EXPIRES_IN` | e.g. `15m`, `1h`, `1d` | `1h` |
| `CORS_ORIGINS` | required, comma list → `string[]` | — |
| `COOKIE_SECURE` | boolean | `true` when production |
| `THROTTLE_TTL_MS` / `THROTTLE_LIMIT` | int | `60000` / `100` |
| `LOG_LEVEL` | pino level | `info` |

- App **fails fast** on boot with a clear message if invalid.
- Export a typed `Env` interface and use `ConfigService<Env, true>` — no `process.env` reads outside config.
- `.env.example` (backend + root) updated; real `.env` stays git-ignored.
- docker-compose: **remove the fallback `JWT_SECRET`** default; require it from root `.env` (`${JWT_SECRET:?JWT_SECRET is required}`).

## 4. Auth via httpOnly cookie

See [03-security.md §Token storage](./03-security.md#7-jwt-token-storage--httponly-cookie-vs-bearer) for the why.

**`auth.controller.ts`**
```ts
@Post('signin') @HttpCode(200)
async signIn(@Body() dto: SignInDto, @Res({ passthrough: true }) res: Response) {
  const { accessToken, user } = await this.signInUseCase.execute(dto);
  this.authCookie.set(res, accessToken);
  return { user };                                   // token NOT in body
}

@Post('logout') @HttpCode(204) @UseGuards(JwtAuthGuard)
logout(@Res({ passthrough: true }) res: Response) { this.authCookie.clear(res); }
```

**`shared/auth/auth-cookie.service.ts`**
```ts
res.cookie('access_token', token, {
  httpOnly: true,                     // JS can't read it → XSS can't steal it
  secure: env.COOKIE_SECURE,          // HTTPS only in prod
  sameSite: 'strict',                 // not sent on cross-site requests → CSRF mitigation
  path: '/api',
  maxAge: expiresInMs,
});
```

**`jwt.strategy.ts`** — extract from cookie first, keep Bearer as fallback (Swagger / curl / future mobile client):
```ts
jwtFromRequest: ExtractJwt.fromExtractors([
  (req) => req?.cookies?.access_token ?? null,
  ExtractJwt.fromAuthHeaderAsBearerToken(),
]),
algorithms: ['HS256'],                // pin the algorithm
```
Also sign with `issuer`/`audience` and verify them.

## 5. Rate limiting (`@nestjs/throttler`)

- `ThrottlerModule.forRootAsync` global default: 100 req / 60 s per IP.
- `APP_GUARD` → `ThrottlerGuard`.
- Stricter on auth routes:
  - `POST /auth/signin`: `@Throttle({ default: { limit: 5, ttl: 60_000 } })`
  - `POST /auth/signup`: `@Throttle({ default: { limit: 3, ttl: 60_000 } })`
- `@SkipThrottle()` on `/health`.
- 429 returns the standard error shape with `code: "TOO_MANY_REQUESTS"` and `Retry-After` header.
- Note in README: in-memory store is per-instance; multi-instance → Redis storage (`@nest-lab/throttler-storage-redis`).
- **Later (note):** per-email lockout — e.g. 5 failed sign-ins per email / 15 min → temporary lock, counted in Mongo or Redis. Stops attackers rotating IPs against one account. Must return the same generic 401/429 so it doesn't leak which emails exist.

## 6. Validation hardening (DTOs)

- `SignUpDto`:
  - `@Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)` on email
  - `@MaxLength(254)` email, `@MaxLength(100)` name, **`@MaxLength(72)` password** (bcrypt truncates beyond 72 bytes)
  - Name: trim; optionally `@Matches(/^[\p{L}\p{M}' .-]+$/u)` to block control chars/HTML.
- `SignInDto`: same email transform, `@MaxLength(72)` password (also caps bcrypt CPU cost on garbage input).
- Express body limit: `app.useBodyParser('json', { limit: '10kb' })`.
- `exceptionFactory` flattens nested `ValidationError[]` → `details: [{ field, messages }]`.

## 7. NoSQL injection prevention

MongoDB has no SQL, but the equivalent attack is **operator injection**: `{"email": {"$ne": null}, "password": "x"}` → `findOne({ email: { $ne: null } })` matches the first user.

Defense in depth:
1. **DTO types** — `@IsEmail()` / `@IsString()` reject objects → 400 before any query. (Already true; add a test.)
2. `forbidNonWhitelisted` rejects unknown keys (incl. `$where`, `__proto__`).
3. **Mongoose `sanitizeFilter`** — `mongoose.set('sanitizeFilter', true)` (or connection option) wraps any `$`-keys in filters with `$eq`.
4. `strictQuery: true` — unknown fields in filters are dropped.
5. Repository only builds queries from **typed primitives** (`findByEmail(email: string)`), never spreads request bodies into filters.
6. `findById` → guard with `isValidObjectId(id)` → return `null` instead of a `CastError` 500.

## 8. Use-case fixes

- **Sign-in timing / user enumeration**: when user not found, still run `bcrypt.compare(password, DUMMY_HASH)` so both paths take ~the same time; always the same `Invalid email or password` message.
- **Sign-up race**: catch Mongo `E11000` in `MongoUserRepository.create` → throw `EmailAlreadyExistsException` (409). Keep the pre-check for the friendly path.
- Sign-up enumeration trade-off: 409 on duplicate email reveals that the account exists. Accepted for UX (document it). Mitigated by the 3/min signup throttle. (Full fix = email verification flow — out of scope.)
- Strategy `validate()` optionally confirms user still exists (cheap `findById`) — so deleted users' tokens stop working.

## 9. Error handling

- `AllExceptionsFilter` (replaces `DomainExceptionFilter`, handles everything):
  - `DomainException` → its status/code
  - `HttpException` (incl. validation, 401 from guard, 429) → mapped code
  - Mongo duplicate key → 409
  - anything else → **500 `INTERNAL_ERROR` with generic message** (never leak stack/DB errors); log full error with `requestId`.
- Uniform body: `{ statusCode, code, message, details?, path, timestamp, requestId }`.
- Use specific domain exceptions: `EmailAlreadyExistsException`, `InvalidCredentialsException`, `UserNotFoundException`.

## 10. Logging (`nestjs-pino`)

- JSON logs in prod, `pino-pretty` in dev.
- `genReqId`: use `x-request-id` header if present, else `randomUUID()`; echo back in response header.
- **Redact**: `req.headers.authorization`, `req.headers.cookie`, `res.headers["set-cookie"]`, `req.body.password`.
- Log auth events at `info` (`user.signed_up`, `user.signed_in`) and failures at `warn` (`auth.signin_failed` with email hash, not the password).
- Replace `console.log` in `main.ts`.

## 11. API documentation (`@nestjs/swagger`)

- `/api/docs` in non-production.
- `@ApiTags`, `@ApiProperty` on DTOs (with examples), `@ApiCookieAuth('access_token')` on `/users/me`, documented error responses (400/401/409/429).

## 12. Health

- Upgrade to `@nestjs/terminus` with a Mongo ping (`/api/health` returns 503 if DB down) — optional, 10 min.

## 13. Docker / compose

- Mongo: set `MONGO_INITDB_ROOT_USERNAME/PASSWORD` + an app user in `01-init.js`; app connects with credentials; **don't publish 27017** to the host (or bind `127.0.0.1:27017:27017` for dev only).
- Backend: don't publish 3000 publicly in the full-stack compose — only nginx (frontend) on 8080 proxies `/api`.
- Everything reads from a root `.env` (git-ignored) created from `.env.example`.

## Tasks

- [ ] Deps + remove vitest configs + oxlint script + `typecheck` script
- [ ] Typed env validation; update `.env.example`s; compose requires secret
- [ ] helmet, cookie-parser, CORS allow-list, body limit, trust proxy, shutdown hooks
- [ ] Throttler (global + per-route)
- [ ] DTO hardening + validation `exceptionFactory`
- [ ] `sanitizeFilter` + `strictQuery` + ObjectId guard
- [ ] Cookie auth: `AuthCookieService`, strategy extractor, logout, issuer/audience
- [ ] Timing-safe sign-in, E11000 → 409
- [ ] `AllExceptionsFilter` + uniform error shape
- [ ] nestjs-pino logging with redaction + request id
- [ ] Swagger
- [ ] Mongo auth in compose
- [ ] Replace boilerplate `backend/README.md`
