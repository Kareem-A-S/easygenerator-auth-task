# 05 — CI/CD Plan

"Basic CI/CD" is a bonus criterion. Keep it simple, fast and green.

## `.github/workflows/ci.yml`

Triggers: `push` to `main`, all `pull_request`s. `concurrency` cancels superseded runs.

```yaml
name: CI
on:
  push: { branches: [main] }
  pull_request:
concurrency: { group: ci-${{ github.ref }}, cancel-in-progress: true }
permissions: { contents: read }

jobs:
  backend:
    runs-on: ubuntu-latest
    defaults: { run: { working-directory: backend } }
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm, cache-dependency-path: backend/package-lock.json }
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm test -- --coverage
      - run: npm run test:e2e          # mongodb-memory-server, no service container needed
      - run: npm run build
      - run: npm audit --omit=dev --audit-level=high

  frontend:
    runs-on: ubuntu-latest
    defaults: { run: { working-directory: frontend } }
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm, cache-dependency-path: frontend/package-lock.json }
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm test
      - run: npm run build
      - run: npm audit --omit=dev --audit-level=high

  docker:
    needs: [backend, frontend]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: cp .env.example .env
      - run: docker compose build
```

Notes:
- `mongodb-memory-server` downloads a Mongo binary on first run — cache `~/.cache/mongodb-binaries` with `actions/cache` if it's slow.
- `npm audit` can be flaky on brand-new advisories; if it blocks on a dev-only transitive issue, scope with `--omit=dev` (already) and document.
- Pin actions to major versions (fine for a test task; SHA-pinning is the stricter option — mention it).

## `.github/dependabot.yml`

```yaml
version: 2
updates:
  - { package-ecosystem: npm, directory: /backend,  schedule: { interval: weekly } }
  - { package-ecosystem: npm, directory: /frontend, schedule: { interval: weekly } }
  - { package-ecosystem: github-actions, directory: /, schedule: { interval: weekly } }
  - { package-ecosystem: docker, directory: /backend, schedule: { interval: weekly } }
```

## CD (describe, don't over-build)

Out of scope to deploy, but show the path in README:
- Optional job on `main`: build & push images to GHCR (`ghcr.io/<user>/easygen-auth-{api,web}`) with `docker/build-push-action`.
- Deploy target suggestion: any container host (Fly.io / Render / ECS) + MongoDB Atlas; secrets from the platform's secret store, never from the repo.

## Repo hygiene
- README CI badge.
- Branch protection on `main` requiring CI (mention; optional for a solo repo).

## Tasks
- [ ] Add `lint` / `typecheck` / `test` scripts both apps (see 02/01)
- [ ] `ci.yml`
- [ ] `dependabot.yml`
- [ ] Badge in README
- [ ] First push → confirm green
