# 06 — Documentation Plan

Required: README ("basic information on how to work with the repo") and **AI.md (not optional)**. Bonus: API docs.

## 1. Root `README.md`

Outline:
1. **Title + one-liner + CI badge**
2. **Screenshots** — sign-up, sign-in, app page (2–3 PNGs in `docs/screenshots/`)
3. **Tech stack** — table (React 19, Vite, TS, react-hook-form, zod / NestJS 11, Mongoose, Passport-JWT, pino / MongoDB 7 / Docker, GitHub Actions)
4. **Quick start (Docker)**
   ```bash
   cp .env.example .env      # set JWT_SECRET (openssl rand -base64 48)
   docker compose up --build
   # Web: http://localhost:8080   API docs: http://localhost:3000/api/docs (dev)
   ```
5. **Local development** — run Mongo via compose, `npm run start:dev` in backend, `npm run dev` in frontend (Vite proxies `/api`)
6. **Environment variables** — table: name, required, default, description
7. **Scripts** — per app: dev, build, lint, typecheck, test, test:e2e
8. **API** — endpoint table + error shape + link to Swagger
9. **Architecture** — small diagram (browser → nginx → Nest → Mongo) + backend layers (presentation → application → domain ← infrastructure) + frontend feature-sliced folders
10. **Security** — short version of the matrix in `plan/03-security.md` (rate limiting, validation, CORS, NoSQL injection, cookie auth, error handling, password policy, env)
11. **Testing** — what's covered, how to run
12. **Design decisions & trade-offs** — cookie vs Bearer, 409 on duplicate email (UX vs enumeration), in-memory throttler, no refresh tokens (time-box)
13. **What I'd do next** — refresh tokens + rotation, email verification, account lockout per user, Redis throttler, OpenTelemetry, deploy pipeline
14. **Project structure** — tree (2 levels)

## 2. `AI.md` (mandatory — evaluated on judgement, not disclosure)

Keep a running log **while working** (`notes/ai-log.md`, git-ignored or committed) so AI.md is concrete. Structure:

1. **Tools used** — Claude Code (CLI), any IDE assistant; project-level guidance files (the NestJS skills / CLAUDE.md you set up) and why.
2. **Workflow** — how AI was used per phase: requirements analysis of the PDF → gap analysis → this plan → scaffolding → hardening → tests → docs. You reviewed every diff.
3. **AI-assisted parts** — table: area | AI-generated | hand-written / heavily edited.
4. **Prompts that worked well** — 3–5 real examples with why they worked (e.g. giving the exact PDF rules + "keep regexes identical FE/BE"; asking for a security gap analysis against a named checklist; asking for table-driven tests).
5. **What I corrected or reworked** — concrete items, e.g.:
   - CORS fell back to `origin: true` with credentials → made allow-list required.
   - Sign-in returned early for unknown users (timing leak) → dummy-hash compare.
   - Duplicate-email race produced a 500 → E11000 mapping.
   - Missing `MaxLength(72)` for bcrypt truncation.
   - Mixed Jest + Vitest configs and an ESLint script with no ESLint installed.
   - Considered dropping the company logo (impersonation concern) → kept it deliberately since the submission is for easygenerator; added attribution.
   - (add the real ones as they happen)
6. **Decisions I made differently from AI suggestions** — e.g. kept clean-architecture layers vs simpler service; chose cookie over Bearer after weighing XSS vs CSRF; didn't add refresh tokens (time-box); chose react-hook-form vs hand-rolled.
7. **Verification** — how output was validated: tests, manual DevTools cookie check, injection payload tried by hand, `npm audit`.
8. **Time spent** — rough per phase (speed is scored).

## 3. App-level READMEs
- `backend/README.md` — replace Nest boilerplate: scripts, env, module layout, how to add a feature module.
- `frontend/README.md` — replace Vite boilerplate: scripts, folder conventions, design-system contract (from `shared/styles/index.css`).

## 4. API docs
- Swagger at `/api/docs` (see 02-backend.md §11). Mention in README with screenshot optional.

## 5. In-code docs
- Short JSDoc only where the *why* isn't obvious (dummy hash, sanitizeFilter, cookie attributes, throttle numbers). No comment noise.

## Tasks
- [ ] Start `notes/ai-log.md` now
- [ ] Root README
- [ ] AI.md
- [ ] Backend + frontend READMEs
- [ ] Screenshots
- [ ] Root `.env.example` complete and commented
