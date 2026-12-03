# Backend — NestJS + MongoDB

Auth API for the task. Running the whole stack, the API reference and the security overview are in the [root README](../README.md).

## Run alone

```bash
docker compose -f ../docker-compose.yml -f ../docker-compose.dev.yml up -d mongo   # MongoDB on 127.0.0.1:27017
cp .env.example .env      # set the Mongo app password and JWT_SECRET
npm ci
npm run start:dev         # http://localhost:3000/api · Swagger: /api/docs (API_DOCS_ENABLED)
```

The app validates its environment at startup and exits with one message per invalid variable.

## Scripts

| Command | Does |
|---|---|
| `npm run start:dev` | Watch mode |
| `npm run build` / `start:prod` | Compile to `dist/` / run the build |
| `npm test` / `test:cov` | Unit tests / with coverage gate (90% lines) |
| `npm run test:e2e` / `test:e2e:cov` | Real app over HTTP on an in-memory MongoDB 7 / with coverage gate |
| `npm run lint` · `typecheck` | oxlint · `tsc --noEmit` |

E2E tests start their own MongoDB and never touch a running backend or your database.

## Layout

```
src/
  main.ts, app.setup.ts     bootstrap; app.setup.ts is shared with the e2e tests
  app.module.ts             config, logging, rate limiting, Mongo, health
  modules/
    auth/                   presentation (controller, DTOs) → application (use-cases) → infrastructure
    users/                  domain (entity, repository port) · infrastructure (Mongo) · GET /users/me
  shared/
    auth/                   JWT strategy + guard, cookie service, @CurrentUser
    config/                 env validation
    http/                   error filter + format, domain-error → status map, request id, JSON-only
    logging/                pino setup, compact serializers
    rate-limit/             throttler guard, @AuthRateLimit()
    health/                 /health, /ready
test/
  unit/  e2e/  setup/  utils/
```

Path aliases: `@modules/*`, `@shared/*`.
