# Autenticação da API Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cadastro de usuário, login com JWT e consulta do usuário logado, com Swagger, tudo em memória.

**Architecture:** Dois módulos Nest, `users` (array em memória atrás do `UsersService`) e `auth` (configuração do `@nestjs/authentication`, provider JWT e login). O guard é o global do pacote; rotas abertas usam `@Public()`. A configuração comum (pipes, Swagger, headers) fica em `configureApp(app)`, usada por `main.ts` e pelos testes e2e.

**Tech Stack:** NestJS 12, `@nestjs/authentication`, `@nestjs/swagger`, `@nestjs/config`, `class-validator`, `class-transformer`, Vitest, supertest.

**Spec:** `docs/superpowers/specs/2026-12-20-autenticacao-api-design.md`

## Global Constraints

- pnpm apenas, a partir da raiz; comandos via WSL (ver `CLAUDE.md`, seção Environment).
- ESM: imports relativos terminam em `.js`; testes com `vi.fn()`, não `jest.fn()`.
- Convenção de REST do `CLAUDE.md`: recursos em plural e kebab-case, sem verbos no caminho; 201 com `Location` na criação; erro nunca com 200; um único formato de erro (padrão do Nest).
- Senha de 8 a 128 caracteres; nome obrigatório; e-mail válido e único sem diferenciar maiúsculas; campos desconhecidos no corpo são rejeitados (400).
- Access token de 15 minutos; segredo em `JWT_SECRET` (32 bytes ou mais), nunca no código; sem ele a API não sobe.
- `Cache-Control: no-store` nas respostas com token ou dados de usuário.
- Respostas trazem `_links`. Nenhuma resposta ou log contém senha ou hash.
- Commits em Conventional Commits com escopo `api`, terminados com a linha `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- A API exata do `@nestjs/authentication` (provider JWT, `TokenService`, `PasswordHasher`, `@Public()`, `AuthenticationModule.forRootAsync`) deve ser conferida em https://docs.nestjs.com/security/authentication.md e https://docs.nestjs.com/tutorials/rest-api-jwt-authentication.md antes de escrever o código das tasks 2 e 3.

## Review Focus

- E-mail cadastrado como `Ana@X.com` e depois `ana@x.com ` (maiúsculas e espaços): deve dar 409, e o login com qualquer das grafias funciona.
- Login com e-mail inexistente e com senha errada: ambos 401 com a mesma mensagem.
- `Authorization` ausente, sem `Bearer`, malformado ou com token adulterado em `/users/me`: 401, nunca 500.
- Corpo do cadastro com `id`, `passwordHash` ou `role` extras: 400.
- Senha com 7 e com 129 caracteres: 400; com 8 e 128: aceita.
- `GET /` (exemplo existente) continua respondendo 200 sem token.
- API sem `JWT_SECRET` (ou com segredo curto): falha ao subir, com mensagem clara.

---

### Task 1: Dependências, branch e `UsersService`

**Files:**
- Modify: `apps/api/package.json` (via pnpm)
- Create: `apps/api/src/users/user.ts`
- Create: `apps/api/src/users/users.service.ts`
- Test: `apps/api/src/users/users.service.spec.ts`

**Interfaces:**
- Produces:
  - `type User = { id: string; name: string; email: string; passwordHash: string; createdAt: Date }`
  - `class UsersService` com `create(input: { name: string; email: string; passwordHash: string }): User` (lança `ConflictException` se o e-mail, normalizado, já existe), `findByEmail(email: string): User | undefined`, `findById(id: string): User | undefined`.
  - Normalização de e-mail (`trim` + `toLowerCase`) exportada como `normalizeEmail(email: string): string` em `users.service.ts`.

- [ ] **Step 1: Criar a branch e instalar as dependências**

Run: `git switch -c feat/api-auth` e `pnpm --filter api add @nestjs/authentication @nestjs/swagger @nestjs/config class-validator class-transformer`
Expected: instalação sem erro de peer dependency.

- [ ] **Step 2: Escrever os testes que falham** em `users.service.spec.ts`
  - `creates a user with a uuid id, createdAt and the normalized email`
  - `findByEmail ignores case and surrounding spaces` (cria `Ana@X.com`, busca `' ana@x.com '`)
  - `rejects a duplicated email regardless of case with ConflictException`
  - `findById returns undefined for an unknown id`

- [ ] **Step 3: Rodar e ver falhar**

Run: `pnpm --filter api test src/users/users.service.spec.ts`
Expected: FAIL, módulo não existe.

- [ ] **Step 4: Implementar** `UsersService` (`@Injectable()`, array privado `User[]`, `randomUUID` de `node:crypto`).

- [ ] **Step 5: Rodar e ver passar**

Run: `pnpm --filter api test src/users/users.service.spec.ts`
Expected: PASS.

- [ ] **Step 6: Commit** — `feat(api): add in-memory users service`

---

### Task 2: Login e guard global (`auth`)

**Files:**
- Create: `apps/api/src/auth/auth.module.ts`, `apps/api/src/auth/auth.service.ts`, `apps/api/src/auth/auth.controller.ts`, `apps/api/src/auth/jwt-auth.provider.ts`
- Create: `apps/api/src/auth/dto/login.dto.ts`, `apps/api/src/auth/dto/token-response.dto.ts`
- Create: `apps/api/src/users/users.module.ts` (exporta `UsersService`)
- Create: `apps/api/src/app.setup.ts`
- Modify: `apps/api/src/app.module.ts` (importa `ConfigModule.forRoot({ isGlobal: true })`, `UsersModule`, `AuthModule`), `apps/api/src/app.controller.ts` (`@Public()` em `GET /`), `apps/api/src/main.ts` (chama `configureApp`)
- Create: `apps/api/.env.example` (`JWT_SECRET=` com instrução de gerar), e adicionar `JWT_SECRET` de teste ao `.env` local
- Test: `apps/api/src/auth/auth.service.spec.ts`, `apps/api/test/auth.e2e-spec.ts`

**Interfaces:**
- Consumes: `UsersService`, `normalizeEmail` (Task 1).
- Produces:
  - `AuthService.validateCredentials(email: string, password: string): Promise<User | null>`: sempre executa a verificação de hash, mesmo com e-mail desconhecido.
  - `AuthService.hashPassword(password: string): Promise<string>` (usado na Task 3).
  - `POST /auth/tokens`, `@Public()`, `@HttpCode(200)`, corpo `LoginDto { email; password }`, resposta `TokenResponseDto` (campos do `TokenService.issue` do pacote + `_links: { me: '/users/me' }`), 401 com mensagem única `Invalid credentials`.
  - `configureApp(app: INestApplication): void` em `app.setup.ts`: `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`. O Swagger entra na Task 4.
  - `JwtAuth` (provider) que valida `sub` carregando o usuário via `UsersService.findById` e devolve `null` se não existir.

- [ ] **Step 1: Teste unitário que falha** em `auth.service.spec.ts`: `returns the user for a correct password`, `returns null for a wrong password`, `returns null for an unknown email` e `still runs the hash check for an unknown email` (espiona o `verify` do hasher).
- [ ] **Step 2: Rodar e ver falhar** — `pnpm --filter api test src/auth/auth.service.spec.ts`; Expected: FAIL.
- [ ] **Step 3: Implementar** `AuthService` com o `PasswordHasher` do pacote, `AuthModule` com `AuthenticationModule.forRootAsync` lendo `JWT_SECRET` por `ConfigService` (`ttl: '15m'`; falhar na subida se o segredo faltar ou tiver menos de 32 bytes), `JwtAuth`, controller e DTOs. Marcar `GET /` como `@Public()`.
- [ ] **Step 4: Rodar e ver passar** o unitário.
- [ ] **Step 5: Teste e2e que falha** em `test/auth.e2e-spec.ts` (usa `AppModule` + `configureApp`; semeia o usuário pelo `UsersService`/`AuthService` obtido do módulo): `POST /auth/tokens returns 200 with an access token and no-store`, `returns 401 Invalid credentials for a wrong password`, `returns the same 401 for an unknown email`, `returns 400 for a missing or invalid body`, `GET / stays public (200)`, `app fails to boot without JWT_SECRET`.
- [ ] **Step 6: Rodar** — `pnpm --filter api test:e2e`; Expected: os novos testes passam; o teste e2e antigo de `GET /` continua passando.
- [ ] **Step 7: Commit** — `feat(api): add jwt login and global auth guard`

---

### Task 3: Cadastro e `GET /users/me`

**Files:**
- Create: `apps/api/src/users/users.controller.ts`, `apps/api/src/users/dto/create-user.dto.ts`, `apps/api/src/users/dto/user-response.dto.ts`
- Modify: `apps/api/src/users/users.module.ts` (controller; importa `AuthModule` se `hashPassword` for necessário, evitando import circular)
- Test: `apps/api/test/users.e2e-spec.ts`

**Interfaces:**
- Consumes: `UsersService.create`, `AuthService.hashPassword` (Tasks 1 e 2), decorator `@CurrentUser()` do pacote.
- Produces:
  - `CreateUserDto { name: string; email: string; password: string }` com as validações das Global Constraints.
  - `UserResponseDto { id; name; email; createdAt; _links }`; nunca inclui `passwordHash`.
  - `POST /users`, `@Public()`, 201, header `Location: /users/me`, `_links: { self: '/users/me', login: '/auth/tokens' }`.
  - `GET /users/me`, protegido, 200, `Cache-Control: no-store`, `_links: { self: '/users/me' }`.

- [ ] **Step 1: Testes e2e que falham** em `users.e2e-spec.ts`:
  - `POST /users returns 201, Location and no password or hash`
  - `returns 409 for a duplicated email in a different case and with spaces`
  - `returns 400 for password with 7 and 129 characters, and accepts 8 and 128`
  - `returns 400 when the body has id, passwordHash or role`
  - `returns 400 for an invalid email or an empty name`
  - fluxo `signup → login → GET /users/me returns the same user`
  - `GET /users/me returns 401` sem header, com `Basic`, sem `Bearer`, com token adulterado e com token de usuário inexistente (nunca 500)
- [ ] **Step 2: Rodar e ver falhar** — `pnpm --filter api test:e2e`; Expected: FAIL.
- [ ] **Step 3: Implementar** controller e DTOs. O e-mail é normalizado antes de gravar e comparar.
- [ ] **Step 4: Rodar e ver passar** — `pnpm --filter api test:e2e`; Expected: PASS em todos os testes.
- [ ] **Step 5: Commit** — `feat(api): add user signup and current user endpoint`

---

### Task 4: Swagger, documentação do projeto e verificação final

**Files:**
- Modify: `apps/api/src/app.setup.ts` (Swagger em `/docs` com `DocumentBuilder().addBearerAuth()`), os controllers e DTOs (`@ApiTags`, `@ApiProperty`, `@ApiOperation`, `@ApiCreatedResponse`/`@ApiOkResponse`, `@ApiBadRequestResponse`, `@ApiConflictResponse`, `@ApiUnauthorizedResponse`, `@ApiBearerAuth()` em `/users/me`), `@Public()`/`@ApiBearerAuth` coerentes com o guard
- Modify: `CLAUDE.md` (a frase "The API has no authentication yet" e "`api` is still close to the generator template"; documentar `JWT_SECRET`, `/docs` e os três endpoints)
- Test: `apps/api/test/docs.e2e-spec.ts`

**Interfaces:**
- Consumes: tudo das Tasks 1 a 3.
- Produces: `GET /docs` (UI) e `GET /docs-json` públicos, descrevendo os três endpoints com corpo, respostas e esquema Bearer.

- [ ] **Step 1: Teste e2e que falha** em `docs.e2e-spec.ts`: `GET /docs-json is public and lists POST /users, POST /auth/tokens and GET /users/me`, `GET /users/me declares bearer security`, `POST /users documents 201, 400 and 409`.
- [ ] **Step 2: Rodar e ver falhar** — `pnpm --filter api test:e2e`; Expected: FAIL.
- [ ] **Step 3: Implementar** Swagger e as anotações. As rotas `/docs` e `/docs-json` precisam estar fora do guard global (conferir como o pacote permite isso).
- [ ] **Step 4: Verificação completa**

Run: `pnpm --filter api lint`, `pnpm --filter api test`, `pnpm --filter api test:e2e`, `pnpm --filter api build`
Expected: tudo sem erro.

- [ ] **Step 5: Verificação manual** — `pnpm api:dev`, abrir `http://localhost:3000/docs`, cadastrar, fazer login, autorizar com o token e chamar `/users/me`.
- [ ] **Step 6: Commit** — `feat(api): document endpoints with swagger` e `docs: describe api authentication`
