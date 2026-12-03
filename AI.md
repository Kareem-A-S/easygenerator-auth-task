# AI.md

I used AI coding agents throughout this task. Everything below is in the order it happened: scaffolding → backend → frontend → Docker → tests → CI/CD.

## Which parts of the code were AI-assisted

| # | Stage | AI-assisted | My part |
|---|---|---|---|
| 1 | Repo layout — `frontend/`, `backend/`, `database/` | Scaffold | Asking for structure + deps first, not a full app |
| 2 | Frontend structure — Vite/React/TS, feature folders + `shared`, `@/` alias | Structure | Rejecting layer-first folders; choosing feature-based Clean Architecture |
| 3 | Design system foundation — CSS tokens from Easygenerator colours, reset/global/typography, primitives (`Button`, `Input`, `Label`, `Field`, `BrandLogo`), logo asset | Tokens + primitive CSS/TS | No UI framework; brand colours; insisting on a strict custom design system |
| 4 | Backend skeleton — NestJS + Mongo auth, Dockerfiles + compose for API/Mongo | First implementation | Nest 11 over Nest 12 |
| 5 | Backend architecture — `modules/auth`, `modules/users`, `shared`, HTTP DTOs in presentation, plain use-case commands, `@modules` / `@shared` aliases | Rework | Pushing for feature-sliced Clean Architecture after reviewing the first shape |
| 6 | Backend hardening — httpOnly cookie auth, rate limiting, validation, injection/CSRF defences, error contract, logging, Swagger, health/readiness | Code + tests | Security requirements, cookie over Bearer, rate limits, name/password rules |
| 7 | Frontend product — routing, auth state, forms, design system, app page, sign-out, 404 (sign-in and sign-up merged into one `features/auth` card) | Code + tests | Look and feel, brand use, every visual iteration, UX rules (neutral typing state, calm sign-out) |
| 8 | Docker + nginx | Config | Single origin behind nginx, non-root containers |
| 9 | Tests — backend unit + e2e, frontend, smoke scripts | Tests + test infrastructure | Strategy: isolated in-memory DB, fake API (MSW), no shared dev stack |
| 10 | CI/CD — GitHub Actions, Dependabot | Workflow + config | Scope: basic CI/CD + full-stack smoke test |

## What prompts or approaches were effective

- **Structure before code.** Asking for folder structure and dependencies first, then a **full inventory** of what had been generated before deciding what to keep.
- **Architecture discussion before more code** (Nest vs Node, DTOs, fat modules, anemic entity, path aliases) — and saying **“proceed” only after** agreeing on feature-sliced modules and DTOs leaving the application layer.
- **A real site tour for brand signals** — then explicitly *not* cloning Easygenerator’s live sign-in (that would be creepy, not impressive).
- **Gap analysis against the brief.** *"Read the brief and tell me exactly where we are versus an industry-grade, secure app"* produced a phase plan (`plan/`) before the hardening work started.
- **A concrete checklist instead of "make it secure".** Listing *rate limiting, data validation, CORS, injection prevention, routing, error handling, password rules, JWT token storage, env file* got every item implemented and tested.
- **Discuss each phase before building.** Asking for the scope, how to improve it and the decisions needed — then saying "go" — kept me in control.
- **Small sub-phases, each tested and committed.** Most bugs below were caught by these checks, not by reading code.
- **Asking for explanations** of anything I couldn't defend myself (cookie vs Bearer, CSRF, nginx, MSW), so I own the result.
- **Comparing options live** — three visual styles switchable in the browser made the design decision quick.
- **Asking for evidence, not reassurance** — a rate-limit surprise was traced through the backend logs.

## What I had to correct or rework

The full list of issues found during hardening and testing, with how each was found, is in `plan/README.md` → *Issues found by testing*.

**1. Scaffolding**
- **Scope overrun:** I asked for folder structure and dependency setup; the agent read the PDF and implemented a full auth backend, Docker, and more without permission. I stopped that and continued step by step.
- **Frontend layout:** First pass was global Clean Architecture folders (mostly empty). Reworked to feature-based folders + `shared`.
- **Backend shape:** First Nest scaffold pulled Nest 12 / ESM / Observe and flaky installs → pinned to Nest 11 + CommonJS. Auth was one fat `AuthModule` with DTOs in `application/` → restructured into `auth` / `users` / `shared` with presentation DTOs and command types.
- **Design direction:** Matching the product's auth UI closely was suggested; I rejected that in favour of an original UI on their brand colours, aiming to outdo a clone.
- Path aliases were declared then unused; fixed to `@modules/*` and `@shared/*` with proper resolution for Nest build/dev.

**2. Backend hardening**
- Sign-in skipped bcrypt for unknown emails → timing leak revealing registered emails. Fixed with a dummy-hash compare.
- CORS fell back to allowing any origin (with credentials) when the env var was missing → allow-list made required.
- Two simultaneous sign-ups with one email returned 500 → duplicate-key error mapped to 409.
- The API accepted HTML form bodies (login CSRF). The fix then broke `/users/me` and logout in two different ways; caught by tests and corrected.

**3. Frontend**
- Cross-tab sign-out was silently broken in development (React StrictMode).
- After a failed submit, focus jumped to the wrong field.
- Sign-out after session expiry showed a sudden cut instead of the calm transition.
- Rework I asked for: kept the brand logo and the original input/button style after dropping or restyling them was suggested; replaced a coral input focus state (looked like an error) with a neutral one; rebuilt the app page twice, removing generated placeholder content.

**4. Tests**
- Malformed JSON leaked the parser's internal message and had no request id — found by the new e2e tests.
- A testing library had renamed an option, so unmocked requests could have reached the real network.
- Tests ran on MongoDB 8 while production runs 7.
- Early tests ran against my dev backend and used up my sign-in attempts; tests are now fully isolated.
- The underline accent only drew ~60% of its width, and the 404 page was still an unstyled placeholder — both found while reviewing the finished UI.

**5. CI/CD**
- Scaled CI/CD back to what the brief asks for: basic CI/CD plus a full-stack smoke test.
