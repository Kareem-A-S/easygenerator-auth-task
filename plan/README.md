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
| Backend core | ✅ 100% | Clean architecture, bcrypt, DTOs, JWT guard, `/users/me`, Docker |
| Backend hardening | ✅ 100% | Phase 1 complete: cookie auth, rate limits, validation, CSRF/injection defences, error format, logging, Swagger, health/readiness |
| Frontend | ✅ 100% | Phase 2 complete (2a–2h): pages, auth, design system, Docker + nginx |
| Tests | ✅ 100% | Phase 3 complete: backend 102 unit + 62 e2e, frontend 94, smoke 15 + 16; coverage gates enforced |
| CI/CD | ✅ 100% | Phase 4 complete: GitHub Actions (3 jobs, green), Dependabot updates + alerts |
| Docs / AI.md | ✅ 100% | Phase 5 complete: root + package READMEs, AI.md, Swagger reachable in Docker |
| Submission | ⏳ | Phase 6: setup script + fresh-clone run + PDF check done; repo still private |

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

## Decisions log

| Date | Decision | Why |
|------|----------|-----|
| 2026-12-02 | Auth token in **httpOnly cookie** (Bearer kept as fallback) | XSS can't steal it; CSRF closed by SameSite=Strict + same-origin + CORS |
| 2026-12-02 | Keep easygenerator logo + colors, with attribution | Submission is for them; shows product fit |
| 2026-12-02 | **Jest** (not Vitest) for backend | Project is CommonJS and Jest was already wired |
| 2026-12-02 | Access token **1h, no refresh token** | Time-box; refresh-token rotation listed as next step |
| 2026-12-02 | Domain errors carry a `code` only; HTTP status mapped in `shared/http/domain-error-status.map.ts` | Domain layer stays transport-agnostic; missing mapping = compile error |
| 2026-12-02 | Duplicate email → explicit 409 `EMAIL_TAKEN` + unique index + E11000 mapping | Clear UX; race-safe; enumeration risk limited by 5/min signup throttle |
| 2026-12-02 | **No** per-request user lookup in JWT strategy | Not standard for stateless JWT; short expiry instead; `/me` already 404s for deleted users |
| 2026-12-02 | `/health` (liveness, no DB) + `/ready` (readiness, Mongo ping) | Orchestrators restart on liveness, route on readiness |
| 2026-12-02 | Auth limits **5/min sign-in, 5/min sign-up**, env-configurable (`AUTH_SIGNIN_LIMIT`, `AUTH_SIGNUP_LIMIT`, `AUTH_THROTTLE_TTL_MS`) via `AppThrottlerGuard` + `@AuthRateLimit()` | 3/min too tight for shared office IPs; tune per environment without code changes |
| 2026-12-02 | DB outage → generic 500 after 5s (`serverSelectionTimeoutMS`) | Fair trade-off; `/ready` reports 503 instantly |
| 2026-12-02 | API accepts **JSON bodies only** (415 otherwise) via `JsonOnlyMiddleware` | Closes login-CSRF: HTML forms can't send JSON; cross-site `fetch` JSON hits the CORS allow-list |
| 2026-12-02 | Name = **letters only** (any alphabet), single spaces between words | User decision; Unicode `\p{L}` keeps non-Latin names valid |
| 2026-12-02 | Failed sign-ins logged with email as a security audit trail; **hash in production** | Detect attacks on one account; raw email is personal data |
| 2026-12-02 | Font **Nunito** (self-hosted) as free look-alike of their licensed QanelasSoft | Same rounded, friendly feel; no third-party requests (CSP-safe, private) |
| 2026-12-02 | Coral buttons use **near-black text** (6.6:1), not white like easygenerator.com (2.63:1 fails AA) | Brand colour kept, WCAG AA met |
| 2026-12-02 | Focus ring + input outlines darkened (coral-strong, `#8a8a93`) to meet 3:1 non-text contrast | WCAG 1.4.11 |
| 2026-12-02 | Dark mode: blobs use screen blend + warm tones only | Butter/peach looked muddy-olive over charcoal |
| 2026-12-03 | **Light theme by default**; dark only when chosen (persisted) | User preference |
| 2026-12-03 | Style lab (Editorial / Sticker / Pill) compared live → **kept the original** (Nunito, bordered fields) + field icons + button arrow | Original felt most right; lab removed |
| 2026-12-03 | Field focus/typing state is **neutral** (ink border, grey halo) — coral/red reserved for errors | A coral active field read like an error |
| 2026-12-03 | Background blobs **burst out from behind the card** in sync with the headline swoosh, then drift | Signature entrance moment |
| 2026-12-03 | App page: animated welcome hero → **pinned** "Under the hood" panel, 3 short lines rising from blur (CSS sticky + ScrollTrigger scrub) → subtle sign-off. No emoji, no business-themed content | User preference: attractive, quick, not mirroring their product |
| 2026-12-03 | **nginx** (non-root `nginx-unprivileged`) serves the SPA + proxies `/api` on one origin (`:8080`); only port published | Same-origin cookie, CSP + security headers, caching, real client IP |
| 2026-12-03 | Strict CSP: `script-src 'self'`, `style-src 'self'` + `style-src-attr 'unsafe-inline'` (animation libs set style attributes) — verified 0 violations across the full flow | No inline scripts/eval; inline `<style>` still blocked |
| 2026-12-03 | `docker-compose.dev.yml` overlay publishes API/DB on localhost for Vite dev; base compose is production-like | Reviewer runs one command; dev keeps fast HMR |
| 2026-12-03 | CI = **basic + smoke**: backend & frontend jobs (lint, typecheck, tests with coverage gates, build) → Docker stack build + smoke tests. First run green (~3.5 min) | PDF asks for "basic CI/CD"; smoke proves the real deployment shape |
| 2026-12-03 | Dependabot **version updates** (weekly, grouped) + **alerts on**; automatic security-fix PRs **off** | User decision: be warned, decide fixes manually |
| 2026-12-03 | Test MongoDB pinned to 7.0.14 (production major) instead of the library default 8.2 | Test what we ship |
| 2026-12-03 | Fixed 4 Dependabot alerts (glob/minimatch, dev-only via @nestjs/cli) with **scoped** npm overrides; prod tree and prod image proven unaffected | Clean Security tab; Jest's older, unaffected glob left alone |
| 2026-12-03 | Request logs trimmed to `id, method, url, ip, status, responseTime` — no headers | Default pino dumped every request/response header (~2 KB/line); compact lines are cheaper and can't leak cookies |
| 2026-12-03 | Swagger behind an `API_DOCS_ENABLED` flag (on in `.env.example`, off by default in production) | Reviewers running Docker can see the API docs; production can still hide them |
| 2026-12-02 | Per-email lockout → **later** (note only) | IP throttling covers the brief; per-email added if time allows |
| 2026-12-02 | Each sub-phase verified manually now; automated in phase 3 | Fast feedback now, regression safety later |

## Issues found by testing (feeds AI.md)

| Phase | Issue (AI-generated code) | Found by | Fix |
|---|---|---|---|
| 1 | Sign-in skipped bcrypt for unknown emails → timing leak | review | dummy-hash compare (0.194s vs 0.195s) |
| 1 | CORS fell back to `origin: true` with credentials | review | required allow-list |
| 1 | Duplicate sign-up race → 500 | concurrency smoke test | E11000 → 409 |
| 1 | Form-encoded bodies accepted → login CSRF | smoke test | `JsonOnlyMiddleware` (415) |
| 2b | That middleware returned 415 for GET with a stray JSON header → would break `/users/me` | frontend API-layer test | only check requests with a body |
| 2b | …and for body-less browser POSTs (no Content-Type) → would break logout | frontend API-layer test | only reject a *declared* non-JSON type |
| 2c | Cross-tab `BroadcastChannel` created once but closed in effect cleanup → dead after StrictMode remount (cross-tab sign-out silently broken in dev, `postMessage` throws) | integration test under StrictMode | create the channel inside the effect |
| 2c | Devtools stub still bundled in production (`env.isDev` not foldable at build time) | bundle inspection | use `import.meta.env.DEV` directly |
| 3g+ | 404 page was still the unstyled 2d placeholder (planned for 2e, missed) | user question | styled 404 matching the app |
| 3g+ | Swoosh underline only drew ~60% of its width: `pathLength` + `non-scaling-stroke` on a stretched SVG computes dashes in different coordinate spaces (visible ≈ 1/stretch) | measuring the SVG box vs. the visible stroke on the 404 | left-to-right clip-path reveal; verified on all 3 swooshes |
| 3g | `/robots.txt` fell through to index.html (SPA fallback); logo had no intrinsic size | Lighthouse audit | real robots.txt; width/height on images |
| 3d | MSW 3 silently ignored `onUnhandledRequest` (renamed `onUnhandledFrame`) → unmocked requests would only warn and could hit the real network | typecheck of the test setup | renamed + a test proving unmocked requests fail |
| 3c | Malformed JSON echoed the parser's message ("Expected property name… at position 1") — Nest wraps body-parser SyntaxErrors into BadRequestException(err.message); manual smoke only checked the code | e2e error-shape assertion | fixed message for 400s |
| 3c | Requests failing body parsing had **no requestId** (id assigned by logger middleware, which runs after parsing) | same e2e assertion | dedicated request-id middleware runs first; logger reuses it |
| 2h | Security headers would have been duplicated on /api (nginx + helmet) | design review of add_header inheritance | headers only in web locations; API keeps helmet's (verified CSP sent once) |
| 2h | Log check falsely flagged spoofed IPs (pino logs the raw header) | nginx check script | assert nginx appends real IP as last hop; limiter verified unaffected by spoofing |
| 2g | Scroll-lit statement never finished: progress was tied to page scroll extent, which varies with screen height | user report + opacity sampling at 6 depths, desktop and 375×667 | pinned sticky panel: progress bound to its own tall track → always completes (verified both sizes) |
| 2g | Sign-out card looked plain | user feedback | boxless message on blurred veil: self-drawing check, title, auto-continue bar, Skip |
| 2g | Expiry / other-tab sign-out switched route *before* the veil covered the page (visible cut) | sampling veil opacity + path every 100ms in a second tab | same veil-first order as user sign-out |
| 2g | Single 561 KB core bundle after shared UI landed in both pages | build warning | vendor chunk groups (react / data / motion / gsap / forms) |
| 2g | Card grid left an empty 3rd column; badges wrapped at 320px | screenshots | 2-column grid, `nowrap` badges, wrapping card header |
| 2f | Submit focused the wrong field: RHF focuses by *registration* order, and Name registers last (appears on mode switch) | browser keyboard test | focus first `[aria-invalid]` in DOM order |
| 2f | Element-less child routes (used only for matching/titles) made React Router warn in the dev console | integration test stderr | explicit `element: null` |
| 2f | Single 500 KB+ JS bundle | build warning | route-level code splitting (lazy pages) |
| 2f | "Create account" tab label wrapped at 320px | iframe at 320px | `nowrap` + container query |
| 2e | Burst animation: blobs invisible during flight (GSAP opacity fought a CSS transition + StrictMode double effect read a mid-transition value) | sampling opacity every 200ms in the browser | burst on a wrapper, drift on the inner blob — no shared properties |
| 6 | Focus sometimes stayed on the submit button after a server error on slow machines (focus ran on an animation frame, before React drew the error) | flaky CI run | focus request is React state set with the errors, so the form re-renders in the same commit and focuses right after it (a first ref-based fix still failed on CI) |
| 2e | Button text + trailing icon wrapped onto two lines (CSS reset makes svg block) | dark-mode screenshot | flex label wrapper |
| 2e | First token pass failed WCAG on 3 pairs (light success text, focus ring, input outline) | contrast script over every token pair | darkened each to pass |
| 2d | Tab title + screen-reader announcement said "Home" while the session was still loading — for a page an anonymous visitor never reaches | routing integration test | no title/announcement until guards resolve |

## Definition of done
- [ ] Every PDF requirement ticked in [07-submission.md](./07-submission.md)
- [ ] Every row in the security matrix in [03-security.md](./03-security.md) has code **and** a test
- [ ] `docker compose up --build` from a fresh clone → app works at `http://localhost:8080`
- [ ] CI green
- [ ] AI.md written from real notes, not generic
