# Frontend — React + TypeScript + Vite

Sign-in / sign-up and the app page. Running the whole stack and the overall architecture are in the [root README](../README.md).

## Run alone

```bash
npm ci
npm run dev        # http://localhost:5173 — proxies /api to http://127.0.0.1:3000
```

Needs the API on `:3000` (see the dev overlay in the root README). No environment variables: the app calls `/api` on its own origin.

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` / `preview` | Type-check + production bundle / serve it |
| `npm test` / `test:cov` | Vitest / with coverage gate (85% lines) |
| `npm run lint` · `typecheck` | oxlint · `tsc -b --noEmit` |

Tests run against a fake API (MSW); any request without a mock fails the test.

## Stack

React 19 · react-router 7 · TanStack Query · react-hook-form + zod · axios (`withCredentials`) · Motion + GSAP · CSS modules on design tokens (light/dark).

## Layout

```
src/
  app/            providers, router, route guards, root layout
  features/
    auth/         domain (schemas, error mapping) · presentation (auth card, form, mode switch)
    home/         app page
  pages/          404 · dev-only UI preview
  shared/
    api/          http client, API errors, query client
    auth/         session state, sign-in/out actions, calm sign-out overlay
    theme/        light/dark with a circular reveal
    styles/       tokens, global styles
    ui/           design-system components
    validation/   shared field rules
test/
  unit/  components/  mocks/  setup/  utils/
nginx/            production server config + security headers
```

Path alias: `@/` → `src/`.
