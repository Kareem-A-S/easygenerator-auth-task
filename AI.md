# AI.md

I used two AI tools on this task:

- **Cursor (Composer)** for the first scaffolding and architecture pass (see *Earlier scaffolding* below).
- **Claude Code** (Anthropic's CLI agent) as a pair programmer for the hardening, product and testing work, plus Claude in Chrome for visual checks of the UI.

## Claude Code — hardening, product and tests

### Which parts were AI-assisted

| Area | AI-assisted | My part |
|---|---|---|
| Backend hardening — cookie auth, rate limiting, validation, injection/CSRF defences, error contract, logging, Swagger, health/readiness | Code + tests | Security requirements, httpOnly cookie over Bearer, rate limits, name/password rules |
| Frontend — routing, auth state, forms, design system, app page, sign-out, 404 | Code + tests | Look and feel, brand use, every visual iteration, UX rules (neutral typing state, calm sign-out) |
| Docker + nginx | Config | Single origin behind nginx, non-root containers |
| Tests — backend unit + e2e, frontend, smoke scripts | Tests + test infrastructure | Strategy: isolated in-memory DB, fake API (MSW), no shared dev stack |
| CI/CD — GitHub Actions, Dependabot | Workflow + config | Scope: basic CI/CD + full-stack smoke test |
| Planning (`plan/`) | Drafts | All decisions (logged in `plan/README.md`) |

### Prompts / approaches that worked

- **Gap analysis first.** Starting with *"read the brief and tell me exactly where we are versus an industry-grade, secure app"* produced a phase plan before any code was written.
- **A concrete checklist instead of "make it secure".** Listing *rate limiting, data validation, CORS, injection prevention, routing, error handling, password rules, JWT token storage, env file* got every item implemented and tested.
- **Discuss each phase before building.** Asking for the scope, how to improve it and the decisions needed — then saying "go" — kept me in control and avoided reworking code I hadn't agreed to.
- **Small sub-phases, each tested and committed.** Most bugs below were caught by these checks, not by reading code.
- **Asking for explanations** of anything I couldn't defend myself (cookie vs Bearer, CSRF, nginx, MSW), so I own the result.
- **Asking for evidence, not reassurance** — e.g. a rate-limit surprise was traced through the backend logs.
- **Comparing options live** — three visual styles switchable in the browser made the design decision quick.

### What I had to correct or rework

Full list, with how each was found: `plan/README.md` → *Issues found by testing*.

**Security / backend**
- Sign-in skipped bcrypt for unknown emails → timing leak revealing registered emails. Fixed with a dummy-hash compare.
- CORS fell back to allowing any origin (with credentials) when the env var was missing → allow-list made required.
- Two simultaneous sign-ups with one email returned 500 → duplicate-key error mapped to 409.
- The API accepted HTML form bodies (login CSRF). The fix then broke `/users/me` and logout in two different ways; caught by tests and corrected.
- Malformed JSON leaked the parser's internal message and had no request id.

**Frontend**
- Cross-tab sign-out was silently broken in development (React StrictMode).
- After a failed submit, focus jumped to the wrong field.
- Sign-out after session expiry showed a sudden cut instead of the calm transition.
- The underline accent only drew ~60% of its width.
- The 404 page was left as an unstyled placeholder.

**Rework I asked for**
- Removed the AI's suggestions to drop the brand logo and to restyle inputs and buttons; kept the original style.
- Replaced a coral input focus state (looked like an error) with a neutral one.
- Rebuilt the app page twice, removing generated placeholder content.
- Scaled CI/CD back to what the brief asks for (basic + smoke test).

**Tooling**
- A testing library had renamed an option, so unmocked requests could have reached the real network.
- Tests ran on MongoDB 8 while production runs 7.
- Early tests ran against my dev backend and used up my sign-in attempts; tests are now fully isolated.

## Earlier scaffolding (Cursor / Composer)

Before the Claude Code hardening and product pass above, I used **Cursor (Composer)** for the first scaffolding and architecture pass.

### Which parts were AI-assisted (this phase)

| Area | AI-assisted | My part |
|---|---|---|
| Repo layout — `frontend/`, `backend/`, `database/` | Scaffold | Asking for structure + deps first, not a full app |
| Frontend — Vite/React/TS, feature folders (`login` / `signup` / `home` + `shared`), `@/` alias | Structure | Rejecting layer-first folders; choosing feature-based Clean Architecture |
| Design system foundation — CSS tokens from Easygenerator colours, reset/global/typography, primitives (`Button`, `Input`, `Label`, `Field`, `BrandLogo`), logo asset | Tokens + primitive CSS/TS | No UI framework; brand colours; insisting on a strict custom design system |
| Backend — NestJS + Mongo auth skeleton, Dockerfiles + compose for API/Mongo | First implementation | Nest 11 over Nest 12; later requiring feature modules |
| Backend restructure — `modules/auth`, `modules/users`, `shared` (JWT), HTTP DTOs in presentation, plain use-case commands, `@modules` / `@shared` aliases | Rework | Pushing for feature-sliced Clean Architecture after reviewing the first shape |

### Prompts / approaches that worked

- Asking for a **full inventory** of what had been generated before deciding what to keep.
- **Architecture discussion before more code** (Nest vs Node, DTOs, fat modules, anemic entity, path aliases).
- **Feature-based frontend** with `domain` / `data` / `presentation` per feature + `shared`.
- A **real site tour** for brand signals — then explicitly *not* cloning Easygenerator’s live sign-in (that would be creepy, not impressive).
- **“Proceed” only after** agreeing the backend should be feature-sliced and DTOs should leave the application layer.

### What I had to correct or rework (this phase)

- **Scope overrun:** I asked for folder structure and dependency setup; the agent read the PDF and implemented a full auth backend, Docker, and more without permission. I stopped that and continued step by step.
- **Frontend layout:** First pass was global Clean Architecture folders (mostly empty). Reworked to feature-based (`features/login|signup|home` + `shared`).
- **Backend shape:** First Nest scaffold pulled Nest 12 / ESM / Observe and flaky installs → pinned to Nest 11 + CommonJS. Auth was one fat `AuthModule` with DTOs in `application/` → restructured into `auth` / `users` / `shared` with presentation DTOs and command types.
- **Design direction:** Agent suggested matching product auth UI closely; I rejected that in favour of an original UI on their brand colours, aiming to outdo a clone.
- Path aliases were declared then unused; fixed to `@modules/*` and `@shared/*` with proper resolution for Nest build/dev.
