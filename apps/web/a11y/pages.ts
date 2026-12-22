import type { Page } from '@playwright/test'

type Screen = {
  /** Distingue telas que têm o mesmo `path`, como visitante e logado. */
  name: string
  path: string
  /** Deixa a tela acessível antes de navegar: sessão e respostas da API. */
  prepare?: (page: Page) => Promise<void>
  /** Estados que mudam o que é renderizado e precisam ser auditados. */
  states: Record<string, (page: Page) => Promise<void>>
}

function submit(label: string) {
  return async (page: Page) => {
    await page.getByRole('button', { name: label, exact: true }).click()
    await page.getByRole('alert').first().waitFor()
  }
}

const author = { name: 'Ana Souza', handle: 'ana.souza' }
const post = {
  id: '1',
  title: 'Formulário de login acessível com React e Tailwind',
  description: 'Um formulário com rótulos, mensagens de erro e foco visível.\nFeito para o desafio da semana.',
  tags: ['React', 'Acessibilidade', 'Front-end'],
  thumbnailUrl: '/posts/1/thumbnail',
  likesCount: 12,
  commentsCount: 3,
  likedByMe: true,
  author,
  createdAt: '2026-12-22T00:00:00.000Z',
}
const withoutThumbnail = {
  ...post,
  id: '2',
  title: 'Projeto_sem_capa_com_um_nome_enorme_que_não_tem_onde_quebrar_a_linha',
  thumbnailUrl: null,
  likedByMe: false,
}
const comment = (id: string, body: string, replies: unknown[] = []) => ({
  id,
  body,
  createdAt: post.createdAt,
  author,
  replies,
})
const comments = [
  comment('10', 'Muito bom, vou usar no meu projeto!', [comment('11', 'Obrigada!')]),
  comment('12', 'a'.repeat(200)),
]

async function api(page: Page) {
  const page1 = <T>(data: T[]) => ({ data, meta: { page: 1, limit: 10, total: data.length, totalPages: 1 } })
  const responses: Record<string, unknown> = {
    '/api/posts': page1([post, withoutThumbnail]),
    '/api/tags': { data: [{ name: 'React', count: 2 }, { name: 'Front-end', count: 1 }] },
    '/api/posts/1': { ...post, code: `const linha = '${'x'.repeat(500)}'\nexport default linha` },
    '/api/posts/1/comments': page1(comments),
  }
  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) => {
      const { pathname } = new URL(route.request().url())
      if (pathname.endsWith('/thumbnail')) return route.fulfill({ path: 'public/banner-login.webp' })
      return pathname in responses
        ? route.fulfill({ json: responses[pathname] })
        : route.fulfill({ status: 404, json: {} })
    },
  )
}

async function loggedIn(page: Page) {
  await page.addInitScript(() => sessionStorage.setItem('code-connect.token', 'a11y'))
  await api(page)
}

/** Toda rota nova deve entrar aqui. */
export const screens: Screen[] = [
  {
    name: 'feed (visitante)',
    path: '/',
    prepare: api,
    states: { inicial: (page) => page.getByRole('article').first().waitFor() },
  },
  {
    name: 'feed (logado, filtrado)',
    path: '/?tag=React&sort=popular',
    prepare: loggedIn,
    states: { inicial: (page) => page.getByRole('article').first().waitFor() },
  },
  {
    name: 'post (visitante)',
    path: '/posts/1',
    prepare: api,
    states: { inicial: (page) => page.getByRole('button', { name: 'Ver respostas' }).waitFor() },
  },
  {
    name: 'post (logado)',
    path: '/posts/1',
    prepare: loggedIn,
    states: {
      inicial: (page) => page.getByRole('button', { name: 'Ver respostas' }).waitFor(),
      'respostas e formulário de resposta abertos': async (page) => {
        await page.getByRole('button', { name: 'Ver respostas' }).click()
        await page.getByRole('button', { name: 'Responder' }).first().click()
        await page.getByRole('textbox', { name: 'Responder @ana.souza' }).waitFor()
      },
    },
  },
  {
    name: 'publicar',
    path: '/publicar',
    prepare: loggedIn,
    states: {
      inicial: async () => {},
      'campos obrigatórios vazios': submit('Publicar'),
      'com tags': async (page) => {
        await page.getByLabel('Tags').fill('React')
        await page.getByLabel('Tags').press('Enter')
      },
    },
  },
  {
    name: 'login',
    path: '/login',
    states: {
      inicial: async () => {},
      'campos obrigatórios vazios': submit('Login'),
    },
  },
  {
    name: 'cadastro',
    path: '/cadastro',
    states: {
      inicial: async () => {},
      'campos obrigatórios vazios': submit('Cadastrar'),
      'email inválido': async (page) => {
        await page.getByLabel('Email').fill('invalido')
        await submit('Cadastrar')(page)
      },
    },
  },
]

/** Abre a tela já carregada: o primeiro estado é a espera pelo conteúdo. */
export async function open(page: Page, { path, prepare, states }: Screen) {
  await prepare?.(page)
  await page.goto(path)
  await page.getByRole('heading', { level: 1 }).waitFor()
  await Object.values(states)[0](page)
  await page.evaluate(() => document.fonts.ready)
}
