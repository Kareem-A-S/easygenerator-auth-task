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

## Routes

### Pages (frontend)

| Route | Page | Access |
|---|---|---|
| `/` | Redirects to `/app` (and from there to `/signin` if signed out) | Everyone |
| `/signin` | Sign in | Signed-out users (signed-in users go to `/app`) |
| `/signup` | Create an account | Signed-out users |
| `/app` | "Welcome to the application." + sign out | **Signed-in only** (others go to `/signin`) |
| anything else | 404 page | Everyone |

### API (backend)

| Method | Route | What it does | Auth |
|---|---|---|---|
| `POST` | `/api/auth/signup` | Create an account, sign in (sets the cookie) | — |
| `POST` | `/api/auth/signin` | Sign in (sets the cookie) | — |
| `POST` | `/api/auth/logout` | Sign out (clears the cookie) | — |
| `GET` | `/api/users/me` | The signed-in user's profile: the **protected endpoint** | Cookie or Bearer token |
| `GET` | `/api/health` | The API is running | — |
| `GET` | `/api/ready` | The API can reach MongoDB | — |

**API documentation: Swagger.** Every API route is documented with Swagger, generated from the code itself (request fields and their rules, responses, status codes), so it always matches what the API really does. Open **http://localhost:8080/api/docs** to browse it and call any route with *Try it out*. It's enabled by `API_DOCS_ENABLED=true` in `.env.example` and off by default in production.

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

| Area | How |
|---|---|
| **Login token** | Stored in an httpOnly, `SameSite=Strict` cookie: JavaScript can't read it and other sites can't send it |
| **Brute force** | 5 sign-in / sign-up attempts per minute per IP (configurable) |
| **Input** | Every field validated on the server; unknown fields and bodies over 10 kb rejected; NoSQL injection blocked |
| **Passwords** | Letter + number + special character, 8+ chars; hashed with bcrypt |
| **Sign-in** | Same message and response time for unknown email and wrong password, so registered emails can't be discovered |
| **Browser** | Strict Content-Security-Policy and security headers (nginx + helmet); CORS allow-list; JSON-only API blocks cross-site form posts |
| **Errors & logs** | One error format with no internals leaked; compact JSON logs with a request ID; passwords and tokens never logged |
| **Infrastructure** | Secrets only in `.env` (never committed); least-privilege database user; non-root containers; Dependabot alerts |

## Testing

| Suite | Tool | Tests |
|---|---|---|
| Backend unit | Jest | 102 |
| Backend end-to-end | Jest + Supertest on an in-memory MongoDB 7 | 62 |
| Frontend | Vitest + Testing Library, with a fake API (MSW) | 94 |
| Smoke | bash + curl against the running Docker stack | 31 |

Tests never touch a running app or database, and a run fails if coverage drops below the set minimums.

---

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
