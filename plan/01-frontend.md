# 01 — Frontend Plan

React 19 + TypeScript 7 + Vite 8. Existing: design tokens, UI primitives (`Button`, `Field`, `Input`, `Label`, `BrandLogo`), feature folders.

## Decisions

| Area | Decision |
|---|---|
| Forms | **react-hook-form + zod** (`@hookform/resolvers`) |
| Server state | **TanStack Query** — caching, request de-duplication, retries, mutation state, devtools |
| HTTP | axios instance, `withCredentials`, 10s timeout, errors normalised to `ApiError` |
| Auth token | httpOnly cookie only — the frontend never sees it; session = `GET /api/users/me` |
| Validation timing | on blur, then live while correcting |
| Rule parity | Rules written by hand on both sides, kept identical, each file references the other (no shared test fixture) |
| Layout | **A — "living canvas"**: slowly drifting brand-colour shapes behind one frosted card; sign-in ↔ sign-up morph inside the same card (sliding tab pill, Name field grows in, card height animates), URL still changes |
| Animation | **Motion** for UI state (card morph, tab pill, field enter/exit, errors, check-mark draw, page + sign-out transitions). **GSAP** for signature moments (drifting background shapes, welcome headline letter reveal, strength-meter shimmer). Both respect `prefers-reduced-motion` |
| Password feedback | Animated strength meter (fills + shifts colour) + 4-rule checklist with self-drawing ✓, subtle shimmer when all pass |
| Errors | Brand-derived coral-red: light `#c0391f` (5.46:1), dark `#ff8a70` (7.84:1). Always colour **+ icon + text + field border/label** |
| Responsive | Fluid type/spacing (`clamp()`), container queries, no breakpoint jumps; verified 320px → ultrawide |
| Dark mode | System default + persisted toggle; **circular reveal** from the toggle (View Transitions API), crossfade fallback |
| Sign-out | Calm for both logout and expiry: slow fade, soft card "You've been signed out to keep your account safe. See you soon 👋", glide to sign-in. No red |
| After sign-up | Auto signed-in → `/app` |
| App page | Top bar (logo, name, theme toggle, logout) + exact **"Welcome to the application."** + playful-professional placeholder cards |
| Accessibility | WCAG 2.2 AA as a standard: `lang`, per-route titles, meta description, landmarks, skip link, labels, `aria-describedby`, `aria-live`, visible focus, keyboard flow, focus first invalid field |
| Brand | Keep easygenerator logo + colours with README attribution; dark mode recolours logo via CSS filter |
| Serving | Dev: Vite proxies `/api` → `:3000`. Docker: **nginx** serves the built files and forwards `/api` → backend (one origin) |

### Field input behaviour

| | Email | Password | Name |
|---|---|---|---|
| autocorrect / spellcheck | off | off | off |
| autocapitalize | off | off | words |
| autocomplete (password managers) | `email` | `new-password` / `current-password` | `name` |

## Sub-phases

| # | Scope | Done when |
|---|---|---|
| **2a** Foundation | strict TS, deps, Vite proxy, env config, scripts, `index.html` metadata, theme bootstrap | dev server up, `/api/health` via proxy, typecheck + build clean |
| **2b** API layer | axios client, `ApiError`, auth API functions, TanStack Query client | typed calls; errors normalised |
| **2c** Auth state | `useSession` (query on `/users/me`), sign-in/up/out mutations, 401 → calm sign-out | reload keeps session |
| **2d** Routing | `/signin`, `/signup`, `/app`, `/`, 404; protected + public-only guards; per-route titles | guards redirect correctly |
| **2e** Design system | tokens (dark theme, error colours, fluid scale), theme toggle + reveal, `AuthCanvas`, `Alert`, `PasswordField`, `PasswordStrength`, `Spinner`, logo fix | primitives accessible in both themes |
| **2f** Auth card | single morphing card for sign-in/up, zod schemas, server-error mapping | all PDF rules enforced; errors land on the right field |
| **2g** App page + sign-out | top bar, welcome headline, placeholder cards, calm sign-out | full flow sign up → app → sign out → sign in |
| **2h** Docker | `frontend/Dockerfile`, `nginx.conf` (proxy, SPA fallback, CSP + headers, caching), compose `web` on `:8080`, backend port hidden, `TRUST_PROXY=1` | full flow on `localhost:8080` |

## Structure

```
src/
  app/            App.tsx, providers.tsx, router.tsx, guards/
  shared/
    api/          http.ts, api-error.ts, query-client.ts
    auth/         auth.api.ts, useSession.ts, useAuthActions.ts, types.ts
    config/       env.ts
    theme/        ThemeProvider.tsx, useTheme.ts
    motion/       presets.ts (durations/easings), useReducedMotion
    validation/   auth-rules.ts  (mirrors backend auth-field.rules.ts)
    ui/           primitives
    styles/       tokens.css (+ dark), …
  features/
    auth/         domain/ (schemas) · presentation/ (AuthCard, forms, PasswordStrength)
    home/         presentation/ (HomePage, TopBar, placeholder cards)
  pages/          NotFoundPage.tsx
```

## Security checklist
- [ ] No token in storage or JS
- [ ] Internal-only post-login redirect (no open redirect)
- [ ] No `dangerouslySetInnerHTML`
- [ ] CSP + security headers from nginx (no inline scripts)
- [ ] Double-submit prevention, generic sign-in error, friendly 429
