# Easygenerator — Full Stack Auth Task

[![CI](https://github.com/Kareem-A-S/easygenerator-auth-task/actions/workflows/ci.yml/badge.svg)](https://github.com/Kareem-A-S/easygenerator-auth-task/actions/workflows/ci.yml)

Sign-up, sign-in and a protected app page — **React + TypeScript** frontend, **NestJS + MongoDB** backend, served together behind **nginx** with Docker Compose.

- **[AI.md](./AI.md)** — how AI assistance was used, what worked, what had to be corrected.
- **[plan/](./plan/)** — implementation plan per phase, decisions log, issues found by testing.

---

## Brief → implementation

| Requirement | Where | Checked by |
|---|---|---|
| Sign-up: valid email, name ≥ 3 chars, password ≥ 8 with a letter, a number, a special character | Frontend `features/auth/domain/auth.schemas.ts` · Backend `modules/auth/presentation/dto/sign-up.dto.ts` | Frontend schema + form tests · backend unit + e2e |
| Sign-in: email + password | `features/auth/presentation/AuthForm.tsx` · `dto/sign-in.dto.ts` | Form tests · e2e |
| App page shows *"Welcome to the application."* | `features/home/presentation/WelcomeHeadline.tsx` | Routing + form tests (exact heading text) |
| Logout | `POST /api/auth/logout` · top bar on the app page | e2e · component test |
| At least one protected endpoint | `GET /api/users/me` (JWT required) | e2e · smoke |
| MongoDB | Mongoose, unique email index | e2e on a real in-memory MongoDB 7 |
| Logging, error handling, tests, CI/CD, API docs (bonus) | pino logs · one error format · 258 tests · GitHub Actions · Swagger | See sections below |

---

## Quick start (Docker)

Requires **Docker** with Compose v2 and **openssl** (preinstalled on macOS and Linux; on Windows use Git Bash or WSL).

```bash
./scripts/setup-env.sh                 # creates .env from .env.example with generated secrets
docker compose up -d --build --wait
```

Open **http://localhost:8080** — sign up, land on the app page, sign out.

- Only nginx is published (`127.0.0.1:8080`); the API and MongoDB are unreachable from outside the Docker network.
- The MongoDB app user is created on the **first** start. Changing its password later needs a fresh volume: `docker compose down -v`.

## Local development (hot reload)

Requires **Node 22**.

```bash
# MongoDB + API on localhost (127.0.0.1:27017 / :3000)
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build

cd frontend && npm ci && npm run dev      # http://localhost:5173 (Vite proxies /api → :3000)
```

To work on the backend with hot reload instead of the container:

```bash
docker compose stop backend
cd backend && cp .env.example .env        # set MONGO app password + JWT_SECRET
npm ci && npm run start:dev               # http://localhost:3000/api
```

---

## Environment

Full list with comments: [`.env.example`](./.env.example) (Docker) and [`backend/.env.example`](./backend/.env.example) (local backend). The backend validates every variable at startup and refuses to boot with a clear message per invalid one. The frontend needs none — it calls `/api` on its own origin.

| Variable | Purpose | Default |
|---|---|---|
| `JWT_SECRET` | Signs access tokens (≥ 32 chars) | — required |
| `JWT_EXPIRES_IN` | Token and cookie lifetime | `1h` |
| `MONGO_*_PASSWORD` | Root (bootstrap only) and least-privilege app user | — required |
| `CORS_ORIGINS` | Comma-separated allow-list of browser origins | — required |
| `COOKIE_SECURE` | `Secure` cookie flag — `true` behind HTTPS | `true` in production |
| `TRUST_PROXY` | Proxy hops to trust for the client IP (`1` behind nginx) | `0` |
| `AUTH_SIGNIN_LIMIT` / `AUTH_SIGNUP_LIMIT` | Attempts per IP per window | `5` / `5` |
| `AUTH_THROTTLE_TTL_MS` | Auth rate-limit window | `60000` |
| `API_DOCS_ENABLED` | Serve Swagger at `/api/docs` | `true` in `.env.example`; off in production unless set |

## Scripts

| Command | Backend | Frontend |
|---|---|---|
| `npm run dev` / `start:dev` | Nest watch mode | Vite dev server |
| `npm run build` | Compile to `dist/` | Production bundle |
| `npm test` | Unit tests (Jest) | All tests (Vitest) |
| `npm run test:e2e` | E2E on in-memory MongoDB | — |
| `npm run test:cov` | Coverage + thresholds | Coverage + thresholds |
| `npm run lint` | oxlint | oxlint |
| `npm run typecheck` | `tsc --noEmit` | `tsc -b --noEmit` |
| `./test/smoke/api.sh` | Smoke test of a running stack (default `localhost:8080`) | |
| `./test/smoke/docker.sh` | nginx / Docker-specific checks | |
| `./scripts/setup-env.sh` | Create `.env` with generated secrets (`--force` to regenerate) | |

---

## API

Base path `/api`. Interactive docs (Swagger) at **http://localhost:8080/api/docs**. Turned on by `API_DOCS_ENABLED=true` in `.env.example`; off by default when `NODE_ENV=production`.

| Method | Path | Auth | Success | Errors |
|---|---|---|---|---|
| `POST` | `/auth/signup` | — | `201` `{ user }` + sets cookie | `400` validation · `409` email taken · `429` |
| `POST` | `/auth/signin` | — | `200` `{ user }` + sets cookie | `400` · `401` invalid credentials · `429` |
| `POST` | `/auth/logout` | — | `204` + clears cookie | — |
| `GET` | `/users/me` | Cookie or Bearer | `200` `{ id, email, name, createdAt }` | `401` |
| `GET` | `/health` | — | `200` process is up | — |
| `GET` | `/ready` | — | `200` MongoDB reachable | `503` |

Every error has the same shape (internals never leak):

```json
{
  "statusCode": 409,
  "code": "EMAIL_TAKEN",
  "message": "An account with this email already exists",
  "path": "/api/auth/signup",
  "timestamp": "2026-12-03T10:00:00.000Z",
  "requestId": "f3260c97-9aeb-4695-9764-266f1d7629e1"
}
```

Validation errors add `details` (one message per field). `requestId` is also returned as the `X-Request-Id` header and appears on every log line of that request.

---

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|:8080| N[nginx<br/>SPA + security headers]
  N -->|/api| A[NestJS API]
  A --> M[(MongoDB 7)]
```

One origin for the page and the API, so the auth cookie can be `SameSite=Strict` and no CORS is needed in production.

```
backend/src/
  modules/auth/       presentation (controller, DTOs) → application (use-cases) → domain → infrastructure
  modules/users/      user entity, repository port + Mongo adapter, GET /users/me
  shared/             auth (JWT, cookie), config (env validation), http (errors, request id),
                      logging, rate-limit, health
frontend/src/
  app/                providers, router, route guards, layout
  features/auth/      sign-in / sign-up card, schemas, server-error mapping
  features/home/      the app page
  pages/              404 (+ a dev-only UI preview)
  shared/             api client, session, theme, design-system UI, validation rules
database/init/        creates the least-privilege app user on first start
scripts/              setup-env.sh (creates .env)
test/smoke/           smoke tests for a running stack
```

Backend modules follow clean architecture: use-cases depend on ports (interfaces), Mongo is one adapter behind them, and HTTP status codes live only in the presentation layer.

---

## Security

| Threat | Defence | Where |
|---|---|---|
| Token theft via XSS | JWT in an **httpOnly** cookie (`SameSite=Strict`, `Path=/api`); never in JS storage | `shared/auth/auth-cookie.service.ts` |
| XSS | Strict **CSP** (own origin only, no inline scripts); React escaping | `frontend/nginx/security-headers.conf` |
| CSRF / login CSRF | `SameSite=Strict` + API accepts only JSON bodies (HTML forms get `415`) | `shared/http/json-only.middleware.ts` |
| Brute force | **5/min** per IP on sign-in and sign-up (configurable), 100/min elsewhere | `shared/rate-limit/` |
| Spoofed client IP | Exactly one trusted proxy hop (nginx) | `TRUST_PROXY` |
| Invalid / oversized input | DTO validation with whitelist + unknown fields rejected; 10 kb body limit | `app.setup.ts`, DTOs |
| NoSQL injection | Mongoose `sanitizeFilter` + `strictQuery`; typed inputs only | `app.module.ts` |
| Account enumeration | Same message, status **and timing** for unknown email and wrong password (dummy bcrypt compare) | `sign-in.use-case.ts` |
| Weak passwords | Letter + number + special char, ≥ 8; **bcrypt** hashing | `auth-field.rules.ts` |
| Duplicate accounts | Unique index; concurrent sign-ups return `409`, never `500` | `mongo-user.repository.ts` |
| Token forgery | HS256 pinned, issuer + audience checked | `shared/auth/jwt.strategy.ts` |
| Cross-origin calls | CORS allow-list required at startup | `CORS_ORIGINS` |
| Clickjacking, sniffing, referrer leaks | `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` (nginx) + helmet (API) | nginx + `app.setup.ts` |
| Leaking internals | One error format; stack traces and parser messages never returned | `all-exceptions.filter.ts` |
| Secrets in git | `.env` ignored; only `.env.example` committed | `.gitignore` |
| Database privileges | App connects as a `readWrite`-only user on its own database | `database/init/01-init.js` |
| Vulnerable dependencies | Dependabot alerts + weekly grouped updates | `.github/dependabot.yml` |

**Logging** — one compact JSON line per request (`requestId, method, url, ip, status, responseTime`, no headers) plus security events such as `auth.signin_failed` with a reason. Passwords, cookies and tokens are never logged. Emails in security events are labelled to be hashed in production.

---

## Testing

| Suite | Tool | Count | Covers |
|---|---|---|---|
| Backend unit | Jest | 102 | Use-cases, DTO rules, env validation, cookie, error filter, logging |
| Backend e2e | Jest + Supertest + in-memory MongoDB 7 | 62 | Real app over HTTP: auth flows, validation, errors, rate limits, security headers, readiness |
| Frontend | Vitest + Testing Library + MSW | 94 | Schemas, forms, routing/guards, session, sign-out, 404 |
| Smoke | bash + curl | 31 | The running Docker stack through nginx |

- Tests **never touch a developer's database or running backend**: the backend e2e suite starts its own MongoDB; the frontend talks to a fake API (MSW) that fails any unmocked request.
- Coverage thresholds are enforced (backend unit 90% lines, e2e 90% lines; frontend 85% lines).

## CI/CD

GitHub Actions on every push and pull request ([`ci.yml`](./.github/workflows/ci.yml)):

| Job | What it checks |
|---|---|
| Backend | lint → typecheck → unit tests (coverage gate) → e2e tests (coverage gate) → build |
| Frontend | lint → typecheck → tests (coverage gate) → build |
| Docker stack | Builds the images, starts the full stack with generated secrets, waits for health checks, runs both smoke tests |

Dependabot opens weekly grouped updates for npm (backend, frontend), GitHub Actions and Docker images, and raises security alerts.

---

Brand colours and logo belong to [easygenerator](https://www.easygenerator.com/) and are used for this test task only.
