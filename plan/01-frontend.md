# 01 — Frontend Plan

React 19 + TypeScript + Vite. Already in place: design tokens (`src/shared/styles/tokens.css`), UI primitives (`Button`, `Field`, `Input`, `Label`, `BrandLogo`), feature folders (`features/*/{data,domain,presentation}`), deps `axios`, `react-router-dom`, `zod`.

## 1. Look & feel — "same spirit, not a copy"

The goal is to feel like it belongs in the easygenerator family — warm, friendly, light, lots of air — without copying their pages.

**Borrow (spirit):**
- Warm palette already in tokens: coral `--color-primary`, apricot / butter / peach accents, white & `gray-50` surfaces.
- Generous whitespace, large rounded corners (`--radius-lg`), soft shadows (`--shadow-md`).
- Friendly, confident microcopy ("Create your account", "Welcome back").
- Clear single primary action per screen (coral button).

**Brand decision (2026-12-02):** keep the easygenerator logo + wordmark (`shared/ui/brand/`) and brand colors — the submission is *for* easygenerator, so it shows product fit. README carries an attribution note ("brand assets belong to easygenerator, used for this test task only").

**Still don't copy:**
- ❌ Their illustrations, photos, page layouts, headlines or marketing copy — the screens are our own design.
- ❌ Their fonts if licensed — stay on the system stack in tokens.

**Layout:**
```
┌────────────────────────────┬───────────────────────────┐
│  Brand panel (hidden <900px)│   Form card               │
│  warm gradient blobs        │   [logo]                  │
│  (apricot→peach→butter,     │   Create your account     │
│   pure CSS shapes)          │   Email / Name / Password │
│  1-line value statement     │   ✓ live password rules   │
│  3 short benefit bullets    │   [ Create account ]      │
│                             │   Have an account? Sign in│
└────────────────────────────┴───────────────────────────┘
```
- App page: top bar (logo + user name + Logout ghost button), centered hero card with exactly **"Welcome to the application."** plus a soft-colored greeting line "Signed in as {name}".
- Respect the design contract in `shared/styles/index.css`: no raw hex in features; add tokens first (e.g. `--gradient-brand`).
- Add a `PasswordChecklist` primitive and `Alert` primitive (form-level errors) to `shared/ui`.

## 2. Target structure

```
src/
  app/
    App.tsx                 # <AuthProvider><RouterProvider/></AuthProvider>
    router.tsx              # route table
    routes/ProtectedRoute.tsx
    routes/PublicOnlyRoute.tsx
  shared/
    api/http.ts             # axios instance (baseURL '/api', withCredentials)
    api/api-error.ts        # normalize backend error shape → ApiError
    auth/AuthProvider.tsx   # status: 'loading' | 'authenticated' | 'anonymous'
    auth/useAuth.ts
    auth/auth.api.ts        # me(), logout()
    auth/types.ts           # (exists)
    validation/password-rules.ts  # single source of password rules
    config/env.ts           # VITE_API_BASE_URL with default '/api'
    ui/                     # + Alert, PasswordChecklist, AuthLayout
  features/
    signup/
      domain/signup.schema.ts      # zod
      data/signup.api.ts           # POST /auth/signup
      presentation/SignUpPage.tsx
      presentation/SignUpForm.tsx
    login/
      domain/signin.schema.ts
      data/signin.api.ts
      presentation/SignInPage.tsx
      presentation/SignInForm.tsx
    home/
      presentation/HomePage.tsx    # "Welcome to the application." + logout
  pages/NotFoundPage.tsx
```

## 3. Routing (`react-router-dom` v7, `createBrowserRouter`)

| Path | Guard | Component |
|------|-------|-----------|
| `/` | — | redirect → `/app` |
| `/signin` | `PublicOnlyRoute` (authed → `/app`) | `SignInPage` |
| `/signup` | `PublicOnlyRoute` | `SignUpPage` |
| `/app` | `ProtectedRoute` (anon → `/signin`, remembers `from`) | `HomePage` |
| `*` | — | `NotFoundPage` |

- While `status === 'loading'` (initial `/users/me` call) render a centered spinner — prevents the flash of the sign-in page for logged-in users.
- After sign-in, navigate to `location.state.from ?? '/app'` (only internal paths — never redirect to an arbitrary URL → open-redirect prevention).

## 4. Auth state (cookie-based — see 03-security.md)

- **The frontend never sees or stores the token.** The browser holds it in an httpOnly cookie.
- `AuthProvider` on mount calls `GET /api/users/me`:
  - 200 → `authenticated`, store `user` in React state (memory only).
  - 401 → `anonymous`.
- `signIn/signUp` → backend sets cookie and returns `{ user }` → set state.
- `logout` → `POST /api/auth/logout` → clear state → navigate `/signin`.
- axios response interceptor: on 401 from any call except `/users/me` & auth endpoints → dispatch `auth:expired` → provider sets `anonymous` → router redirects.

## 5. HTTP client (`shared/api/http.ts`)

```ts
export const http = axios.create({
  baseURL: env.apiBaseUrl,        // '/api' (same-origin via Vite proxy / nginx)
  withCredentials: true,          // send the cookie
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
});
```
- Error interceptor converts responses into `ApiError { status, code, message, fieldErrors: Record<field, string> }` so forms can map server errors onto fields.
- Network/timeout → friendly "Can't reach the server, try again."

**Dev proxy** (`vite.config.ts`) — keeps frontend and API same-origin in dev, so cookies and CORS are simple:
```ts
server: { port: 5173, proxy: { '/api': 'http://localhost:3000' } }
```

## 6. Forms & validation

- Add `react-hook-form` + `@hookform/resolvers` (industry standard, minimal re-renders, a11y-friendly).
- `shared/validation/password-rules.ts` — **one list drives both zod and the live checklist**:
  ```ts
  export const passwordRules = [
    { id: 'length',  label: 'At least 8 characters',        test: (v: string) => v.length >= 8 },
    { id: 'letter',  label: 'At least one letter',          test: (v: string) => /[A-Za-z]/.test(v) },
    { id: 'number',  label: 'At least one number',          test: (v: string) => /\d/.test(v) },
    { id: 'special', label: 'At least one special character', test: (v: string) => /[^A-Za-z0-9]/.test(v) },
  ] as const;
  ```
  Same regexes as backend `sign-up.dto.ts` — keep them identical (call this out in AI.md).
- Sign-up zod schema: `email` (trim, lowercase, `z.email()`, max 254), `name` (trim, min 3, max 100), `password` (max 72 + rules above).
- Sign-in schema: email valid + password non-empty (don't enforce complexity on sign-in — it leaks rules and blocks legacy users).
- Validate `onBlur`, re-validate `onChange` after first error. Submit button shows spinner + `disabled` while pending (prevents double-submit).
- Server errors: 409 → set error on `email` ("An account with this email already exists"); 400 `details` → map to fields; 401 on sign-in → form-level `Alert` "Invalid email or password"; 429 → "Too many attempts, please wait a minute."

## 7. Frontend security & quality checklist

- [ ] No token in `localStorage` / `sessionStorage` / JS memory.
- [ ] No `dangerouslySetInnerHTML`; React escapes output by default.
- [ ] Correct `autocomplete`: `email`, `name`, `new-password` (sign-up), `current-password` (sign-in) — password managers work.
- [ ] Password show/hide toggle (`aria-pressed`, `aria-label`).
- [ ] Inputs use `type="email"`, `noValidate` on form (we render our own errors), `aria-invalid` + `aria-describedby` (already in `Field`).
- [ ] Open-redirect safe post-login navigation.
- [ ] CSP & security headers served by nginx in production (see 02-backend.md §Docker).
- [ ] Keyboard-only and screen-reader pass; focus first invalid field on submit.
- [ ] Responsive: brand panel collapses below 900px.

## 8. Production build & container

- `frontend/Dockerfile`: `node:22-alpine` build → `nginx:alpine` serve `dist/`.
- `frontend/nginx.conf`:
  - `location /api/ { proxy_pass http://backend:3000; }` → **same origin in prod** (cookie `SameSite=Strict` works, CORS not even needed).
  - SPA fallback `try_files $uri /index.html`.
  - Headers: `Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`.
- Add `frontend` service to `docker-compose.yml` on port `8080`.

## 9. Scripts to add

```json
"typecheck": "tsc -b --noEmit",
"test": "vitest run",
"test:watch": "vitest"
```

## Tasks

- [ ] Brand attribution note in README
- [ ] Tokens: `--gradient-brand`, any missing semantic tokens
- [ ] `Alert`, `PasswordChecklist`, `AuthLayout`, `Spinner` primitives
- [ ] `env.ts`, `http.ts`, `api-error.ts`, Vite proxy
- [ ] `AuthProvider`, `useAuth`, guards, router
- [ ] Sign-up page + schema + API
- [ ] Sign-in page + schema + API
- [ ] Home page with exact welcome text + logout
- [ ] Not-found page
- [ ] Dockerfile + nginx.conf + compose service
- [ ] Replace boilerplate `frontend/README.md`
