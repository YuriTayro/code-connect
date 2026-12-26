# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Environment

The repo lives in WSL (Ubuntu), and Node and pnpm are installed there through nvm. From a Windows shell, run commands inside WSL, since Windows has no `pnpm`:

```bash
wsl.exe -d Ubuntu --cd /home/yuritayro/estudos/alura/engIA/code-connect -- bash -ic "pnpm test"
```

## Commands

Use pnpm only, from the repository root.

```bash
pnpm install
pnpm db:up                            # Postgres (docker-compose.yml), needed by the api and its tests
pnpm db:migrate                       # apply pending migrations
pnpm db:seed                          # mock users, posts and comments (builds the api first; safe to rerun)
pnpm --filter api db:generate         # new migration after editing src/db/schema.ts
pnpm dev                              # web (Vite, :5173) and api (Nest, :3000) together
pnpm web:dev
pnpm api:dev
pnpm build                            # or web:build / api:build
pnpm api:start                        # runs dist/main, so build first
pnpm lint                             # oxlint in both apps
pnpm test                             # unit tests in both apps (Vitest)
pnpm web:test                         # or api:test
pnpm --filter web test src/components/organisms/LoginForm.test.tsx -t "submits"
pnpm --filter api test:e2e
pnpm web:test:a11y                    # WCAG 2.2 AA (Playwright + axe); routes are listed in apps/web/a11y/pages.ts
pnpm --filter web exec playwright install chromium   # once, before the first a11y run
pnpm --filter api test src/app.controller.spec.ts -t "Hello"   # single file / test name
pnpm --filter <web|api> add <package>
```

`web:build` is also the `web` type check (`tsc -b`).

## Architecture

pnpm workspace with two independent apps in `apps/*`:

- `apps/web`: React 19 frontend built with Vite, using React Router, Tailwind CSS 4 and the Prompt font. Routes are declared in `src/router.tsx`.
- `apps/api`: NestJS 12 backend. `src/main.ts` boots `src/app.module.ts` and listens on `PORT` (default 3000).

`web` calls the API with axios under `/api`, which the Vite proxy (dev and preview) forwards to `:3000`; there is no CORS on the API and no shared package. `api` serves accounts and posts (below), stored in Postgres.

Root scripts are aliases over `pnpm --filter`. `pnpm dev` runs the `dev` script of each app, which is why `api` has `dev` in addition to `start:dev`.

The apps have separate toolchains and TypeScript majors (`web` on 7, `api` on 6), with their own `tsconfig` and `.oxlintrc.json`.

## API

Follow `apps/api/AGENTS.md`: it covers NestJS 12 specifics (ESM with `.js` import extensions, Vitest instead of Jest, first-party packages) and the NestJS Observe instrumentation wired into `app.module.ts`.

Unit tests sit beside the code as `*.spec.ts`; e2e tests are `test/*.e2e-spec.ts`.

Endpoints, documented with Swagger at `/docs` (JSON at `/docs-json`):

- `POST /users` signs up (`name`, `email`, `password`); `POST /auth/tokens` logs in and returns a JWT; `GET /users/me` returns the logged-in user.
- Posts: `GET`/`POST /posts`, `GET /posts/:id`, `GET /posts/:id/thumbnail`, `PUT`/`DELETE /posts/:id/likes/me`, `GET`/`POST /posts/:id/comments` (one level of replies) and `GET /tags`. Reads are public (`@Authenticate({ optional: true })` where the answer depends on the user); writes need a token.
- `GET /posts` takes `q`, `tag` (repeatable), `sort` (`recent` or `popular`), `page` and `limit`. `q` is Postgres full-text search on a generated `tsvector`, with the accent-insensitive `pt_unaccent` configuration. The SQL functions `search_document` and `search_normalize` (migration `0003`) fold plurals in -ões/-ães/-ãos and split names such as "Node.js"; anything that searches must go through them.
- `POST /posts` is `multipart/form-data` with an optional `thumbnail` (PNG, JPEG or WebP, up to 2 MiB), stored through `@nestjs/storage` on disk in `UPLOADS_DIR` (default `apps/api/uploads`). e2e tests replace the disk with an in-memory one.
- Users live in Postgres, through Drizzle and `@nestjs/drizzle`: the schema is `src/db/schema.ts`, migrations are in `apps/api/drizzle/` and are not applied on boot. The refresh token that login returns is still in memory (`allowInMemoryStorage: true` in `AuthModule`, otherwise the package refuses to boot with `NODE_ENV=production`); there are no refresh or revoke endpoints yet.
- `DATABASE_URL` goes in `apps/api/.env` (see `.env.example`). The compose file publishes Postgres on port 5434 and keeps its data in the `postgres_data` volume; `docker compose down -v` erases it. `pnpm db:up` passes `--env-file /dev/null` so that the root `.env` is not read by Compose.
- Tests run against the `code_connect_test` database on the same server, created and migrated by `test/global-setup.ts`; they truncate its tables.
- Every HTTP error has the body `{ statusCode, message, error }`, enforced by `HttpErrorFilter` (the auth guard's 401 also carries `errorCode`).
- Auth uses `@nestjs/authentication`: its guard is global, so every route requires a Bearer token unless marked `@Public()`. `JwtAuth` loads the user from the token's `sub`.
- `JWT_SECRET` (32 bytes or more; `openssl rand -base64 32`) goes in `apps/api/.env`, as in `.env.example`; the API refuses to boot without it. The e2e config sets its own.
- Shared app setup (validation pipe, Swagger) is `configureApp` in `src/app.setup.ts`; `main.ts` and the e2e tests both call it. Add DTO fields with `class-validator` plus `@ApiProperty`.

## Frontend conventions (`apps/web`)

Tests run on Vitest (jsdom) with React Testing Library; setup is in `src/test/setup.ts`, and components that use links are rendered with `renderWithRouter` from `src/test/renderWithRouter.tsx`. Keep `@testing-library/jest-dom` on 6: version 8 requires Vitest 5, and the repo is on Vitest 4.

The theme tokens (colors and font) are in the `@theme` block of `src/index.css`; there is no Tailwind config file. Static images live in `public/`.

Feed (`/`), post (`/posts/:id`) and publish (`/publicar`) share `templates/AppTemplate` (side menu, bottom bar on small screens), mounted once by the `pages/AppLayout` route. The menu shows "Login" or "Sair" from `useIsLoggedIn`. Visitors can read; liking, commenting and publishing send them to `/login`.

Authentication screens share `templates/AuthTemplate` (banner, title, subtitle, form, footer), reusing `FormField`, `CheckboxField`, `SocialLogin` and `AuthRedirect`.

HTTP calls live in `src/api` and are made by pages, never by components. The access token is kept in `localStorage` ("Lembrar-me") or `sessionStorage`; it lasts 15 minutes and there is no refresh. A read refused with 401 is retried as a visitor; a write refused with 401 clears the token and goes to `/login`. Social login is still a stub.

- **Atomic Design:** components live in `src/components/{atoms,molecules,organisms,templates}`, and pages in `src/pages`. A component may only compose components from lower levels (or its own level), never higher ones. Data fetching belongs in pages, not in atoms or molecules.
- **Tailwind:** style with utility classes. Avoid per-component CSS files and inline `style`; shared tokens go in the Tailwind theme.
- **Tests:** every component ships with a colocated `ComponentName.test.tsx` covering its essential use: what it renders and its main interaction. Query by role or visible text, not by class name or internal state.

### Colors and sizes

- **No literal colors in components:** no hex, `rgb()` or arbitrary classes such as `text-[#81fe88]`. Hex values are written only in the `@theme` block of `src/index.css`.
- **Two color layers:** the palette mirrors the Figma variables (`graphite`, `charcoal`, `gray`, `offwhite`, `green`, `petrol`); role tokens (`page`, `surface`, `field`, `muted`, `primary`, `ink`, `ink-strong`, `danger`) point to it. Components use the role tokens (`bg-surface`, `text-danger`). For a new color, add it to the palette first, then give it a role.
- **Sizes come from the Tailwind scale:** pick the token nearest to the Figma value instead of an arbitrary one (`text-base` for 15px, not `text-[15px]`). This applies to font sizes, spacing, widths, heights and radii; a difference of 1–2px from Figma is expected.
- **Font sizes in use:** Figma 12.5 → `text-xs`, 15 → `text-base`, 18 → `text-lg`, 22 → `text-xl`, 31 → `text-3xl`. The `size` prop of `Text` uses the same names.

## API conventions (`apps/api`)

Follow REST principles on every endpoint:

- Resources are plural nouns in kebab-case (`/users`, `/blog-posts/:id/comments`), with no verbs in the path.
- HTTP methods keep their semantics: GET is safe; PUT and DELETE are idempotent; POST creates; PUT replaces; PATCH updates partially.
- Status codes match the outcome: 200, 201 with a `Location` header on creation, 204 with no body, 400, 401, 403, 404, 409, 422. Never return an error with 200.
- Stateless: each request carries everything needed to handle it, with no server-side session.
- Representations are JSON with one consistent error shape across the API.
- Collections support pagination, with filtering and sorting through query parameters.
- Responses declare cacheability (`Cache-Control`, `ETag`) where it applies.
- Hypermedia (HATEOAS): responses include links to related resources and available actions.

## CI

GitHub Actions, in `.github/workflows`:

- `pipeline.yml`: on pull requests to `main`, runs lint and build, then all tests, then Claude writes missing tests (when the PR is opened, not on every push) and reviews. Only new test files that pass are kept; they are committed to the PR branch, so pull before pushing again. On pushes to `main` it runs build and tests only.
- `release.yml`: after a green pipeline on `main`, publishes a GitHub Release with a generated changelog if there is a `feat`, `fix`, `perf` or breaking commit since the last tag. There is no hosting yet, so nothing is deployed.
- `claude.yml`: answers `@claude` mentions.

Claude runs with the `CLAUDE_CODE_OAUTH_TOKEN` secret. A new test command must also be added to the `test` job.

## Git

Use [Conventional Commits](https://www.conventionalcommits.org/) in both apps: `type(scope): description`, with scope `web` or `api` (omit it for repository-wide changes). Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`. Mark breaking changes with `!` or a `BREAKING CHANGE:` footer. Do not mix unrelated `web` and `api` changes in one commit.
