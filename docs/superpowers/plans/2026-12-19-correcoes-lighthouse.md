# Correções do Lighthouse (apps/web) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** corrigir o que o Lighthouse apontou em `/cadastro` (e que vale também para `/login`): SEO 83, imagens pesadas e sem dimensões, LCP sem prioridade.

**Architecture:** só mudanças estáticas e de marcação: dois ajustes de SEO, imagens em WebP e atributos `width`/`height`/`fetchPriority`. Sem SSR, sem pré-renderização, sem dependência nova no projeto.

**Tech Stack:** React 19, Vite 8, Tailwind 4, Vitest + Testing Library, Playwright + axe-core.

**Spec:** `ligthouse_result.json` (Lighthouse 13.5.0, `http://localhost:5173/cadastro`, desktop, 2026-12-19).

## Diagnóstico

Notas do relatório: Performance 61, Acessibilidade 100, Boas práticas 100, SEO 83.

| Achado | Causa | Ação |
|---|---|---|
| JavaScript não minificado (4.260 KiB), não usado (859 KiB), peso total (5.944 KiB) | O relatório foi gerado no **dev server** (React de desenvolvimento, `@vite/client`, `@react-refresh`). Também explica boa parte de FCP 2,8 s e LCP 5,4 s | Nenhuma no código; medir no build (Task 4) |
| Entrega de imagens (251 KiB) | `banner-cadastro-tablet.png` (284 KB, 250 KB de economia) e `symbol.png` (6,5 KB) em PNG | Task 2 |
| Imagens sem `width`/`height` | Banner, `Github.png`, `Google.png` | Task 3 |
| Descoberta do LCP | Banner sem `fetchpriority=high`; também não está no HTML inicial (SPA) | Task 3 (só a prioridade) |
| Sem meta description | `index.html` | Task 1 |
| `robots.txt` inválido (18 erros) | Não existe; o Vite devolve o `index.html` no lugar | Task 1 |
| Cabeçalhos CSP, HSTS, COOP, XFO | Configuração de hospedagem; não afetam a nota | Fora do escopo |

**Fora do escopo:** pré-renderização/SSR (o aviso "request is discoverable" vai continuar), imagens em 2x para telas de alta densidade, e as 3 falhas de `pnpm web:test:a11y` (contraste dos campos, título por rota, texto a 200%), que o Lighthouse não detecta e pedem um plano próprio.

## Global Constraints

- Rodar comandos via WSL, a partir da raiz (ver `CLAUDE.md`); usar só `pnpm`.
- Commits Conventional Commits com escopo `web`.
- Há alterações não commitadas em `AuthTemplate`, `SocialButton`, `BackgroundSymbols` e outros. **Antes da Task 1, confirmar com o autor** se devem ser commitadas à parte. Não revertê-las nem misturá-las nos commits deste plano.
- `pnpm web:test:a11y` tem 13 falhas conhecidas (de 48). O número não pode aumentar.

## Review Focus

- Banner distorcido ou layout diferente em algum breakpoint depois de `width`/`height`: conferir 390, 768 e 1440 px nas duas rotas (Task 3).
- Imagem quebrada por referência `.png` esquecida: `git grep` (Task 2).
- O teste axe esconde os símbolos pelo caminho `/symbol.png`; sem atualizar o seletor, o contraste deixa de ser medido (Task 2).
- WebP com perda visível no texto do logo dentro do banner: comparar visualmente (Task 2).
- `/robots.txt` continuar devolvendo HTML no build (Task 1).

---

### Task 1: SEO (meta description e robots.txt)

**Files:**
- Modify: `apps/web/index.html`
- Create: `apps/web/public/robots.txt`

- [ ] **Step 1:** em `index.html`, adicionar no `<head>`: `<meta name="description" content="Code Connect: faça seu login ou crie seu cadastro." />`
- [ ] **Step 2:** criar `robots.txt` com as linhas `User-agent: *` e `Allow: /`.
- [ ] **Step 3:** rodar `pnpm web:build && pnpm web:preview` e, em outro terminal, `curl http://localhost:4173/robots.txt`. Esperado: as duas linhas, sem HTML.
- [ ] **Step 4:** commit `fix(web): add meta description and robots.txt`

### Task 2: Imagens em WebP

**Files:**
- Create: `apps/web/public/{banner-login,banner-login-tablet,banner-login-mobile,banner-cadastro,banner-cadastro-tablet,banner-cadastro-mobile,symbol}.webp`
- Delete: os `.png` correspondentes
- Modify: `apps/web/src/pages/LoginPage.tsx`, `apps/web/src/pages/SignupPage.tsx`, `apps/web/src/components/atoms/BackgroundSymbols.tsx`, `apps/web/a11y/axe.a11y.ts`
- Test: `apps/web/src/pages/LoginPage.test.tsx`, `apps/web/src/pages/SignupPage.test.tsx`

**Interfaces:**
- Produces: os mesmos nomes de arquivo, com extensão `.webp` e as mesmas dimensões.

- [ ] **Step 1:** em cada teste de página, adicionar um `it('uses the WebP banner')` que verifica o `src` da imagem do banner (buscada por `getByRole('img', { name })`): `/banner-login.webp` e `/banner-cadastro.webp`.
- [ ] **Step 2:** `pnpm web:test`. Esperado: os 2 testes novos falham (`.png`).
- [ ] **Step 3:** converter, sem adicionar dependência:
  `pnpm dlx sharp-cli -i "apps/web/public/banner-*.png" "apps/web/public/symbol.png" -o apps/web/public -f webp -q 80`
- [ ] **Step 4:** conferir com `ls -l apps/web/public/*.webp`: cada banner com no máximo 80 KB. Se algum exceder, reduzir `-q`, mantendo a nitidez do logo.
- [ ] **Step 5:** trocar as referências para `.webp`, inclusive o seletor `img[src="/symbol.png"]` em `axe.a11y.ts`, e apagar os PNGs convertidos.
- [ ] **Step 6:** `git grep -nE "(banner-[a-z-]+|symbol)\.png" -- apps/web`. Esperado: nenhuma linha.
- [ ] **Step 7:** `pnpm web:test` (tudo passa) e `pnpm web:test:a11y` (continuam 13 falhas).
- [ ] **Step 8:** commit `perf(web): serve banners and background symbol as webp`

### Task 3: Dimensões das imagens e prioridade do LCP

**Files:**
- Modify: `apps/web/src/components/templates/AuthTemplate.tsx`, `apps/web/src/components/molecules/SocialButton.tsx`, `apps/web/src/components/organisms/SocialLogin.tsx`, `apps/web/src/pages/{LoginPage.tsx,SignupPage.tsx,socialProviders.ts}`
- Test: `AuthTemplate.test.tsx`, `SocialButton.test.tsx`, `SocialLogin.test.tsx`

**Interfaces:**
- `AuthTemplate` ganha `bannerSize: { width: number; height: number }` (obrigatória); cada item de `bannerSources` passa a ser `{ media: string; srcSet: string; width: number; height: number }`.
- `SocialButton` ganha `iconWidth: number` e `iconHeight: number`; `SocialProvider` ganha os mesmos dois campos.

Valores (dimensões reais dos arquivos):

| Imagem | Desktop | Tablet | Mobile |
|---|---|---|---|
| Banner login | 407×636 | 528×415 | 296×360 |
| Banner cadastro | 407×683 | 481×415 | 296×360 |

Ícones: Github 33×32, Google 28×28.

- [ ] **Step 1:** nos testes, passar as novas props e verificar: o banner tem `width`, `height` e `fetchpriority="high"`; o `<source>` tem `width` e `height`; o `<img>` do ícone em `SocialButton` tem `width` e `height`.
- [ ] **Step 2:** `pnpm web:test`. Esperado: falham as asserções novas.
- [ ] **Step 3:** implementar. No `<img>` do banner usar `fetchPriority="high"` (nome da prop no React 19) e manter as classes atuais.
- [ ] **Step 4:** `pnpm web:test`, `pnpm web:build` (checagem de tipos) e `pnpm lint`. Esperado: tudo passa.
- [ ] **Step 5:** abrir `/login` e `/cadastro` em 390, 768 e 1440 px: banner com a mesma proporção e posição de antes. `pnpm web:test:a11y` continua com 13 falhas.
- [ ] **Step 6:** commit `perf(web): size images and prioritize the banner`

### Task 4: Medir de novo, no build

- [ ] **Step 1:** `pnpm web:build && pnpm web:preview`.
- [ ] **Step 2:** em janela anônima, sem extensões (o relatório atual incluiu três), rodar o Lighthouse do DevTools em `http://localhost:4173/cadastro` e `/login`, desktop e mobile.
- [ ] **Step 3:** esperado: SEO 100; somem "imagens sem dimensões", "entrega de imagens" (ou sobra pouco) e "minificar JavaScript". Registrar a nota de Performance. Se LCP ou "JavaScript não usado" ainda pesarem, abrir um plano próprio com esses números (opções: dividir o código por rota, pré-renderizar).
