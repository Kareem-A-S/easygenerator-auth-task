# Implementation Plan — Auth Module (EasyGenerator test task)

> Sign up / sign in / protected app page. React + TS frontend, NestJS + MongoDB backend.
> Target: production-grade, secure, shipped in a few hours.

## Files

| # | File | What it covers |
|---|------|----------------|
| 1 | [01-frontend.md](./01-frontend.md) | Pages, routing, forms, validation, auth state, look & feel |
| 2 | [02-backend.md](./02-backend.md) | Hardening the existing Nest API, cookies, logging, Swagger |
| 3 | [03-security.md](./03-security.md) | Every security requirement → where & how it's implemented, plus **httpOnly vs Bearer** |
| 4 | [04-testing.md](./04-testing.md) | Unit, e2e, frontend component tests |
| 5 | [05-ci-cd.md](./05-ci-cd.md) | GitHub Actions, Docker build, Dependabot |
| 6 | [06-docs.md](./06-docs.md) | README, AI.md, Swagger, env docs |
| 7 | [07-submission.md](./07-submission.md) | Git hygiene, public repo, final requirement checklist |

## Current status (2026-12-02)

| Area | Status | Notes |
|------|--------|-------|
| Backend core | ~75% | Clean architecture, bcrypt, DTOs, JWT guard, `/users/me`, Docker |
| Backend hardening | ~10% | No throttling, helmet, cookie auth, logging, Swagger |
| Frontend | ~15% | Design tokens + UI primitives only; no pages/router/API |
| Tests | ~0% | Placeholder e2e; Jest vs Vitest config conflict |
| CI/CD | 0% | — |
| Docs / AI.md | 0% | READMEs are boilerplate |
| Git / repo | 0% | Not a git repository yet |

## Execution order (time-boxed)

| Phase | Est. | Outcome |
|-------|------|---------|
| 0. `git init`, first commit of what exists | 5m | History starts now (shows progress) |
| 1. Backend hardening + cookie auth | 60m | API is final; frontend builds on a stable contract |
| 2. Frontend features | 120m | All pages working end-to-end |
| 3. Tests | 60m | Backend unit + e2e, frontend schema + form tests |
| 4. CI | 15m | Green pipeline on push |
| 5. Docs + AI.md | 30m | README, AI.md, Swagger |
| 6. Submission | 15m | Public repo, clean-clone verification |

Commit at the end of each phase (conventional commits: `feat(api): ...`, `feat(web): ...`, `test: ...`, `ci: ...`, `docs: ...`).

## API contract (target)

| Method | Path | Auth | Body | Response |
|--------|------|------|------|----------|
| POST | `/api/auth/signup` | — | `{ email, name, password }` | `201 { user }` + `Set-Cookie` |
| POST | `/api/auth/signin` | — | `{ email, password }` | `200 { user }` + `Set-Cookie` |
| POST | `/api/auth/logout` | cookie | — | `204` + cookie cleared |
| GET  | `/api/users/me` | cookie | — | `200 { id, email, name, createdAt }` (**protected**) |
| GET  | `/api/health` | — | — | `200 { status: "ok" }` |
| GET  | `/api/docs` | — | — | Swagger UI (non-production only) |

Error shape (all errors):
```json
{ "statusCode": 400, "code": "VALIDATION_ERROR", "message": "Validation failed",
  "details": [{ "field": "password", "messages": ["Password must contain at least one number"] }],
  "path": "/api/auth/signup", "timestamp": "2026-12-02T10:00:00.000Z", "requestId": "..." }
```

## Definition of done
- [ ] Every PDF requirement ticked in [07-submission.md](./07-submission.md)
- [ ] Every row in the security matrix in [03-security.md](./03-security.md) has code **and** a test
- [ ] `docker compose up --build` from a fresh clone → app works at `http://localhost:8080`
- [ ] CI green
- [ ] AI.md written from real notes, not generic
