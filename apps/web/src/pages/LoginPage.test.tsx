import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { logIn } from '../api/auth'
import { clearToken, getToken } from '../api/session'
import { CurrentPath } from '../test/CurrentPath'
import { httpError } from '../test/httpError'
import { renderRoute } from '../test/renderRoute'
import { renderWithRouter } from '../test/renderWithRouter'
import { LoginPage } from './LoginPage'

vi.mock('../api/auth')

async function logInAs(email: string, password: string) {
  await userEvent.type(screen.getByLabelText('Email'), email)
  await userEvent.type(screen.getByLabelText('Senha'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Login' }))
}

describe('LoginPage', () => {
  afterEach(() => {
    vi.resetAllMocks()
    clearToken()
  })

  it('saves the token and opens the home page', async () => {
    vi.mocked(logIn).mockResolvedValue('jwt')
    renderRoute('/login', <LoginPage />)

    await logInAs('ana@x.com', 'segredo123')

    expect(await screen.findByText('rota /')).toBeInTheDocument()
    expect(logIn).toHaveBeenCalledWith({ email: 'ana@x.com', password: 'segredo123' })
    expect(getToken()).toBe('jwt')
  })

  it.each([
    [401, 'Email ou senha incorretos.'],
    [500, 'Não foi possível falar com o servidor. Tente novamente.'],
  ])('explains a %i answer and allows another try', async (status, message) => {
    vi.mocked(logIn).mockRejectedValue(httpError(status))
    renderRoute('/login', <LoginPage />)

    await logInAs('ana@x.com', 'errada123')

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.getByRole('button', { name: 'Login' })).toBeEnabled()
    expect(getToken()).toBeNull()
  })

  it('composes the login screen', () => {
    renderWithRouter(<LoginPage />)

    expect(screen.getByRole('heading', { level: 1, name: 'Login' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Login' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Github' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Gmail' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Crie seu cadastro!' })).toHaveAttribute(
      'href',
      '/cadastro',
    )
  })

  it('uses the WebP banner', () => {
    renderWithRouter(<LoginPage />)

    expect(screen.getByRole('img', { name: /logo Code Connect/ })).toHaveAttribute(
      'src',
      '/banner-login.webp',
    )
  })

  it('has its own page title', () => {
    renderWithRouter(<LoginPage />)

    expect(document.title).toBe('Login | Code Connect')
  })

  it('goes back to the page that asked for the login', async () => {
    vi.mocked(logIn).mockResolvedValue('jwt')
    render(
      <MemoryRouter initialEntries={[{ pathname: '/login', state: { from: '/publicar' } }]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<CurrentPath />} />
        </Routes>
      </MemoryRouter>,
    )

    await logInAs('ana@x.com', 'segredo123')

    expect(await screen.findByText('rota /publicar')).toBeInTheDocument()
  })
})
