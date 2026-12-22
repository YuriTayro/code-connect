import type { Page } from '@playwright/test'

type Screen = {
  path: string
  submitLabel: string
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

/** Toda rota nova deve entrar aqui. */
export const screens: Screen[] = [
  {
    path: '/',
    submitLabel: 'Sair',
    states: { inicial: async () => {} },
    async prepare(page) {
      await page.addInitScript(() => sessionStorage.setItem('code-connect.token', 'a11y'))
      await page.route('**/api/users/me', (route) =>
        route.fulfill({ json: { name: 'Ana Souza', email: 'ana@example.com' } }),
      )
    },
  },
  {
    path: '/login',
    submitLabel: 'Login',
    states: {
      inicial: async () => {},
      'campos obrigatórios vazios': submit('Login'),
    },
  },
  {
    path: '/cadastro',
    submitLabel: 'Cadastrar',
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

export async function open(page: Page, path: string) {
  await screens.find((screen) => screen.path === path)?.prepare?.(page)
  await page.goto(path)
  await page.getByRole('heading', { level: 1 }).waitFor()
  await page.evaluate(() => document.fonts.ready)
}
