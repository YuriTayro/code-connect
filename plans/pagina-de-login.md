# Página de Login (apps/web)

## Context
`apps/web` ainda é o template do Vite (App.tsx/App.css de exemplo, sem Tailwind, sem testes, sem roteador). Vamos construir a página de Login do layout anexo (card escuro com banner à esquerda e formulário à direita), seguindo as convenções do CLAUDE.md: Atomic Design, Tailwind, testes colocados com RTL. A página de Cadastro virá depois com o **mesmo layout base**, outro banner e outros campos — então o layout vira um template parametrizável e os campos viram moléculas reaproveitáveis.

Decisões do usuário: **React Router** (`/login`, `/` → `/login`, link para `/cadastro`) e **validação no cliente + callback `onSubmit`** (sem API por enquanto).

Assets já em `apps/web/public/`: `banner-login.png` (já contém o logo "code connect"), `Github.png`, `Google.png`. `Frame 2.png` é só referência.

## Passo 1 — Infraestrutura (commit `build(web): ...`)
Rodar via WSL (ver CLAUDE.md):
- `pnpm --filter web add react-router @fontsource/prompt`
- `pnpm --filter web add -D tailwindcss @tailwindcss/vite vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event`
- `vite.config.ts`: plugin `tailwindcss()`; bloco `test: { environment: 'jsdom', setupFiles: './src/test/setup.ts', css: false }` (usar `defineConfig` de `vitest/config`).
- `src/test/setup.ts`: `import '@testing-library/jest-dom/vitest'` + `cleanup` em `afterEach`.
- `package.json` (web): script `"test": "vitest run"`, `"test:watch": "vitest"`; raiz: alias `"web:test"`.
- `src/index.css` substituído por: `@import "tailwindcss";`, `@import "@fontsource/prompt/400.css"` (+500/600), e `@theme` com tokens:
  - `--color-page: #00090e`, `--color-surface: #171d1f`, `--color-field: #888888`, `--color-primary: #81fe88`, `--color-ink: #e1e1e1` (texto claro), `--color-ink-strong: #132e35` (texto no botão verde), `--font-sans: "Prompt", sans-serif`.
- Remover `App.css`, `src/assets/*` do template e o conteúdo de exemplo de `App.tsx`. `index.html`: `lang="pt-BR"`, title "Code Connect".

## Passo 2 — Componentes (Atomic Design, cada um com `X.tsx` + `X.test.tsx`)
`src/components/`
- **atoms/**
  - `Button` — variantes `primary` (verde, largura total) | `ghost`; aceita `icon` à direita; repassa props de `<button>`.
  - `Input` — `forwardRef`, estilo campo cinza; `aria-invalid` quando houver erro.
  - `Label`
  - `Checkbox` — input nativo estilizado (borda + check verde).
  - `TextLink` — wrapper do `Link` do react-router (variantes `muted` sublinhado e `primary` verde).
  - `Heading` (`level`), `Text`
  - `Divider` — linha horizontal com texto opcional ("ou entre com outras contas").
  - `icons/` — `ArrowRightIcon`, `ClipboardIcon` (SVG inline, `aria-hidden`).
- **molecules/**
  - `FormField` — Label + Input + mensagem de erro (`role="alert"`, ligada via `aria-describedby`). Reusado pelo cadastro (nome, email, senha…).
  - `CheckboxField` — Checkbox + texto ("Lembrar-me").
  - `SocialButton` — ícone (img) + nome do provedor, `onClick`.
- **organisms/**
  - `LoginForm` — campos "Email ou usuário" e "Senha", "Lembrar-me", link "Esqueci a senha" (`/recuperar-senha`), botão "Login →". Estado controlado + validação (obrigatórios; mensagens em pt-BR); chama `onSubmit({ identifier, password, remember })` só se válido.
  - `SocialLogin` — Divider + lista de `SocialButton` a partir de prop `providers: { id, name, iconSrc }[]` e `onSelect(id)`. Reusado no cadastro.
  - `AuthRedirect` — texto + `TextLink` com ícone ("Ainda não tem conta?" / "Crie seu cadastro!"), parametrizado por `prompt`, `linkLabel`, `to`, `icon` — no cadastro vira "Já tem conta? Faça seu login!".
- **templates/**
  - `AuthTemplate` — props `bannerSrc`, `bannerAlt`, `title`, `subtitle`, `children` (formulário), `footer?` (slot para SocialLogin + AuthRedirect). Página escura centralizada, card `bg-surface rounded-[32px]`, banner à esquerda (`object-cover`, oculto/empilhado em telas pequenas), conteúdo à direita. Cadastro reutilizará trocando banner, textos e children.

`src/pages/LoginPage.tsx` (+ test) — compõe `AuthTemplate` com `banner-login.png`, título "Login", subtítulo "Boas-vindas! Faça seu login.", `LoginForm` (onSubmit: `console.info` provisório até haver API), `SocialLogin` com GitHub (`/Github.png`) e Gmail (`/Google.png`), `AuthRedirect` para `/cadastro`.

## Passo 3 — Roteamento
- `src/router.tsx`: `createBrowserRouter` com `/` → `<Navigate to="/login" />`, `/login` → `LoginPage`, `*` → `/login`. (`/cadastro` entra na próxima tarefa.)
- `main.tsx`: `<RouterProvider router={router} />`; `App.tsx` removido.
- Testes que usam `TextLink` envolvem em `MemoryRouter`; criar helper `src/test/renderWithRouter.tsx`.

## Testes essenciais (queries por role/texto)
- Button: renderiza rótulo, dispara `onClick`.
- FormField: associa label ao input (`getByLabelText`), mostra erro com `role="alert"`.
- LoginForm: submit vazio mostra erros e não chama `onSubmit`; preenchido chama com `{ identifier, password, remember }`.
- SocialLogin: renderiza botões "Github"/"Gmail" e chama `onSelect` com o id.
- AuthTemplate: renderiza título, subtítulo, banner (`getByRole('img', { name })`) e children.
- LoginPage: heading "Login", link "Crie seu cadastro!" com `href="/cadastro"`.

## Verificação
- `wsl.exe -d Ubuntu --cd /home/yuritayro/estudos/alura/engIA/code-connect -- bash -ic "pnpm --filter web test"` — todos passam.
- `... bash -ic "pnpm web:build"` (type check) e `pnpm lint`.
- `pnpm web:dev` e abrir `http://localhost:5173/` → redireciona para `/login`; comparar visualmente com o print (cores, fonte Prompt, espaçamentos); testar submit vazio/preenchido e responsividade.

## Commits
1. `build(web): configure tailwind, vitest and react-router`
2. `feat(web): add login page with reusable auth template`
