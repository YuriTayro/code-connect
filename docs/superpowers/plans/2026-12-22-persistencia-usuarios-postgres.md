# Persistência dos usuários em Postgres Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar o array de usuários por uma tabela no Postgres.

**Architecture:** Drizzle registrado no `AppModule` com `@nestjs/drizzle`; `UsersService` passa a ser assíncrono; testes rodam contra o banco `code_connect_test`.

**Tech Stack:** `@nestjs/drizzle`, `drizzle-orm` 0.45, `drizzle-kit` 0.31, `pg`, Postgres 18.

**Spec:** `docs/superpowers/specs/2026-12-22-persistencia-usuarios-postgres-design.md`

## Global Constraints

- pnpm apenas, rodando dentro do WSL. ESM: imports relativos terminam em `.js`.
- Contrato HTTP inalterado; erros `{ statusCode, message, error }`.
- Volume em `/var/lib/postgresql`; porta `127.0.0.1:5434`.
- Testes só truncam bancos cujo nome termina em `_test`.

## Review Focus

- `name` com caractere NUL (o Postgres rejeita): 400, não 500.
- Postgres reiniciado com a API no ar: a API não cai e volta a responder.
- Dois cadastros simultâneos com o mesmo e-mail: um 201 e um 409.
- Token com `sub` que não é uuid: 401, não 500.
- Dados continuam após reiniciar o container e a API.

---

### Task 1: Infraestrutura do banco

**Files:**
- Create: `docker-compose.yml`, `apps/api/src/db/schema.ts`, `apps/api/src/db/database.ts`, `apps/api/drizzle.config.ts`, `apps/api/drizzle/` (gerado)
- Modify: `apps/api/package.json`, `apps/api/.env.example`, `apps/api/.env`

**Interfaces:**
- Produces: tabela `users` exportada de `schema.ts` (`id, name, email, passwordHash, createdAt`); `type Database = NodePgDatabase` em `database.ts`; scripts `db:generate` e `db:migrate`; URL `postgres://code_connect:code_connect@localhost:5434/code_connect`.

- [ ] Criar o compose (`postgres:18`, usuário/senha/banco `code_connect`, volume `postgres_data`, healthcheck `pg_isready`).
- [ ] `pnpm --filter api add @nestjs/drizzle drizzle-orm pg` e `pnpm --filter api add -D drizzle-kit @types/pg`.
- [ ] Criar schema (email `unique`, `createdAt` timestamptz, `id` uuid `defaultRandom`), config e scripts.
- [ ] `docker compose up -d --wait`, `db:generate`, `db:migrate`. Esperado: tabela `users` existe.
- [ ] Commit `build(api): add postgres with drizzle`.

### Task 2: UsersService no banco

**Files:**
- Create: `apps/api/test/database.ts`, `apps/api/test/global-setup.ts`
- Modify: `apps/api/src/users/{users.service.ts,users.service.spec.ts,users.controller.ts,user.ts,dto/create-user.dto.ts}`, `apps/api/src/auth/{auth.service.ts,auth.service.spec.ts,jwt-auth.provider.ts}`, `apps/api/src/app.module.ts`, `apps/api/src/main.ts`, `apps/api/vitest.config.ts`, `apps/api/vitest.config.e2e.ts`, `apps/api/test/{auth,users}.e2e-spec.ts`

**Interfaces:**
- Consumes: Task 1.
- Produces: `UsersService.create(input: { name; email; passwordHash }): Promise<User>`, `findByEmail(email): Promise<User | undefined>`, `findById(id): Promise<User | undefined>`; `User = typeof users.$inferSelect`; `test/database.ts` exporta `TEST_DATABASE_URL`, `createTestDatabase(): Database`, `truncateUsers(db): Promise<void>`.

- [ ] Global setup cria `code_connect_test` se faltar e aplica as migrations; configs usam `DATABASE_URL = TEST_DATABASE_URL` e `fileParallelism: false`.
- [ ] Testes que falham:
  - `persists a user across service instances`: `await new UsersService(otherDb).findById(id)` devolve o criado.
  - `rejects concurrent signups with the same email`: `Promise.allSettled` de dois `create` → um `fulfilled`, um `rejected` com `ConflictException`.
  - `findById returns undefined for a non-uuid id`.
  - e2e `returns 400 for a name with a NUL character`: `{ name: 'A\u0000na' }` → 400.
  - e2e `survives the database dropping its connections`: após `pg_terminate_backend` das outras conexões, `POST /users` → 201.
- [ ] `pnpm --filter api test` falha.
- [ ] Implementar: violação `23505` (em `error.cause.code`) → `ConflictException('Email already registered')`; `isUUID` antes de consultar por id; `@NotContains('\0')` no `name`; `DrizzleModule.forRootAsync` com `useFactory` que cria o `db`, escuta `db.$client.on('error')` e devolve `{ db }`; `app.enableShutdownHooks()`; `await` nos chamadores.
- [ ] `pnpm --filter api test`, `test:e2e`, `lint`, `build`: tudo passa.
- [ ] Commit `feat(api): persist users in postgres`.

### Task 3: Documentação e verificação real

**Files:**
- Modify: `CLAUDE.md`, `apps/api/README.md` (se descrever setup)

- [ ] Atualizar comandos (`docker compose up -d`, `db:migrate`) e a seção de API.
- [ ] Subir a API, cadastrar, reiniciar container e API, logar com o mesmo usuário → 200.
- [ ] Commit `docs: describe the postgres setup`.
