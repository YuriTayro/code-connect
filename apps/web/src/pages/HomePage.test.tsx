import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getCurrentUser } from '../api/auth'
import { clearToken, getToken, saveToken } from '../api/session'
import { httpError } from '../test/httpError'
import { renderRoute } from '../test/renderRoute'
import { HomePage } from './HomePage'

vi.mock('../api/auth')

const ana = { id: '1', name: 'Ana', email: 'ana@x.com', createdAt: '2026-12-22T00:00:00.000Z' }

describe('HomePage', () => {
  afterEach(() => {
    vi.resetAllMocks()
    clearToken()
  })

  it('greets the logged-in user', async () => {
    saveToken('jwt', false)
    vi.mocked(getCurrentUser).mockResolvedValue(ana)
    renderRoute('/', <HomePage />)

    expect(await screen.findByRole('heading', { level: 1, name: 'Olá, Ana!' })).toBeInTheDocument()
    expect(screen.getByText('ana@x.com')).toBeInTheDocument()
  })

  it('sends a visitor without a token to the login page', () => {
    renderRoute('/', <HomePage />)

    expect(screen.getByText('rota /login')).toBeInTheDocument()
    expect(getCurrentUser).not.toHaveBeenCalled()
  })

  it('drops an expired token and goes back to the login page', async () => {
    saveToken('old', true)
    vi.mocked(getCurrentUser).mockRejectedValue(httpError(401))
    renderRoute('/', <HomePage />)

    expect(await screen.findByText('rota /login')).toBeInTheDocument()
    expect(getToken()).toBeNull()
  })

  it('keeps the session when the server fails', async () => {
    saveToken('jwt', true)
    vi.mocked(getCurrentUser).mockRejectedValue(httpError(500))
    renderRoute('/', <HomePage />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível falar')
    expect(getToken()).toBe('jwt')
  })

  it('logs out', async () => {
    saveToken('jwt', true)
    vi.mocked(getCurrentUser).mockResolvedValue(ana)
    renderRoute('/', <HomePage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Sair' }))

    expect(screen.getByText('rota /login')).toBeInTheDocument()
    expect(getToken()).toBeNull()
  })
})
