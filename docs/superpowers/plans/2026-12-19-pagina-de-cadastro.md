# Página de Cadastro Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Criar `/cadastro` reaproveitando os componentes do login e alinhar as duas telas ao Figma.

**Architecture:** `AuthTemplate` passa a ser responsivo (banner por tela, símbolos de fundo) e serve às duas páginas. `SignupForm` compõe as moléculas existentes.

**Tech Stack:** React 19, React Router, Tailwind 4, Vitest + React Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-19-pagina-de-cadastro-design.md`

## Global Constraints
- Comandos via WSL, só pnpm: `pnpm --filter web test <arquivo>`.
- Atomic Design; só utilitários Tailwind; cada componente com `.test.tsx` ao lado; consultas por role/texto.
- `@testing-library/jest-dom` fica na versão 6. Nenhuma dependência nova.
- Assets baixados do Figma para `apps/web/public/` (`download_assets`), sem redesenhar; nenhuma URL do Figma no código.
- Não incluir nos commits: `.gitignore`, `CLAUDE.md`, `plans/`, `public/Frame 2.png`.
- Commits Conventional Commits com escopo `web`.
- Breakpoints: celular é o padrão, tablet `md`, desktop `lg`.

## Review Focus
- Nome só com espaços: erro "Informe seu nome."
- Email sem `@` ou sem domínio: erro "Informe um email válido."
- Email com espaços nas pontas: aceito e enviado sem os espaços.
- Envio vazio: três erros e foco no primeiro campo.
- Senha nunca aparece no `console.info`.

---

### Task 1: Ajustes finos compartilhados
**Files:** Modify `src/components/{atoms/Heading,molecules/FormField,molecules/SocialButton,organisms/SocialLogin}.tsx`

- [ ] `Heading` nível 1: `text-[26px] lg:text-[31px] font-semibold`.
- [ ] `FormField`: espaço rótulo/campo `gap-2`.
- [ ] `SocialLogin`: `gap-6` entre provedores e `gap-2` abaixo do `Divider`.
- [ ] `SocialButton`: ícone no tamanho natural (Github 33x32, Gmail 28x28) dentro de caixa `h-8` centralizada.
- [ ] `pnpm web:test` passa (só estilo, sem teste novo).
- [ ] Commit `style(web): align auth components with figma`.

### Task 2: AuthRedirect em linha e LoginIcon
**Files:** Modify `organisms/AuthRedirect.tsx` + teste; Create `atoms/icons/LoginIcon.tsx`; Modify `atoms/icons/icons.test.tsx`
**Produces:** `AuthRedirect` com `layout?: 'stacked' | 'inline'` (padrão `stacked`); `LoginIcon()`.

- [ ] Testes: no `AuthRedirect`, `layout="inline"` mantém o texto "Já tem conta?" e o link com `href="/login"`; em `icons.test.tsx`, `LoginIcon` tem `aria-hidden="true"`. Rodar e ver falhar (LoginIcon não existe).
- [ ] `inline`: coluna alinhada à esquerda no celular, linha com `gap-2` a partir de `md`; prompt em `text-lg`. `stacked` não muda. Se `Text` precisar do tamanho 18px, adicionar `sizes.base = 'text-lg'`.
- [ ] `LoginIcon`: SVG do Material "login", `size-6`, `fill="currentColor"`, como o `ClipboardIcon`.
- [ ] Testes passam. Commit `feat(web): add inline auth redirect and login icon`.

### Task 3: AuthTemplate responsivo, banners e símbolos
**Files:** Modify `templates/AuthTemplate.tsx` + teste, `pages/LoginPage.tsx`; Create `atoms/BackgroundSymbols.tsx` + teste; assets em `public/`
**Produces:** `AuthTemplate` ganha `bannerSources?: { media: string; srcSet: string }[]` e `narrowForm?: boolean`; `BackgroundSymbols()`.

- [ ] Exportar banners: login tablet `155:3744`, celular `155:3620`; cadastro desktop `155:3496`, tablet `155:3428`, celular `155:3304` → `banner-{login,cadastro}[-tablet|-mobile].png`. Manter `banner-login.png`.
- [ ] Exportar o símbolo (`155:3793`) → `public/symbol.svg` ou `.png`, com os 30% de opacidade aplicados uma única vez.
- [ ] Testes: com `bannerSources`, o contêiner tem um `source` por item com o `srcSet` dado, e o `img` mantém `alt` e `src`; `BackgroundSymbols` renderiza duas imagens decorativas (`alt=""`). Rodar e ver falhar.
- [ ] `BackgroundSymbols`: fixo atrás do card, `pointer-events-none`, canto superior esquerdo e inferior direito. Tamanhos: 76x91 / `md` 285x340 / `lg` 407x486.
- [ ] Layout: celular card `rounded-2xl px-4 py-8` (margem 16px), banner no topo com altura 360; `md` card máx. 648px, `rounded-[32px] px-[60px] py-14`, banner 415; `lg` lado a lado, máx. 996px, `px-[78px]`, banner 407 de largura, coluna do formulário 410 com `px-8`, card centralizado. Banner `object-cover`, sempre visível, via `<picture>`.
- [ ] Título→formulário: 32px; login mantém 40px no `lg`. `narrowForm` limita título e formulário a 318px no `lg` (só o login); o rodapé usa a coluna inteira.
- [ ] `LoginPage` passa `bannerSources` (`(max-width: 767px)` e `(max-width: 1023px)`) e `narrowForm`.
- [ ] `pnpm web:test` passa. Commit `feat(web): make auth template responsive with figma banners`.

### Task 4: SignupForm
**Files:** Create `organisms/SignupForm.tsx` + teste
**Consumes:** `FormField`, `CheckboxField`, `Button`, `ArrowRightIcon`.
**Produces:** `type SignupData = { name: string; email: string; password: string; remember: boolean }`; `SignupForm({ onSubmit: (data: SignupData) => void })`.

- [ ] Testes: (a) envio vazio mostra "Informe seu nome.", "Informe seu email.", "Informe sua senha.", foca "Nome" e não chama `onSubmit`; (b) nome `"   "` mostra "Informe seu nome."; (c) `ana@` e `ana` mostram "Informe um email válido."; (d) nome "Ana", email `"  ana@x.com  "`, senha "123", Lembrar-me marcado envia `{ name: 'Ana', email: 'ana@x.com', password: '123', remember: true }`. Rodar e ver falhar.
- [ ] Implementar seguindo o padrão do `LoginForm`. Campos: "Nome" (placeholder "Nome completo", `autoComplete="name"`), "Email" ("Digite seu email", `type="email"`), "Senha" ("******", `autoComplete="new-password"`). `noValidate`; email válido: `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`. Botão "Cadastrar".
- [ ] Testes passam. Commit `feat(web): add sign-up form`.

### Task 5: SignupPage e rota
**Files:** Create `pages/SignupPage.tsx` + teste, `pages/socialProviders.ts`; Modify `router.tsx`, `pages/LoginPage.tsx`
**Consumes:** tudo acima. `socialProviders: SocialProvider[]` sai do `LoginPage` para o arquivo compartilhado.

- [ ] Testes: heading "Cadastro"; botões "Cadastrar", "Github", "Gmail"; link "Faça seu login!" com `href="/login"`; após envio válido, `console.info` (spy) não recebe a senha. Rodar e ver falhar.
- [ ] Página: título "Cadastro", subtítulo "Olá! Preencha seus dados.", banner alt "Pessoa usando um notebook, com o logo Code Connect", `AuthRedirect layout="inline"` com `prompt="Já tem conta?"` e `LoginIcon`.
- [ ] Rota `/cadastro` antes do `*`.
- [ ] `pnpm test`, `pnpm web:build`, `pnpm lint` passam.
- [ ] Comparar `/login` e `/cadastro` no navegador em 360, 768 e 1920px com os frames do Figma e corrigir diferenças.
- [ ] Commit `feat(web): add sign-up page`.
