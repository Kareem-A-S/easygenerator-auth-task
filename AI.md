# AI.md

I used AI coding agents throughout this task. Everything below is in the order it happened: scaffolding → backend → frontend → Docker → tests → CI/CD.

## Which parts of the code were AI-assisted

| #   | Stage                                                                                                                              | What the AI did                             | What I did                                                                                                                                                                                                       |
| --- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Project setup**: folders for the frontend, backend and database                                                                  | Created the folders, installed the packages | Defined the scope: structure and dependencies first, then features one reviewed step at a time, keeping every piece under my control                                                                             |
| 2   | **Frontend folders**: grouped by feature (sign-in, app page) plus a shared folder                                                  | Set up the folders                          | Chose a feature-based Clean Architecture over the first layer-first layout: each feature keeps its own domain and presentation layers, so it stays self-contained and easy to extend                             |
| 3   | **Design basics**: colours, fonts, buttons, inputs, logo                                                                           | Wrote the styles and basic components       | Pulled the brand colours from Easygenerator's site myself and chose a custom design system over a ready-made UI library, so the app looks like an actual product, not a template                                 |
| 4   | **First backend**: sign-up / sign-in with NestJS + MongoDB, in Docker                                                              | Wrote the first version                     | Rejected the brand-new NestJS 12 after its installs kept failing and pinned the stable 11: reliability over novelty                                                                                              |
| 5   | **Backend structure**: split into auth, users and shared parts                                                                     | Reorganised the code                        | Reviewed the first version, found one oversized module mixing every concern, and directed the split into clear layers (web, business logic, database)                                                            |
| 6   | **Backend security**: login cookie, attempt limits, input checks, attack protection, error messages, logs, API docs, health checks | Wrote the code and tests                    | Wrote the security checklist it was built against, made each trade-off (cookie vs token, attempt limits, what to log), and asked for a gap review that found a real hole (details below)                         |
| 7   | **Frontend app**: pages, forms, staying signed in, sign-out, 404                                                                   | Wrote the code and tests                    | Led the design direction: compared alternative styles side by side, rejected iterations that looked generic, and set the rules for how errors, typing and sign-out should feel (details below)                   |
| 8   | **Docker + nginx** (the web server in front of the app)                                                                            | Wrote the config                            | Questioned whether nginx was overkill, and kept it once it was clear it puts the app and API on one address and adds the browser security rules, not just speed                                                  |
| 9   | **Tests**                                                                                                                          | Wrote the tests and their setup             | Noticed I was being blocked after a single failed sign-in, which traced back to the tests sharing my running app, and set the rule: tests get their own temporary database and a fake API, never the running app |
| 10  | **CI/CD** (automatic checks on every push to GitHub)                                                                               | Wrote the workflow                          | Scoped it to what the brief asks, plus one check that starts the full app and tests it end to end; turned on security alerts but kept fixes manual so I decide each one                                          |

### My input on security

- **Defined the checklist** the backend had to meet: rate limiting, data validation, CORS, injection prevention, routing, error handling, password rules, JWT token storage, env-file handling.
- **Where the login token lives:** I had only used Bearer tokens before, which the frontend stores and sends itself, so any malicious script on the page could steal them. I compared the options and chose a **secure cookie that JavaScript cannot read** and that the browser never sends from other websites. Bearer tokens still work for non-browser clients such as API tools.
- **Rate limiting first:** prioritised limits on sign-up and sign-in, raised sign-up from 3 to **5 attempts/min** (3 is too tight for shared office IPs), and had the limits made **configurable via env**.
- **Duplicate emails** treated as a must-fix — including the race where two sign-ups arrive at the same time.
- **HTTP status codes** kept out of the domain layer: domain errors carry a code, mapped to HTTP in one shared place.
- **Readiness:** a `/ready` endpoint that confirms MongoDB is reachable, separate from `/health`.
- **Reviewed the finished backend for remaining gaps:** this found that a form on another website could submit a sign-in on a user's behalf. The API now accepts JSON only, which blocks it.
- **Names letters-only** (no digits or symbols); failed sign-ins logged as a security trail, **labelled to be hashed in production**.
- **Input behaviour:** no autocorrect/autocapitalize on email and password, but password-manager autocomplete kept.
- **Dependabot alerts on, automatic fix PRs off** — I want to be warned and decide fixes myself.

### My input on design

- **Pulled the brand colours** from easygenerator.com myself and kept their logo.
- **Light theme by default**, dark mode optional, with a **smooth circular reveal** when switching.
- **Layout:** one card that morphs between sign-in and sign-up over a softly moving background.
- **Iterated on the design until it was right:** the first inputs and buttons looked generic, so I had alternative styles built and compared them side by side in the browser, experimenting until we found the approach that fit.
- **Typing state neutral:** coral while typing read like an error. **Errors use the brand colour closest to red**, on the field's label as well as its border.
- **Password feedback that feels alive** (GSAP / React Bits level) without being loud.
- **Background shapes burst out from behind the card** in sync with the headline underline drawing in.
- **Calm sign-out**, never an alarming jump — and I sent back the first version of the sign-out card for looking plain.
- **App page:** went beyond a plain welcome message with an animated headline and a short scroll-driven section, refined until the animation and typography felt polished.
- **Smooth responsiveness at any screen size**, and **accessibility labels/metadata as a standard**, not decoration.
- **Asked whether a 404 existed** — it was still a placeholder; now styled to match.

## What prompts or approaches were effective

- **Phase-by-phase review, nothing built without approval.** The work was split into phases, and each phase into sub-phases. Before any phase started, I reviewed its scope, how to do it well, and every decision it needed. Nothing was implemented until I had approved every detail. Each sub-phase was then tested and committed on its own before the next one began; most bugs below were caught by these checks, not by reading code.
- **Architecture discussion before more code** (Nest vs Node, DTOs, fat modules, anemic entity, path aliases) — and saying **“proceed” only after** agreeing on feature-sliced modules and DTOs leaving the application layer.
- **Gap analysis against the brief.** _"Read the brief and tell me exactly where we are versus an industry-grade, secure app"_ produced a phase plan (`plan/`) before the hardening work started.
- **Specific requirements over general goals.** Instead of asking for a "secure" app, I gave an explicit list: rate limiting, data validation, CORS, injection prevention, routing, error handling, password rules, token storage and environment config. Each item was then implemented and tested individually.
- **Understanding every decision.** Whenever a concept was new to me (cookies vs Bearer tokens, CSRF, nginx, API mocking in tests), I had it explained before approving it, so I can explain and defend every part of the code myself.
- **Comparing options live** — three visual styles switchable in the browser made the design decision quick.
- **Verifying with evidence.** When something behaved unexpectedly, I asked for proof from logs and source code rather than accepting an explanation at face value.

## What I had to correct or rework

The full list of issues found during hardening and testing, with how each was found, is in `plan/README.md` → _Issues found by testing_.

**1. Scaffolding**

- **First scaffold went beyond the requested scope:** alongside the folder structure, it generated a full auth backend and Docker setup. I reviewed everything it produced, kept only what met the bar, and moved to the phase-by-phase process described above for everything after that.
- **Frontend layout:** the first pass was a global layer-first layout with mostly empty folders. Reworked to feature-based Clean Architecture plus a `shared` folder.
- **Backend shape:** the first scaffold pulled in the brand-new NestJS 12, and installs kept failing, so it was pinned to the stable NestJS 11. All auth logic sat in one oversized module; it was split into `auth`, `users` and `shared`, with each layer in its own folder.
- **Path aliases** (short import paths like `@shared/...`) were declared but never used. Fixed and wired into the build.

**2. Backend hardening**

- **Sign-in revealed which emails were registered:** an unknown email was answered instantly, a wrong password took longer, so response times gave it away. Now both take the same time.
- **CORS** (which websites may call the API) allowed any website when its setting was missing. The setting is now required, or the app refuses to start.
- **Two sign-ups with the same email at the same moment** crashed with a server error. Now the second one gets a clear "email already taken" response.
- **A form on another website could sign a user in to the attacker's account** (login CSRF), because the API accepted plain HTML form data. The API now accepts JSON only. The first version of that fix was too strict and also blocked sign-out and the profile request; the tests caught it and it was corrected.

**3. Frontend**

- Signing out in one tab didn't sign out the other open tabs during development. Fixed.
- After a failed submit, the cursor jumped to the wrong field instead of the first one with an error.
- When a session expired, sign-out was a sudden cut instead of the calm transition. Now it uses the same transition every time.
- The underline under the headline only drew about 60% of its width, and the 404 page was still unstyled. Both were found while reviewing the finished UI.
- Design changes (style, colours, animations) are covered under _My input on design_ above.

**4. Tests**

The suite has about 250 automated tests across the backend and frontend, plus smoke tests that check the full running app. A test run fails if coverage drops below a set minimum. Writing them surfaced real issues:

- **Broken requests exposed internals:** when the server received malformed JSON, the error showed an internal technical message and couldn't be traced in the logs. It now returns a generic message with a request ID.
- **Frontend tests could reach the real internet:** the library that fakes the API in tests had renamed a setting in a new version, so unmocked requests could slip through. Tests now fail on any request that isn't faked.
- **Tests used a different database version than production:** the test database defaulted to MongoDB 8 while the app runs on 7. The tests are now pinned to 7, so they check what actually ships.
- **Tests were not fully isolated:** early tests ran against my local app and shared its sign-in limits. Tests now use their own temporary database and never touch a running app.

**5. CI/CD**

Every push to GitHub runs three checks in parallel:

- **Backend:** code style, type check, unit and end-to-end tests with coverage minimums, then a production build.
- **Frontend:** code style, type check, component and unit tests (against a fake API) with coverage minimums, then a production build.
- **Full app:** builds the Docker images, starts the whole stack with generated secrets, and runs the smoke tests through nginx, exactly as a user would reach it.

Dependabot also checks dependencies weekly and raises security alerts.

- **Kept to what the brief asks:** a basic pipeline plus the full-app check, rather than a full deployment pipeline.
- **Ready for deployment:** every push already produces Docker images that have been built, started and tested. Deploying means publishing those images and running them on a server, and the smoke tests accept any URL, so the same checks can verify staging or production after each deploy.
