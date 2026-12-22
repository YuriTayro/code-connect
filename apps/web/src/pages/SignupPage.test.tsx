import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { logIn, signUp } from '../api/auth'
import { clearToken, getToken } from '../api/session'
import { httpError } from '../test/httpError'
import { renderRoute } from '../test/renderRoute'
import { renderWithRouter } from '../test/renderWithRouter'
import { SignupPage } from './SignupPage'

vi.mock('../api/auth')

async function register() {
  await userEvent.type(screen.getByLabelText('Nome'), 'Ana')
  await userEvent.type(screen.getByLabelText('Email'), 'ana@x.com')
  await userEvent.type(screen.getByLabelText('Senha'), 'segredo123')
  await userEvent.click(screen.getByRole('button', { name: 'Cadastrar' }))
}

describe('SignupPage', () => {
  afterEach(() => {
    vi.resetAllMocks()
    vi.restoreAllMocks()
    clearToken()
  })

  it('signs up, logs in and opens the home page', async () => {
    vi.mocked(logIn).mockResolvedValue('jwt')
    renderRoute('/cadastro', <SignupPage />)

    await register()

    expect(await screen.findByText('rota /')).toBeInTheDocument()
    expect(signUp).toHaveBeenCalledWith({
      name: 'Ana',
      email: 'ana@x.com',
      password: 'segredo123',
    })
    expect(getToken()).toBe('jwt')
  })

  it('tells that the email is already registered', async () => {
    vi.mocked(signUp).mockRejectedValue(httpError(409))
    renderRoute('/cadastro', <SignupPage />)

    await register()

    expect(await screen.findByRole('alert')).toHaveTextContent('Este email já está cadastrado.')
    expect(logIn).not.toHaveBeenCalled()
  })

  it('goes to the login page if the account is created but the login fails', async () => {
    vi.mocked(logIn).mockRejectedValue(httpError(500))
    renderRoute('/cadastro', <SignupPage />)

    await register()

    expect(await screen.findByText('rota /login')).toBeInTheDocument()
  })

  it('composes the sign-up screen', () => {
    renderWithRouter(<SignupPage />)

    expect(screen.getByRole('heading', { level: 1, name: 'Cadastro' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cadastrar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Github' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Gmail' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Faça seu login!' })).toHaveAttribute('href', '/login')
  })

  it('never logs the password', async () => {
    const log = [
      vi.spyOn(console, 'info'),
      vi.spyOn(console, 'log'),
      vi.spyOn(console, 'error'),
    ]
    vi.mocked(signUp).mockRejectedValue(httpError(500))
    renderWithRouter(<SignupPage />)

    await register()
    await screen.findByRole('alert')

    expect(JSON.stringify(log.flatMap((spy) => spy.mock.calls))).not.toContain('segredo123')
  })

  it('uses the WebP banner', () => {
    renderWithRouter(<SignupPage />)

    expect(screen.getByRole('img', { name: /logo Code Connect/ })).toHaveAttribute(
      'src',
      '/banner-cadastro.webp',
    )
  })

  it('has its own page title', () => {
    renderWithRouter(<SignupPage />)

    expect(document.title).toBe('Cadastro | Code Connect')
  })
})
