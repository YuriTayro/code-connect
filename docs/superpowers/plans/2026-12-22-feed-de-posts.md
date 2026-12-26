# Feed de posts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Feed público de posts com busca full-text, detalhes com curtidas e comentários, e publicação para quem está logado.

**Architecture:** A API ganha um módulo `posts` (Drizzle + Postgres full-text + `@nestjs/storage` para thumbnails). O front ganha um layout compartilhado (`AppTemplate`) para `/`, `/posts/:id` e `/publicar`, seguindo Atomic Design.

**Tech Stack:** NestJS 12, Drizzle, Postgres, `@nestjs/authentication`, `@nestjs/storage` 1.x, React 19, React Router, Tailwind 4, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-22-feed-de-posts-design.md`

## Global Constraints

- Seguir `CLAUDE.md` e `apps/api/AGENTS.md`: ESM com imports `.js`, pnpm, Vitest, Conventional Commits com escopo `api` ou `web`, sem misturar os dois num commit.
- Comandos rodam no WSL: `wsl.exe -d Ubuntu --cd /home/yuritayro/estudos/alura/engIA/code-connect -- bash -ic "<cmd>"`. `pnpm db:up` antes dos testes da API.
- REST: recursos no plural, `_links`, erros `{ statusCode, message, error }`.
- Validação: título 1–120, descrição 1–2000, código ≤ 20 000, comentário 1–1000, até 5 tags de 1–30 caracteres sem repetição (ignorando caixa); sem NUL.
- Imagem: `image/png`, `image/jpeg`, `image/webp`, ≤ 2 MiB.
- Paginação: `page` padrão 1; `limit` padrão 6 para posts e 10 para comentários, máximo 50.
- Front: sem cor literal em componentes, escala do Tailwind, teste ao lado de cada componente, HTTP só em `src/api` e chamado só por páginas.
- E-mail de autor nunca sai da API nas respostas de posts e comentários.

## Review Focus

1. Busca com aspas soltas, `c++`, só stopwords ou só espaços: 200, nunca 500 (Task 2).
2. `page` além do fim devolve lista vazia; `page=0`, `page=abc`, `limit=1000` devolvem 400 (Task 2).
3. Dois cliques rápidos em curtir não duplicam nem desencontram a contagem (Tasks 3 e 9).
4. Resposta de uma busca antiga chegando depois da nova é ignorada (Task 9).
5. Código ou comentário com HTML e linhas enormes aparece como texto, sem rolagem horizontal na página (Tasks 10 e 12).

## Contratos HTTP (usados pelas tasks da API e do front)

```ts
type Author = { name: string; handle: string }
type PostSummary = {
  id: string; title: string; description: string; tags: string[]
  thumbnailUrl: string | null   // "/posts/:id/thumbnail", relativo à API
  likesCount: number; commentsCount: number; likedByMe: boolean
  author: Author; createdAt: string
  _links: { self: string; comments: string; likes: string; thumbnail?: string }
}
type PostDetail = PostSummary & { code: string | null }
type Paginated<T> = {
  data: T[]
  meta: { page: number; limit: number; total: number; totalPages: number }
  _links: { self: string; next?: string; prev?: string }
}
type Comment = { id: string; body: string; createdAt: string; author: Author; replies: Comment[] }
type TagList = { data: { name: string; count: number }[]; _links: { self: string } } // 10 mais usadas
```

---

### Task 1: Banco — tabelas e busca (api)

**Files:**
- Modify: `apps/api/src/db/schema.ts`, `apps/api/test/database.ts` (`truncate table users cascade`)
- Create: migrations em `apps/api/drizzle/`, `apps/api/test/schema.e2e-spec.ts`

**Interfaces:**
- Produces: `posts { id, authorId, title, description, code (null), tags string[] default [], thumbnailKey (null), createdAt, searchVector }`, `postLikes { postId, userId, createdAt }` (PK composta), `comments { id, postId, authorId, parentId (null), body, createdAt }`. FKs com `onDelete: 'cascade'`. Índices: GIN em `searchVector` e `tags`; btree em `comments.postId` e `posts.createdAt`.

- [ ] **Step 1: Teste que falha** (`schema.e2e-spec.ts`, usando `createTestDatabase()`)

```ts
it('finds a post ignoring accents and inflection', async () => {
  // insere usuário e post: title 'Guia de Programação', tags ['React'], description 'Componentes reutilizáveis'
  for (const term of ['programacao', 'componente', 'react']) {
    const rows = await db.select({ id: posts.id }).from(posts)
      .where(sql`${posts.searchVector} @@ websearch_to_tsquery('pt_unaccent', ${term})`);
    expect(rows).toHaveLength(1);
  }
});
it('does not allow liking the same post twice', async () => { /* 2º insert rejeita com code 23505 em error.cause */ });
```

- [ ] **Step 2:** `pnpm --filter api test:e2e test/schema` → FAIL (tabelas não existem).
- [ ] **Step 3: Migration manual** (`pnpm --filter api exec drizzle-kit generate --custom --name search_config`), antes da migration das tabelas:

```sql
CREATE EXTENSION IF NOT EXISTS unaccent;--> statement-breakpoint
CREATE TEXT SEARCH CONFIGURATION pt_unaccent (COPY = portuguese);--> statement-breakpoint
ALTER TEXT SEARCH CONFIGURATION pt_unaccent
  ALTER MAPPING FOR hword, hword_part, word WITH unaccent, portuguese_stem;--> statement-breakpoint
CREATE FUNCTION immutable_tags_text(text[]) RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE RETURN array_to_string($1, ' ');
```

- [ ] **Step 4:** Adicionar as tabelas ao `schema.ts`. `searchVector` é um `customType` `tsvector` com `.generatedAlwaysAs(...)`: `setweight(to_tsvector('pt_unaccent'::regconfig, title),'A') || setweight(... immutable_tags_text(tags) ,'B') || setweight(... description ,'C')`. Depois `pnpm --filter api db:generate`.
- [ ] **Step 5:** `pnpm db:migrate && pnpm --filter api test:e2e` → PASS (incluindo os testes antigos).
- [ ] **Step 6:** `git commit -m "feat(api): add posts, likes and comments tables with full-text search"`

### Task 2: Leitura — `GET /posts`, `GET /posts/:id`, `GET /tags` (api)

**Files:**
- Create: `apps/api/src/posts/{posts.module,posts.controller,posts.service,tags.controller,author}.ts`, `posts/dto/{list-posts.dto,post-response.dto}.ts`, `apps/api/src/common/page.ts`, `apps/api/test/posts.e2e-spec.ts`, `apps/api/test/fixtures.ts`
- Modify: `apps/api/src/app.module.ts`

**Interfaces:**
- Produces: `toAuthor(name: string): Author` (handle: sem acento, minúsculo, espaços → `.`, só `[a-z0-9._]`); `PostsService.list(query: ListPostsDto, viewerId?: string)`, `.findOne(id: string, viewerId?: string)` (404 se não existir ou id não for uuid); `pageOf<T>(data, total, page, limit, path, query): Paginated<T>`; `fixtures.ts`: `createUser(app, name?) => { id, token }`, `insertPost(db, authorId, overrides?) => id`.
- `ListPostsDto { q?: string (≤200); tag?: string[]; sort: 'recent'|'popular' = 'recent'; page = 1; limit = 6 }`.

- [ ] **Step 1: Testes que falham**, um `it` para cada:
  - sem token: 200, `data[0]` com o formato `PostSummary`, `likedByMe: false`, sem a string `@x.com` no corpo;
  - `sort=recent` ordena por data; `sort=popular` por curtidas, empate por data;
  - `q=programacao` acha "Programação"; `q` + `sort` + `tag` combinam; `tag=a&tag=b` exige as duas;
  - `q` em `['"', 'c++', 'de a o', '   ', 'x'.repeat(200)]` → 200 (só espaços = sem filtro);
  - `page=99` → `data: []` com `meta.total` correto; `page=0`, `page=abc`, `limit=51`, `sort=x` → 400;
  - `_links.next` e `prev` preservam `q`, `tag` e `sort`;
  - `GET /posts/:id` devolve `code`; uuid inexistente e `abc` → 404;
  - Bearer válido preenche `likedByMe: true`; `Bearer not.a.jwt` → 401;
  - headers: `cache-control: private, no-cache`, `vary` contém `Authorization`, há `etag`;
  - `GET /tags` devolve nomes com contagem, maior primeiro.
- [ ] **Step 2:** `pnpm --filter api test:e2e test/posts` → FAIL com 404.
- [ ] **Step 3:** Implementar. Rotas de leitura com `@Authenticate({ optional: true })` de `@nestjs/authentication` (`@CurrentUser()` vem `null` para visitante). Contagens por subconsulta; `q` com `websearch_to_tsquery('pt_unaccent', q)`; `tag` com `arrayContains`. Erros do Drizzle passam pelo mesmo `driverError` de `users.service.ts` (movê-lo para `db/driver-error.ts`). `q` com `\0` → 400. Documentar no Swagger.
- [ ] **Step 4:** Rodar os testes → PASS.
- [ ] **Step 5:** `git commit -m "feat(api): list, search and read posts"`

### Task 3: Curtidas e comentários (api)

**Files:**
- Create: `apps/api/src/posts/{likes.controller,comments.controller,comments.service}.ts`, `posts/dto/{create-comment.dto,comment-response.dto}.ts`, `apps/api/test/interactions.e2e-spec.ts`

**Interfaces:**
- Consumes: `PostsService.findOne`, `toAuthor`, `pageOf`, `fixtures.ts`.
- Produces: `PUT|DELETE /posts/:id/likes/me` (204); `GET /posts/:id/comments` → `Paginated<Comment>` (raízes da mais antiga para a mais nova, `meta.total` conta raízes); `POST /posts/:id/comments` `{ body, parentId? }` → 201 `Comment` com `Location: /posts/:id/comments`.

- [ ] **Step 1: Testes que falham:** sem token as três escritas → 401; `PUT` duas vezes e depois `GET` → `likesCount: 1`; dois `PUT` em `Promise.all` → ambos 204 e contagem 1; `DELETE` sem curtida → 204; post inexistente → 404 nas quatro rotas; resposta aparece em `replies` da raiz; `parentId` de uma resposta, de outro post ou inexistente → 400; `body` vazio, só espaços, 1001 caracteres ou com `\0` → 400; `commentsCount` inclui respostas; `body` com `<script>` volta literal.
- [ ] **Step 2:** `pnpm --filter api test:e2e test/interactions` → FAIL.
- [ ] **Step 3:** Implementar; curtir usa `onConflictDoNothing()`; `body` usa `@Trim()`.
- [ ] **Step 4:** → PASS.
- [ ] **Step 5:** `git commit -m "feat(api): like and comment on posts"`

### Task 4: Publicar com imagem (api)

**Files:**
- Create: `apps/api/src/posts/{thumbnail-rules,discard-upload-on-error.interceptor}.ts`, `posts/dto/create-post.dto.ts`, `apps/api/src/storage/storage.config.ts`, `apps/api/test/publish.e2e-spec.ts`
- Modify: `app.module.ts`, `posts.controller.ts`, `.env.example` (`UPLOADS_DIR=uploads`), `.gitignore` (`uploads`), `package.json`, `test/docs.e2e-spec.ts`

**Interfaces:**
- Consumes: `PostsService`, `PostDetail`.
- Produces: disco `'thumbnails'` (`LocalDisk` em `UPLOADS_DIR ?? 'uploads'`); `POST /posts` multipart, campos `title`, `description`, `code?`, `tags` (repetido), arquivo `thumbnail?` → 201 `PostDetail` + `Location: /posts/:id`; `GET /posts/:id/thumbnail` público.

- [ ] **Step 1:** `pnpm --filter api add @nestjs/storage`
- [ ] **Step 2: Testes que falham**, com o disco trocado por `InMemoryDisk` via `overrideProvider(STORAGE_MODULE_OPTIONS)`:
  - 401 sem token e nada gravado;
  - 201 sem imagem (`thumbnailUrl: null`) e com PNG; depois `GET thumbnail` → 200, `content-type: image/png`;
  - uma única `tags` no formulário vira array de 1;
  - texto declarado como `image/png` → 415; arquivo de 2 MiB + 1 → 413; ambos com o formato de erro padrão;
  - PNG válido com `title` vazio → 400 **e** `disk.keys()` vazio;
  - 6 tags, tags `React` e `react`, `code` com 20 001 caracteres → 400;
  - `GET thumbnail` sem imagem, ou com `thumbnailKey` apontando para arquivo inexistente → 404.
- [ ] **Step 3:** `pnpm --filter api test:e2e test/publish` → FAIL.
- [ ] **Step 4:** Implementar com `FileInterceptor('thumbnail', { storage: uploadToDisk({ disk: 'thumbnails', contentTypes, cacheControl: 'public, max-age=31536000, immutable' }), limits: { fileSize: 2 * 1024 * 1024, files: 1 } })` e `serveFile(disk, key, { req, res, disposition: 'inline' })`. O interceptor de descarte vem depois do `FileInterceptor` e apaga `req.file.key` com `catchError` (a validação do DTO roda depois do upload). Se o erro de upload não for `HttpException`, ampliar o `HttpErrorFilter`. Ref: https://docs.nestjs.com/application/file-storage.md
- [ ] **Step 5:** → PASS; rodar `pnpm --filter api test:e2e` inteiro.
- [ ] **Step 6:** `git commit -m "feat(api): publish posts with a thumbnail"`

### Task 5: Seed (api)

**Files:**
- Create: `apps/api/src/db/{seed,seed-data}.ts`, `apps/api/test/seed.e2e-spec.ts`; `apps/api/seed/images/post-{1..6}.png` já estão no diretório (não commitados)
- Modify: `apps/api/package.json` (`"db:seed": "nest build && node --env-file=.env dist/db/seed.js"`), `package.json` raiz (`"db:seed": "pnpm --filter api db:seed"`)

**Interfaces:**
- Consumes: schema, disco `'thumbnails'`, `PasswordHasher`.
- Produces: `seed(app: INestApplicationContext, db: Database): Promise<void>`. 4 usuários (`julio@seed.local`, `marcia@seed.local`, `gabriel@seed.local`, `marcela@seed.local`, senha `seed-password`), 12 posts em português com ids fixos.

- [ ] **Step 1: Teste que falha:** rodar `seed` duas vezes → 4 usuários e 12 posts; exatamente 2 posts com `thumbnailKey` nulo e 1 apontando para chave inexistente; há respostas em comentários e curtidas; com `NODE_ENV=production` rejeita sem gravar.
- [ ] **Step 2:** `pnpm --filter api test:e2e test/seed` → FAIL.
- [ ] **Step 3:** Implementar. `onConflictDoNothing` com ids fixos; o script usa `NestFactory.createApplicationContext(AppModule)`. As datas dos posts são diferentes entre si.
- [ ] **Step 4:** → PASS; `pnpm db:seed` duas vezes termina sem erro.
- [ ] **Step 5:** `git add apps/api package.json && git commit -m "feat(api): seed example posts"`

### Task 6: Base visual (web)

**Files:**
- Modify: `apps/web/src/index.css`, `components/atoms/Button.tsx`, `Input.tsx`, `components/molecules/FormField.tsx` (e testes), `package.json`
- Create: `public/logo.svg`, `components/atoms/{Logo,Tag,Avatar,PostThumbnail,Textarea}.tsx`, `atoms/icons/*.tsx`, testes ao lado

**Interfaces:**
- Produces: tokens `--color-silver: #bcbcbc` → `--color-ink-soft`; `--font-mono: 'Roboto Mono'`. `Button` variante `'outline'`. `FormField` aceita `multiline?: boolean` (usa `Textarea`). `Logo()`; `Tag({ children, selected?, onClick?, onRemove? })`; `Avatar({ name })` (inicial, `aria-hidden`); `PostThumbnail({ src: string | null, alt: string })`; ícones `CodeIcon, ShareIcon, ChatIcon, SearchIcon, CloseIcon, FeedIcon, ProfileIcon, InfoIcon, LogoutIcon, UploadIcon, DeleteIcon, PublishIcon`, no padrão de `LoginIcon`, com os paths do Material Icons "filled".

- [ ] **Step 1: Testes que falham.** `PostThumbnail`:

```tsx
it('shows a placeholder without a thumbnail', () => {
  render(<PostThumbnail src={null} alt="Capa de X" />)
  expect(screen.getByRole('img', { name: 'Capa de X (sem imagem)' })).toBeInTheDocument()
})
it('falls back to the placeholder when the image fails', () => {
  render(<PostThumbnail src="/api/posts/1/thumbnail" alt="Capa de X" />)
  fireEvent.error(screen.getByRole('img', { name: 'Capa de X' }))
  expect(screen.getByRole('img', { name: 'Capa de X (sem imagem)' })).toBeInTheDocument()
})
it('tries again when the source changes', () => { /* erro em src 1, rerender com src 2 → img com alt 'Capa de X' */ })
```

`Tag`: com `onRemove`, o botão "Remover React" o chama. `Button`, `FormField multiline`, `Logo` (`img` "Code Connect"), `Avatar`: renderização essencial.
- [ ] **Step 2:** `pnpm web:test` → FAIL.
- [ ] **Step 3:** `pnpm --filter web add @fontsource/roboto-mono` e implementar. `logo.svg` (viewBox `0 0 127.258 40`) reúne os três arquivos de `apps/web/design-assets/` como `<svg>` aninhados, sem editar os paths: symbol-left `x=0 y=14.19 w=15.22 h=23.37`, symbol-right `x=12 y=6.04 w=15.23 h=27.37`, wordmark `x=34.21 y=0 w=93.05 h=40`. Apagar `design-assets/` depois. O placeholder é um bloco `bg-surface` com `CodeIcon` e texto "Sem imagem", do mesmo tamanho da imagem.
- [ ] **Step 4:** → PASS.
- [ ] **Step 5:** `git commit -m "feat(web): add tokens, icons and atoms for the feed"`

### Task 7: Layout, menu e sessão (web)

**Files:**
- Create: `components/organisms/NavMenu.tsx`, `components/templates/AppTemplate.tsx`, `pages/AppLayout.tsx`, `api/useIsLoggedIn.ts`, testes ao lado
- Modify: `api/session.ts`, `api/client.ts` (e testes)

**Interfaces:**
- Produces: `subscribeSession(listener: () => void): () => void` (avisado por `saveToken`/`clearToken`); `useIsLoggedIn(): boolean` (`useSyncExternalStore`); `NavMenu({ isLoggedIn, onLogout })`; `AppTemplate({ isLoggedIn, onLogout, children })`; `AppLayout()` = template + `<Outlet />`.

- [ ] **Step 1: Testes que falham:**
  - visitante: link "Login" para `/login`, sem "Sair"; "Publicar" aponta para `/login`;
  - logado: botão "Sair" chama `onLogout`; "Publicar" aponta para `/publicar`; "Perfil" e "Sobre nós" não são links e têm `aria-disabled="true"`;
  - `AppLayout`: clicar em "Sair" limpa o token, mantém a rota e passa a mostrar "Login";
  - `client`: GET autenticado que recebe 401 limpa o token e repete **uma** vez sem `Authorization`; POST com 401 não repete.
- [ ] **Step 2:** → FAIL. **Step 3:** Implementar. Menu lateral em `lg:`; abaixo disso, logo e "Publicar" no topo e barra fixa inferior, com espaço no fim do conteúdo para não cobrir nada. Só um `nav` no DOM acessível. **Step 4:** → PASS.
- [ ] **Step 5:** `git commit -m "feat(web): add the app layout with session-aware menu"`

### Task 8: Cliente de posts e card (web)

**Files:**
- Create: `api/posts.ts`, `components/molecules/{PostActions,AuthorBadge}.tsx`, `components/organisms/PostCard.tsx`, testes

**Interfaces:**
- Consumes: contratos HTTP, atoms da Task 6.
- Produces (`api/posts.ts`, tipos exportados como nos contratos): `listPosts(p: { q?, tags?, sort, page })`, `getPost(id)`, `listTags()`, `setLike(id, liked: boolean)` (PUT/DELETE), `listComments(id, page)`, `addComment(id, body, parentId?)`, `createPost(input: { title, description, code?, tags, thumbnail?: File })` (`FormData`, `tags` repetido), `thumbnailSrc(post): string | null` (prefixa `/api`).
- `PostActions({ likesCount, commentsCount, liked, onLike, onShare, commentsHref })`; `PostCard({ post, size?: 'card' | 'full', onLike, onShare })`.

- [ ] **Step 1: Testes que falham:** `posts.test.ts` com o `fakeServer` de `auth.test.ts` (query `tag=a&tag=b` sem colchetes; `FormData` sem `code` vazio); `PostActions`: botão "Curtir" com `aria-pressed` igual a `liked`, contagens visíveis, "Compartilhar", link "Comentários"; `PostCard`: título linka para `/posts/:id` (só em `card`; em `full` é `h1`), descrição, tags, `@ana.souza`, placeholder sem thumbnail.
- [ ] **Step 2:** → FAIL. **Step 3:** Implementar. **Step 4:** → PASS.
- [ ] **Step 5:** `git commit -m "feat(web): add the posts client and post card"`

### Task 9: Feed (web)

**Files:**
- Create: `components/molecules/{SearchBar,Tabs}.tsx`, `pages/FeedPage.tsx`, `pages/usePostInteractions.ts`, testes
- Modify: `router.tsx`, `test/renderRoute.tsx` (`renderRoute(path, page, entry = path)`), testes que importam `HomePage`
- Delete: `pages/HomePage.tsx`, `pages/HomePage.test.tsx`

**Interfaces:**
- Consumes: `api/posts`, `PostCard`, `Tag`, `useIsLoggedIn`, `AppLayout`.
- Produces: `usePostInteractions()` → `{ toggleLike(post, apply: (next: PostSummary) => void), share(post), message?: string }` (usado também na Task 10).

- [ ] **Step 1: Testes que falham** (`vi.mock('../api/posts')`):
  - mostra os posts, "Carregando…", "Nenhum post encontrado." e erro com `role="alert"`;
  - Enter na busca grava `?q=` e chama `listPosts` com `q`; digitar sem Enter não chama;
  - `?q=x&tag=React&sort=popular` na entrada preenche campo, chip e aba; "Limpar tudo" volta a `/`;
  - "Carregar mais" concatena a página 2 e some na última;
  - resposta antiga resolvida depois da nova não aparece;
  - visitante clica em "Curtir" → rota `/login`, sem `setLike`;
  - logado: a contagem sobe na hora, volta se `setLike` falhar; dois cliques com a requisição pendente chamam `setLike` uma vez; 401 → limpa token e vai para `/login`;
  - "Compartilhar" chama `navigator.clipboard.writeText` com a URL absoluta de `/posts/:id` e mostra "Link copiado!" (`role="status"`).
- [ ] **Step 2:** → FAIL. **Step 3:** Implementar. Estado da busca em `useSearchParams`; abas "Recentes" e "Populares"; grade `lg:grid-cols-2`; `<title>Feed | Code Connect</title>` e um `h1` visualmente oculto "Feed". Router: `AppLayout` como rota pai, `*` → `/`. **Step 4:** `pnpm web:test` → PASS.
- [ ] **Step 5:** `git commit -m "feat(web): add the post feed with search and filters"`

### Task 10: Detalhes e comentários (web)

**Files:**
- Create: `components/molecules/{CodeBlock,CommentForm}.tsx`, `components/organisms/CommentThread.tsx`, `pages/PostPage.tsx`, testes
- Modify: `router.tsx` (`/posts/:id`)

**Interfaces:**
- Consumes: `api/posts`, `PostCard size="full"`, `usePostInteractions`.
- Produces: `CodeBlock({ code })`; `CommentForm({ label, onSubmit: (body: string) => Promise<boolean> })` (limpa só se `true`); `CommentThread({ comments, canReply, onReply: (parentId, body) => Promise<boolean> })`.

- [ ] **Step 1: Testes que falham:** mostra o post e o código; sem código não há "Código:"; `<img onerror=x>` no código e no comentário aparece como texto; "Ver respostas"/"Ocultar respostas" alterna; sem respostas não há o botão; logado comenta e responde, e o contador sobe; envio vazio ou só espaços não chama a API; falha mantém o texto e mostra alerta; visitante vê "Faça login para comentar" (link) e nenhum "Responder"; "Carregar mais comentários"; 404 → "Post não encontrado.".
- [ ] **Step 2:** → FAIL. **Step 3:** Implementar. `CodeBlock` é `<pre tabIndex={0}>` rotulado "Código", com `overflow-auto max-h-80`; comentários quebram palavras longas (`break-words`). `<title>` = título do post. **Step 4:** → PASS.
- [ ] **Step 5:** `git commit -m "feat(web): add the post page with comments"`

### Task 11: Publicar (web)

**Files:**
- Create: `components/organisms/PublishForm.tsx`, `pages/PublishPage.tsx`, testes
- Modify: `router.tsx` (`/publicar`), `LoginPage.tsx`/`SignupPage.tsx` apenas se os testes existentes quebrarem

**Interfaces:**
- Consumes: `createPost`, `FormField`, `Tag`, `Button`, `PostThumbnail`.
- Produces: `PublishForm({ onSubmit: (input) => void, onDiscard, error?, pending? })`.

- [ ] **Step 1: Testes que falham:** visitante em `/publicar` → `/login`; campos "Nome do projeto", "Descrição", "Código (opcional)", "Tags"; Enter em Tags adiciona chip sem enviar o form, ignora repetida e a 6ª; "Carregar imagem" mostra pré-visualização e nome, e "Remover imagem" limpa; arquivo > 2 MiB ou de outro tipo mostra alerta e não é anexado; título/descrição vazios não enviam; sucesso navega para `/posts/:id`; 400/413/415 mostram mensagem em português; 401 → `/login`; "Descartar" volta ao feed.
- [ ] **Step 2:** → FAIL. **Step 3:** Implementar; pré-visualização com `URL.createObjectURL` revogada na limpeza; `<title>Publicar | Code Connect</title>`; `h1` "Novo projeto". **Step 4:** → PASS.
- [ ] **Step 5:** `git commit -m "feat(web): publish a new post"`

### Task 12: Acessibilidade, documentação e verificação

**Files:**
- Modify: `apps/web/a11y/pages.ts`, `apps/web/index.html` (description), `CLAUDE.md`, páginas de login e cadastro (`<title>` próprio, se faltar)

- [ ] **Step 1:** Em `pages.ts`, trocar a tela `/` antiga por: feed, detalhes e publicar, com `page.route` devolvendo fixtures (um post sem thumbnail, comentários com respostas, código com uma linha de 500 caracteres); estados de visitante e logado. Permitir duas entradas para o mesmo `path` se necessário.
- [ ] **Step 2:** `pnpm web:test:a11y` → PASS nos três viewports, sem rolagem horizontal.
- [ ] **Step 3:** `pnpm lint && pnpm test && pnpm --filter api test:e2e && pnpm build` → tudo PASS.
- [ ] **Step 4:** `pnpm db:migrate && pnpm db:seed && pnpm dev`; no navegador, conferir feed, detalhes e publicar contra o Figma em 1440, 768 e 360 px; publicar um post com imagem, curtir, comentar e sair. Confirmar os dois tipos de placeholder.
- [ ] **Step 5:** Atualizar `CLAUDE.md` (endpoints, `UPLOADS_DIR`, `pnpm db:seed`, `AppTemplate`).
- [ ] **Step 6:** Commits separados: `test(web): audit the feed pages` e `docs: describe posts, uploads and seed`.
