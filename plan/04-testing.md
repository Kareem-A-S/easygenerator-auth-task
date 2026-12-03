# 04 — Testing Plan

Goal: prove functionality **and** each row of the security matrix. Fast, no external services required (in-memory Mongo).

## Backend (Jest — already configured in `package.json`)

Cleanup first: delete `vitest.config.ts`, `vitest.config.e2e.ts`; fix `test/jest-e2e.json` to include the `@modules/*` / `@shared/*` `moduleNameMapper`.

### Unit tests (`src/**/*.spec.ts`) — mock ports, no DB

| File | Cases |
|------|-------|
| `sign-up.use-case.spec.ts` | creates user with **hashed** password; returns public user (no `passwordHash`); duplicate email → `EmailAlreadyExistsException`; issues token with `sub` + `email` |
| `sign-in.use-case.spec.ts` | valid creds → token; wrong password → `InvalidCredentials`; unknown email → **same** exception **and** `hasher.compare` still called (timing) |
| `get-profile.use-case.spec.ts` | returns public user; missing → not found |
| `sign-up.dto.spec.ts` | table-driven via `validate(plainToInstance(...))`: `abc` / `abcdefgh` / `abcdefg1` / `12345678!` ✗, `abcdef1!` ✓; name `ab` ✗; bad email ✗; 73-char password ✗; email object `{ $ne: null }` ✗ |
| `env.validation.spec.ts` | missing `JWT_SECRET` ✗; 10-char secret ✗; valid config ✓ with defaults |
| `all-exceptions.filter.spec.ts` | domain → status/code; unknown `Error` → 500 generic message, no stack in body |

### E2E (`test/*.e2e-spec.ts`) — real Nest app + `mongodb-memory-server`

Bootstrap helper `test/utils/create-test-app.ts` that applies **the same** global config as `main.ts` (extract a `configureApp(app)` function from `main.ts` so tests and prod share it).

| Suite | Cases |
|-------|-------|
| `auth.e2e-spec.ts` | signup 201 + `Set-Cookie` has `HttpOnly`, `SameSite=Strict`, no token in body, no `passwordHash`; duplicate → 409; invalid fields → 400 with `details[]`; extra field `role: "admin"` → 400; signin 200 + cookie; wrong password → 401 generic; unknown email → 401 same message; **NoSQL injection** `{ email: { $ne: null }, password: "x" }` → 400 |
| `users.e2e-spec.ts` | `/users/me` no cookie → 401; with cookie → 200 profile; with `Authorization: Bearer` → 200; tampered token → 401 |
| `logout.e2e-spec.ts` | logout clears cookie (`Max-Age=0`/expired) |
| `rate-limit.e2e-spec.ts` | 6 signins in a row → last is 429 with `Retry-After` |
| `security-headers.e2e-spec.ts` | `x-content-type-options: nosniff`, no `x-powered-by`; foreign `Origin` gets no ACAO header |
| `health.e2e-spec.ts` | 200 `{ status: 'ok' }` (replace current placeholder) |

Scripts:
```json
"test": "jest",
"test:cov": "jest --coverage",
"test:e2e": "jest --config ./test/jest-e2e.json --runInBand"
```
Coverage target: ≥ 80% on `modules/**/application` and `shared/**` (don't chase 100%).

## Frontend (Vitest + Testing Library)

```bash
npm i -D vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom msw
```
(Confirm Vitest version is compatible with Vite 8 at install time.)

| File | Cases |
|------|-------|
| `password-rules.test.ts` | each rule pass/fail |
| `signup.schema.test.ts` | same table as backend DTO test → **proves FE/BE parity** |
| `signin.schema.test.ts` | email required/valid, password required |
| `SignUpForm.test.tsx` | shows field errors on blur; checklist ticks live; submit disabled while pending; 409 from API → error under email (msw) |
| `SignInForm.test.tsx` | 401 → form-level alert; success → navigates to `/app` |
| `ProtectedRoute.test.tsx` | anonymous → redirect to `/signin`; loading → spinner; authenticated → renders child |
| `HomePage.test.tsx` | renders exactly "Welcome to the application."; logout calls API and redirects |

> **Rule (learned 2026-12-03):** automated tests run against their **own** app instance + in-memory Mongo — never against the dev stack. Early integration checks shared the dev backend's rate-limit counter (all local traffic arrives from one Docker bridge IP) and used up the user's sign-in attempts.

## Manual smoke test (before submission)
1. `docker compose up --build` from fresh clone.
2. Sign up with weak password → see checklist; fix → lands on `/app` with welcome text.
3. DevTools → Application → Cookies: `access_token` is **HttpOnly** ✓; `document.cookie` in console doesn't show it ✓; localStorage empty ✓.
4. Reload `/app` → still signed in. Logout → `/signin`; back button → can't reach `/app`.
5. Sign in with wrong password 6× → "Too many attempts".
6. `/api/docs` loads (dev).

## Tasks
- [ ] Clean test config; extract `configureApp()`
- [ ] Backend unit specs
- [ ] Backend e2e with mongodb-memory-server
- [ ] Frontend Vitest setup + specs
- [ ] Manual smoke checklist run

## Lighthouse (3g) — Docker build, mobile, simulated slow 4G, 4× CPU slowdown

| Category | Score |
|---|---|
| Performance | 87 (FCP 2.9 s · LCP 3.3 s · TBT 0 ms · CLS 0) |
| Accessibility | 100 |
| Best practices | 93 (expected 401 from the anonymous session check) |
| SEO | 100 (after adding robots.txt) |

Fixed from the audit: missing robots.txt (fell through to index.html), unsized logo image.
Accepted: render-blocking theme-init.js (1.2 KB, prevents theme flash); ~130 KB unused JS on sign-in (animation/form libs).
