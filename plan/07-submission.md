# 07 — Preparation for Submission

## 1. Git setup (do this first — before more code)

```bash
cd EasyGenerator
git init -b main
```
- `.gitignore` additions:
  ```
  Full_Stack_Test_Task_easyGenerator.pdf   # marked "Internal" — don't publish it
  notes/                                    # if you keep the AI log private
  ```
- Already ignored and verified: `.env`, `node_modules/`, `dist/`, `backend/.claude/`, `backend/.agents/`, `AGENTS.md`, `CLAUDE.md`.
  - Decided: agent guidance files (CLAUDE.md, AGENTS.md, .claude/, .agents/) stay local and untracked. Only **AI.md** is submitted; it describes how those files steered the AI.
- Secret check before first commit:
  ```bash
  git status --ignored        # confirm backend/.env is ignored
  git add -A && git diff --cached --name-only | grep -E '\.env$' && echo "STOP: env staged"
  ```
- Meaningful history (one commit per phase, conventional commits):
  ```
  chore: initial scaffold (nest api, vite react, docker compose)
  feat(api): harden security (throttling, helmet, cors, cookie auth, nosql sanitization)
  feat(api): structured logging, unified error handling, swagger
  feat(web): routing, auth provider, http client
  feat(web): sign-up and sign-in pages with validation
  feat(web): app page with logout
  test(api): unit and e2e coverage
  test(web): schema and component tests
  ci: github actions pipeline and dependabot
  docs: readme and AI.md
  ```

## 2. Publish

```bash
gh repo create easygenerator-auth-task --public --source=. --remote=origin --push
```
- Repo description + topics (`nestjs`, `react`, `typescript`, `mongodb`, `authentication`).
- Confirm CI is green on GitHub.

## 3. Fresh-clone verification (the reviewer's experience)

```bash
cd /tmp && git clone <repo-url> check && cd check
cp .env.example .env && sed -i '' "s|^JWT_SECRET=.*|JWT_SECRET=$(openssl rand -base64 48)|" .env
docker compose up --build
```
Then run the manual smoke test from [04-testing.md](./04-testing.md#manual-smoke-test-before-submission).
Also: `npm ci && npm test` in each app from the clone.

## 4. Requirements checklist (from the PDF)

### Frontend
- [ ] React + **TypeScript**
- [ ] Sign-up: Email (valid format)
- [ ] Sign-up: Name (min 3 chars)
- [ ] Sign-up: Password ≥ 8, ≥ 1 letter, ≥ 1 number, ≥ 1 special char
- [ ] Sign-in: Email + Password
- [ ] App page shows exactly **"Welcome to the application."**
- [ ] (Optional) Logout button

### Backend
- [ ] NestJS + MongoDB
- [ ] Sign-up endpoint enforcing the same field rules
- [ ] Sign-in endpoint
- [ ] At least one protected endpoint (`GET /api/users/me`)
- [ ] README with how to work with the repo

### Submission
- [ ] Public GitHub repo
- [ ] **AI.md** (prompts that worked, what was corrected, decisions made differently)

### Scoring criteria coverage
- [ ] Functionality — all of the above working end-to-end
- [ ] Production-readiness — security matrix complete (03-security.md)
- [ ] Code quality — layered backend, feature-sliced frontend, lint + typecheck clean
- [ ] Delivery speed — note total time in AI.md
- [ ] Bonus: Logging ✓ Error handling ✓ Testing ✓ CI/CD ✓ API docs ✓

## 5. Final polish
- [ ] No `console.log`, no TODOs left, no commented-out code
- [ ] Brand attribution note present in README
- [ ] Both READMEs are no longer boilerplate
- [ ] `plan/` folder: keep it (shows process) and link it from AI.md
- [ ] Screenshots in README

## 6. Message to the recruiter (template)

> Hi <name>, here's my submission for the Full Stack test task: <repo-url>
> Quick start: `cp .env.example .env && docker compose up --build`, then open http://localhost:8080.
> Highlights: httpOnly-cookie JWT auth, rate limiting, NoSQL-injection hardening, unified error handling, structured logging, Swagger, unit + e2e tests, CI. AI usage is documented in AI.md.
> Happy to walk through any of the decisions.
