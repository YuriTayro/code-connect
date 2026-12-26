# Persistência dos usuários em Postgres

## Intenção

Os usuários vivem em um array dentro de `UsersService` e somem a cada reinício. Passam a ser gravados em um Postgres.

## Objetivos e não objetivos

- Postgres via `docker-compose.yml` na raiz, com volume para manter os dados.
- ORM escolhido com justificativa, substituindo o array.
- O contrato HTTP da API não muda.
- Fora do escopo: persistir refresh tokens (continuam em memória; nenhum endpoint os usa).

## Abordagens

| ORM | A favor | Contra |
|---|---|---|
| **Drizzle** (escolhida) | Pacote oficial `@nestjs/drizzle`; tipos inferidos do schema, sem decorators nem geração de código; consultas próximas do SQL; migrations em SQL legível | `@nestjs/drizzle` é muito novo (0.0.2) |
| TypeORM | Tradicional no Nest, pacote oficial maduro | Entidades com decorators; tipagem de consultas mais fraca |
| Prisma | Boa experiência de uso e tipagem | Sem pacote oficial do Nest; exige gerar o client; `latest` é release candidate |
| MikroORM | Unit of Work, modelo de domínio rico | Fora dos pacotes do Nest; conceitos demais para uma tabela |
| Sequelize | Madura, pacote oficial | TypeScript mais fraco |

Escolhida pelo usuário em 2026-12-22: Drizzle, na versão estável (`drizzle-orm` 0.45), não a v1 release candidate.

## Desenho

- `postgres:18`, volume nomeado montado em `/var/lib/postgresql` (caminho do Postgres 18), healthcheck, porta 5434 (5432 e 5433 já estão em uso).
- `DATABASE_URL` em `apps/api/.env` e `.env.example`.
- Tabela `users`: `id` uuid, `name`, `email` único, `password_hash`, `created_at`.
- E-mail duplicado: a restrição única gera o 409, inclusive em cadastros simultâneos.
- Migrations versionadas, aplicadas com `pnpm --filter api db:migrate`, não no boot.
- Testes usam um banco separado no mesmo Postgres; `pnpm test` passa a exigir o container no ar.
