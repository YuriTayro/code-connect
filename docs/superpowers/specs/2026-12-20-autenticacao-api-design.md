# Design: cadastro, login e usuário logado (`apps/api`)

## Intenção

Primeira fatia do back end do Code Connect: uma pessoa se cadastra, faz login e consulta os próprios dados.

## Objetivos

| Endpoint | Entrada | Sucesso | Erros |
|---|---|---|---|
| `POST /users` | `name`, `email`, `password` | 201, `Location: /users/me`, usuário sem senha | 400, 409 (e-mail já usado) |
| `POST /auth/tokens` | `email`, `password` | 200, tokens | 400, 401 |
| `GET /users/me` | `Authorization: Bearer <token>` | 200, usuário | 401 |

- Autenticação com JWT, no padrão atual da documentação do NestJS (`@nestjs/authentication`).
- Swagger em `/docs`, com entradas, saídas, erros e autenticação Bearer.

## Não objetivos

- ORM ou banco de dados: os dados ficam em um array em memória e somem a cada reinício.
- Endpoints para renovar e revogar tokens.
- Ligação com o front (proxy, CORS).
- Autorização por papéis, rate limiting, confirmação de e-mail.

## Anti-objetivos

- Senha ou hash em qualquer resposta ou log.
- Segredo do JWT escrito no código.
- Mensagem de login que revele se o e-mail existe.

## Abordagens

1. **`@nestjs/authentication` (escolhida).** Guard global pronto, `@Public()` nas rotas abertas, hash scrypt incluído. É o que a documentação atual ensina. Traz refresh token junto.
2. **Guard manual com `@nestjs/jwt`.** `AuthGuard implements CanActivate` e `@UseGuards`. Mais didático, porém é o padrão de versões anteriores e exige mais código próprio.

## Como fica

- **Módulos:** `users` (repositório em array, cadastro, `/users/me`) e `auth` (configuração do pacote, provider JWT, login). O `UsersService` é a única porta para o array, para trocar por banco depois sem mexer no resto.
- **Usuário:** `id` (UUID), `name`, `email` (único, comparado sem diferenciar maiúsculas), `passwordHash`, `createdAt`.
- **Token:** access token de 15 minutos. A resposta do login segue o que o `TokenService` do pacote emite (access token, refresh token, expiração). O refresh token fica em memória.
- **Rotas públicas:** `POST /users`, `POST /auth/tokens` e o Swagger. O restante exige token. O `GET /` de exemplo passa a ser `@Public()` para não quebrar o teste atual.

## Decisões minhas (corrija se discordar)

- **Validação:** `ValidationPipe` com `class-validator`, pela integração direta com o Swagger. Nome obrigatório, e-mail válido, senha de 8 a 128 caracteres. Campos desconhecidos são rejeitados.
- **Segredo:** `JWT_SECRET` (32 bytes ou mais) em `apps/api/.env`, lido com `@nestjs/config`, com um `.env.example` versionado. Sem segredo, a API não sobe.
- **Formato de erro:** o padrão do Nest (`statusCode`, `message`, `error`) em toda a API.
- **HATEOAS:** respostas trazem `_links` (`self`, `login`, `me`, conforme o caso).
- **Cache:** `Cache-Control: no-store` nas respostas com token ou dados de usuário.
- **REST:** paginação não se aplica, pois não há endpoint de coleção.

## Testes

Unitários (`*.spec.ts`) para o service de usuários e o login; e2e para o fluxo cadastro → login → `/users/me` e para os erros 400, 401 e 409.

## A cargo de quem implementa

Nomes de arquivos e DTOs, e a API exata do pacote, conferida na documentação antes de escrever o código.
