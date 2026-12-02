# 03 — Security Plan

Every security requirement → what threat it stops → where it lives → how it's proven (test).

## Security matrix

| # | Requirement | Threat | Implementation | Test |
|---|-------------|--------|----------------|------|
| 1 | **Rate limiting** | Brute-force passwords, credential stuffing, signup spam | `@nestjs/throttler` global 100/min + signin 5/min + signup 5/min per IP; `trust proxy` for real IP | e2e: 6th signin within a minute → 429 |
| 2 | **Data validation** | Garbage/malicious input, mass assignment | BE: `class-validator` DTOs + `whitelist` + `forbidNonWhitelisted` + max lengths + 10kb body limit. FE: zod (UX only — **backend is the authority**) | Unit: DTO rule table. e2e: extra field → 400 |
| 3 | **CORS** | Other sites calling the API with the user's cookies | Explicit `CORS_ORIGINS` allow-list (required env), `credentials: true`, limited methods. Prod is same-origin via nginx anyway | e2e: `Origin: https://evil.com` → no `Access-Control-Allow-Origin` |
| 4 | **Injection (SQL → NoSQL)** | `{"email":{"$ne":null}}` operator injection logs in as someone else | Typed DTOs reject objects; Mongoose `sanitizeFilter` + `strictQuery`; repo takes primitives only; ObjectId guard | e2e: operator payload on signin → 400, never 200 |
| 5 | **Routing** | Accessing protected pages/API without auth; open redirects | BE: `JwtAuthGuard` on protected routes, 404 for unknown. FE: `ProtectedRoute`, `PublicOnlyRoute`, internal-only `from` redirect | e2e: `/users/me` without cookie → 401. FE: guard redirect test |
| 6 | **Error handling** | Leaking stack traces / DB internals; inconsistent errors | `AllExceptionsFilter`, uniform shape, generic 500, `requestId` for correlation, full error only in logs | e2e: invalid ObjectId / forced error → 500 generic body |
| 7 | **Password rules** | Weak passwords; bcrypt 72-byte truncation; offline cracking | 8–72 chars, letter + number + special (same regex FE/BE); bcrypt cost 12; hash never returned; generic "invalid email or password"; dummy-hash compare against timing attacks | Unit: rule table; unit: unknown-user path still calls compare |
| 8 | **JWT token storage** | XSS token theft; CSRF; long-lived stolen tokens | **httpOnly + Secure + SameSite=Strict cookie**, `path=/api`, short expiry (1h), pinned HS256, issuer/audience, logout clears cookie | e2e: `Set-Cookie` contains `HttpOnly; SameSite=Strict`; body has no token |
| 9 | **Env file** | Secrets in git; app booting with weak/missing config | `.env` git-ignored, `.env.example` committed, typed validation (JWT secret ≥ 32 chars), fail-fast boot, no default secret in compose | Unit: env validation rejects short secret |
| + | Security headers | Clickjacking, MIME sniffing, XSS | `helmet()` on API; CSP + headers in nginx for SPA | e2e: response has `x-content-type-options: nosniff` |
| + | Log hygiene | Passwords/tokens ending up in logs | pino `redact` for password, cookie, authorization, set-cookie | Manual check / unit on logger config |
| + | Dependencies | Known CVEs | `npm audit --audit-level=high` in CI, Dependabot | CI |

---

## 7. JWT token storage — httpOnly cookie vs Bearer

You used **Bearer** before. Here's the full picture.

### How Bearer works (what you've done before)

```
1. POST /signin  → 200 { accessToken: "eyJhbGc..." }
2. JS saves it:    localStorage.setItem('token', accessToken)
3. Every request:  Authorization: Bearer eyJhbGc...   (JS adds header manually)
```
The **token lives somewhere JavaScript can read** (localStorage, sessionStorage, or a JS variable).

### How an httpOnly cookie works

```
1. POST /signin  → 200 { user }
                   Set-Cookie: access_token=eyJhbGc...; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=3600
2. Browser stores it in its cookie jar. JS CANNOT read it (document.cookie doesn't show it).
3. Every request to /api/*: browser attaches `Cookie: access_token=...` automatically.
```

### The cookie attributes, one by one

| Attribute | What it does | Why we want it |
|-----------|--------------|----------------|
| `HttpOnly` | Hides the cookie from JavaScript | An XSS bug can't **read/exfiltrate** the token |
| `Secure` | Only sent over HTTPS | No leaking over plain HTTP (off for localhost dev) |
| `SameSite=Strict` | Browser won't send it on requests that originate from **another site** | Blocks CSRF (evil.com can't make your browser call our API with your cookie) |
| `Path=/api` | Only sent to API routes | Not attached to static asset requests |
| `Max-Age` | Expiry | Matches JWT `exp`; browser drops it |

### The trade-off — it's about which attack you defend against

| | Bearer in localStorage | httpOnly cookie |
|---|---|---|
| **XSS** (attacker runs JS on your page) | ❌ `localStorage.getItem('token')` → sent to attacker → they use it **from their machine, for hours** | ✅ Token can't be read. Attacker can still make requests *while the victim's tab is open* — bad, but contained and not portable |
| **CSRF** (other site triggers a request) | ✅ Immune — browser never auto-attaches headers | ⚠️ Cookies are auto-sent → **must mitigate**: `SameSite=Strict` + strict CORS + JSON-only API |
| Survives page reload | Yes | Yes |
| Logout | Delete from storage (token still valid until exp) | Server clears cookie (token still valid until exp — same) |
| Non-browser clients (mobile, CLI) | Natural fit | Awkward → we keep Bearer as a **fallback extractor** |
| Cross-domain APIs | Easy | Needs same-site setup or `SameSite=None; Secure` + CSRF token |

**Key insight:** XSS is the more common and more damaging bug in SPAs (one vulnerable npm dependency is enough). CSRF is fully mitigated by modern browser `SameSite` + CORS. So cookie wins for browser apps — this is what OWASP recommends.

### Why CSRF is covered in our setup

1. `SameSite=Strict` — the browser won't attach the cookie to any request initiated from another site.
2. Same-origin deployment (nginx serves SPA and proxies `/api`) — no cross-origin requests at all.
3. CORS allow-list — even if something slips, a foreign origin can't read responses.
4. API only accepts `application/json` — HTML forms can't send JSON without a CORS preflight, which fails for foreign origins.
5. State-changing endpoints are `POST` only — no side effects on `GET`.

(If the frontend and API ever lived on different sites, we'd add a double-submit CSRF token. Document as "next step".)

### Note on "localhost"
`localhost:5173` and `localhost:3000` are **same-site** (ports don't matter for SameSite), but cross-*origin* (ports do matter for CORS). The Vite proxy makes them same-origin in dev, so it all just works.

### What changes vs Bearer — in our code

| Layer | Bearer (current) | Cookie (target) |
|-------|------------------|-----------------|
| Sign-in/up response | `{ accessToken, user }` | `{ user }` + `Set-Cookie` |
| JwtStrategy | `fromAuthHeaderAsBearerToken()` | cookie extractor, Bearer fallback |
| New endpoint | — | `POST /auth/logout` clears cookie |
| main.ts | — | `cookie-parser`, CORS `credentials: true` (already) |
| Frontend | store token, set header | `withCredentials: true`, store nothing; ask `/users/me` on load |

### Production upgrades (mention in README "next steps", don't build now)
- Short access token (15m) + **refresh token** (httpOnly, rotated, stored hashed in DB, revocable).
- Server-side revocation list / token version on user for "logout everywhere".
- **Per-email lockout** (planned as a later addition): 5 failed sign-ins per email per 15 min → temporary lock / progressive delay. IP limits alone don't stop distributed attacks on one account.
- Email verification, breached-password check (HIBP k-anonymity API).

## Interview talking points
- "Validation on the frontend is for UX; validation on the backend is for security."
- "Mongo isn't immune to injection — operator injection is the NoSQL equivalent."
- "I chose httpOnly cookies because XSS is the likelier threat; I closed CSRF with SameSite=Strict, same-origin deployment and a CORS allow-list."
- "Sign-in always runs bcrypt, so response time doesn't reveal whether an email exists."
