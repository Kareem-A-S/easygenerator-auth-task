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
| 6 | Backend hardening — httpOnly cookie auth, rate limiting, validation, injection/CSRF defences, error contract, logging, Swagger, health/readiness | Code + tests | The security checklist, every security decision (see below) |
| 7 | Frontend product — routing, auth state, forms, design system, app page, sign-out, 404 (sign-in and sign-up merged into one `features/auth` card) | Code + tests | Every design and UX decision (see below) |
| 8 | Docker + nginx | Config | Kept nginx once I understood it as a security layer (one origin, CSP/headers, real client IP), not just caching |
| 9 | Tests — backend unit + e2e, frontend, smoke scripts | Tests + test infrastructure | Strategy: isolated in-memory DB, fake API (MSW), no shared dev stack |
| 10 | CI/CD — GitHub Actions, Dependabot | Workflow + config | Scope: basic CI/CD + full-stack smoke test |

### My input on security

- **Defined the checklist** the backend had to meet: rate limiting, data validation, CORS, injection prevention, routing, error handling, password rules, JWT token storage, env-file handling.
- **Token storage:** I had only used Bearer tokens before. I had the trade-off explained (XSS vs CSRF) and chose an **httpOnly, SameSite=Strict cookie**, with Bearer kept only as a fallback for non-browser clients.
- **Rate limiting first:** prioritised limits on sign-up and sign-in, raised sign-up from 3 to **5 attempts/min** (3 is too tight for shared office IPs), and had the limits made **configurable via env**. Per-email lockout noted as a later improvement.
- **Duplicate emails** treated as a must-fix — including the race where two sign-ups arrive at the same time.
- **HTTP status codes** kept out of the domain layer: domain errors carry a code, mapped to HTTP in one shared place.
- **Asked whether re-checking the user on every request is industry standard** — it isn't for stateless JWTs; I decided against it and kept a short token lifetime instead.
- **Readiness:** a `/ready` endpoint that confirms MongoDB is reachable, separate from `/health`.
- **Asked for a gap review after the backend phase** — that surfaced the login-CSRF hole (HTML form posts), now blocked.
- **Names letters-only** (no digits or symbols); failed sign-ins logged as a security trail, **labelled to be hashed in production**.
- **Input behaviour:** no autocorrect/autocapitalize on email and password, but password-manager autocomplete kept.
- **Dependabot alerts on, automatic fix PRs off** — I want to be warned and decide fixes myself.
- **Questioned the rate limiter's behaviour** when I was blocked "after one failed password" and suspected a lifetime counter — had it proven from logs and source (it's a rolling 60 s window; my test runs had shared the counter).

### My input on design

- **Pulled the brand colours** from easygenerator.com myself and kept their logo — an original UI on their brand, not a clone of their sign-in.
- **Light theme by default**, dark mode optional, with a **smooth circular reveal** when switching.
- **Layout:** one card that morphs between sign-in and sign-up over a softly moving background.
- **Inputs and buttons felt "too AI / like the AWS console"** — had three alternative styles built side by side, compared them live, and kept the original.
- **Typing state neutral:** coral while typing read like an error. **Errors use the brand colour closest to red**, on the field's label as well as its border.
- **Password feedback that feels alive** (GSAP / React Bits level) without being loud.
- **Background shapes burst out from behind the card** in sync with the headline underline drawing in.
- **Removed what didn't earn its place:** dotted background, subtitle, the emoji, and business-themed placeholder content on the app page.
- **Calm sign-out**, never an alarming jump — and I sent back the first version of the sign-out card for looking plain.
- **App page:** asked for something attractive instead of filler — a short scroll moment — and flagged when its text didn't finish revealing and didn't look right.
- **Smooth responsiveness at any screen size**, and **accessibility labels/metadata as a standard**, not decoration.
- **Asked whether a 404 existed** — it was still a placeholder; now styled to match.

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
- The design rework I asked for is listed under *My input on design* above.

**4. Tests**
- Malformed JSON leaked the parser's internal message and had no request id — found by the new e2e tests.
- A testing library had renamed an option, so unmocked requests could have reached the real network.
- Tests ran on MongoDB 8 while production runs 7.
- Early tests ran against my dev backend and used up my sign-in attempts; tests are now fully isolated.
- The underline accent only drew ~60% of its width, and the 404 page was still an unstyled placeholder — both found while reviewing the finished UI.

**5. CI/CD**
- Scaled CI/CD back to what the brief asks for: basic CI/CD plus a full-stack smoke test.
