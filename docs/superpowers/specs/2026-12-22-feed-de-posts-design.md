# Feed de posts, detalhes e publicação

## Intenção

Transformar o Code Connect em um lugar onde pessoas veem projetos de outras pessoas. Visitantes leem o feed e os detalhes; quem está logado publica, curte e comenta.

Referência: Figma `ylZX5eGwo4eF0G7GN0agT0`, página "Projeto completo": Feed (`155:3099` desktop, `169:1293` tablet, `169:1718` mobile), Detalhes (`155:3194`, `169:2304`, `169:2763`) e Publicar (`155:3123`, `171:2041`, `171:2373`).

## Objetivos

- Feed público em `/`, detalhes em `/posts/:id` e publicação em `/publicar`.
- Busca full-text executada no back end.
- Modelos e migrations para posts, curtidas e comentários.
- Seed com posts de exemplo.
- Placeholder quando o post não tem thumbnail ou a imagem falha ao carregar.
- Feed e detalhes (e publicar) dividem o mesmo layout, com menu que mostra "Login" ou "Sair".

## Não objetivos

Editar ou apagar posts e comentários; páginas de Perfil e Sobre nós; refresh token; login social; contador de compartilhamentos; storage externo (S3).

## Anti-objetivos

- Visitante conseguir curtir, comentar ou publicar chamando a API diretamente.
- Filtrar a busca no navegador.
- Uma imagem quebrada ou ausente desmontar o card.

## Restrições

- Valem o `CLAUDE.md` (Atomic Design, tokens de cor, escala do Tailwind, REST, testes) e o `apps/api/AGENTS.md`.
- A branch `feat/api-auth` tem a integração de login do front ainda sem commit. Ela deve ser commitada antes, porque este trabalho remove `HomePage.tsx`, que hoje não é rastreado pelo git.

## Abordagens

Imagem do post:

| Opção | Troca |
|---|---|
| **A. Upload salvo em disco pela API (escolhida)** | Segue o design e mantém o banco leve; em produção pediria storage externo |
| B. Upload no Postgres | Simples de rodar, mas infla o banco |
| C. Campo de URL | Menor esforço, mas foge do design e links quebram |

Escolhida a A. O `@nestjs/storage` (pacote oficial, disco local hoje e S3 depois) faz a gravação.

Busca: full-text do próprio Postgres. `ILIKE` não é full-text e um motor externo é exagero.

## API

### Dados

- `posts`: `id`, `author_id` (FK `users`), `title`, `description`, `code` (opcional), `tags` (`text[]`), `thumbnail_key` (opcional), `created_at`, e um `tsvector` gerado de título (peso A), tags (B) e descrição (C), com índice GIN.
- `post_likes`: chave primária (`post_id`, `user_id`), que impede curtida dupla.
- `comments`: `id`, `post_id`, `author_id`, `parent_id` (opcional), `body`, `created_at`. Um nível de resposta: `parentId` precisa ser um comentário raiz do mesmo post.

A configuração de busca é uma cópia de `portuguese` com `unaccent`, para "programacao" achar "programação". O `tsvector` gerado só aceita funções imutáveis, então `array_to_string` das tags precisa de uma função própria, criada em migration SQL manual.

Contagens de curtidas e comentários são calculadas na consulta, sem colunas duplicadas.

### Endpoints

| Método e caminho | Acesso | Função |
|---|---|---|
| `GET /posts?q=&tag=&sort=recent\|popular&page=&limit=` | público | Lista paginada. `tag` repetível (todas precisam bater). `q` usa `websearch_to_tsquery`; a ordem segue a aba |
| `POST /posts` | logado | `multipart/form-data`; 201 com `Location` |
| `GET /posts/:id` | público | Detalhes |
| `GET /posts/:id/thumbnail` | público | A imagem; 404 se não houver |
| `PUT /posts/:id/likes/me` | logado | Curtir (204, idempotente) |
| `DELETE /posts/:id/likes/me` | logado | Descurtir (204, idempotente) |
| `GET /posts/:id/comments?page=&limit=` | público | Comentários raiz paginados, cada um com as respostas |
| `POST /posts/:id/comments` | logado | `{ body, parentId? }`; 201 |
| `GET /tags` | público | Tags mais usadas, para os chips de filtro |

- Cada post traz `likesCount`, `commentsCount`, `likedByMe`, `thumbnailUrl` (ou `null`), autor (`name`, `handle`) e `_links`. O e-mail do autor nunca é exposto.
- Nas rotas públicas de leitura, um Bearer válido preenche `likedByMe`. Token inválido ou expirado responde 401, e o front limpa a sessão e repete como visitante. Como o guard do `@nestjs/authentication` trata autenticação opcional precisa ser confirmado na documentação durante o plano.
- Respostas com `likedByMe` usam `Cache-Control: private, no-cache`, `ETag` e `Vary: Authorization`. A imagem usa cache público longo.
- `handle` é derivado do nome (`Ana Souza` → `ana.souza`), sem coluna nova em `users`. Pode repetir entre pessoas homônimas.

### Validação

- Título 1–120, descrição 1–2000, código até 20 000, comentário 1–1000 caracteres; até 5 tags de até 30 caracteres, sem repetição. Sem caractere NUL.
- Imagem: PNG, JPEG ou WebP, até 2 MB, tipo conferido pelo conteúdo (não pela extensão), nome de arquivo gerado pelo servidor.
- Pasta de uploads configurável por `UPLOADS_DIR` e ignorada pelo git.

## Front-end

### Rotas e layout

`templates/AppTemplate` (menu lateral no desktop, barra inferior no mobile, área de conteúdo) envolve `/`, `/posts/:id` e `/publicar` por uma rota de layout do React Router. A leitura da sessão fica nessa camada de página; o template recebe `isLoggedIn` e `onLogout` por props.

- Menu: Publicar, Feed, Perfil e Sobre nós (os dois últimos desativados) e **Login** (visitante) ou **Sair** (logado). Sair limpa o token e permanece no feed.
- `/` passa a ser o feed e substitui a `HomePage`. A rota `*` redireciona para `/`.
- `/publicar` leva visitante para `/login`.

### Telas

- **Feed:** busca (envia com Enter, sem filtrar a cada tecla), chips de tags, "Limpar tudo", abas "Recentes" e "Populares" (o design repete "Recentes"), grade de cards em 2 colunas no desktop e 1 no mobile, botão "Carregar mais", e estados de carregando, vazio e erro. `q`, `tag` e `sort` ficam na URL.
- **Detalhes:** o mesmo card em versão grande, bloco de código (quando houver) e comentários com "Responder" e "Ver/Ocultar respostas".
- **Publicar:** imagem com pré-visualização e remoção, nome, descrição, **código (opcional, não está no design)**, tags adicionadas com Enter, "Descartar" e "Publicar". Ao publicar, abre os detalhes do post.

### Visitante e sessão

- Curtir e Publicar levam para `/login`. No lugar do formulário de comentário aparece um link "Faça login para comentar".
- 401 em uma ação limpa a sessão e leva para `/login`. O token continua durando 15 minutos.
- Compartilhar copia o link do post e confirma com uma mensagem. Sem contador.

### Componentes

- Reaproveitados: `Button` (ganha a variante `outline`), `FormField` e `Input` (ganham suporte a texto longo), `Heading`, `Text`, `TextLink`.
- Novos: atoms `Tag`, `Avatar` (inicial do nome), `PostThumbnail` e ícones SVG; molecules `SearchBar`, `Tabs`, `PostActions`, `CodeBlock`; organisms `NavMenu`, `PostCard`, `CommentThread`, `PublishForm`.
- `PostThumbnail` mostra o placeholder quando `thumbnailUrl` é `null` e quando a imagem dispara `onError`.
- Chamadas HTTP em `src/api`, feitas só por páginas.

### Visual

- Novo token `silver` (`#bcbcbc`, "Cinza Claro") e o papel correspondente. Fonte do código: Roboto Mono.
- No card do design, o texto das tags tem a mesma cor do fundo. Usar fundo `silver` com texto escuro.
- O logo vem dos três SVGs exportados do Figma.
- Cada rota tem título próprio e entra em `a11y/pages.ts`, como visitante e como logado.

## Seed

`pnpm db:seed` cria alguns usuários, cerca de 12 posts em português com tags e código, comentários com respostas e curtidas. Usa seis imagens exportadas do design, copiadas para o repositório. Dois posts ficam sem thumbnail e um aponta para um arquivo inexistente, para mostrar os dois casos de placeholder. Pode ser rodado de novo sem duplicar e se recusa a rodar com `NODE_ENV=production`.

## Testes

- API: e2e de cada endpoint, incluindo 401 para visitante, busca com acento e radical, curtida repetida, resposta a resposta (400) e upload inválido.
- Web: teste ao lado de cada componente e das páginas, incluindo os dois casos do placeholder e o menu nos dois estados.
- Ao final: `pnpm lint`, `pnpm test`, e2e da API, `pnpm build`, `pnpm web:test:a11y` e conferência visual contra o Figma.

## A cargo de quem implementa

Nomes internos, organização dos módulos Nest, textos dos estados vazios e de erro, e ajustes de 1–2 px em relação ao Figma.
