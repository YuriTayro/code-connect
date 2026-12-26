import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPost } from '../api/posts'
import { clearToken, getToken, saveToken } from '../api/session'
import { httpError } from '../test/httpError'
import { aPost } from '../test/post'
import { renderRoute } from '../test/renderRoute'
import { PublishPage } from './PublishPage'

vi.mock('../api/posts', async (original) => ({
  ...(await original<typeof import('../api/posts')>()),
  createPost: vi.fn(),
}))

const render = () => renderRoute('/publicar', <PublishPage />)

async function send() {
  await userEvent.type(screen.getByRole('textbox', { name: 'Nome do projeto' }), 'Meu projeto')
  await userEvent.type(screen.getByRole('textbox', { name: 'Descrição' }), 'Um resumo')
  await userEvent.click(screen.getByRole('button', { name: 'Publicar' }))
}

describe('PublishPage', () => {
  afterEach(() => {
    vi.resetAllMocks()
    clearToken()
  })

  it('sends a visitor to the login', () => {
    render()

    expect(screen.getByText('rota /login')).toBeInTheDocument()
  })

  it('publishes and opens the new post', async () => {
    saveToken('jwt', false)
    vi.mocked(createPost).mockResolvedValue(aPost({ id: '42' }))
    render()
    expect(screen.getByRole('heading', { level: 1, name: 'Novo projeto' })).toBeInTheDocument()

    await send()

    expect(createPost).toHaveBeenCalledWith(expect.objectContaining({ title: 'Meu projeto', tags: [] }))
    expect(await screen.findByText('rota /posts/42')).toBeInTheDocument()
  })

  it.each([
    [400, 'Confira os campos e tente novamente.'],
    [413, 'A imagem deve ter no máximo 2 MB.'],
    [415, 'Envie uma imagem PNG, JPG ou WebP.'],
    [500, 'Não foi possível falar com o servidor. Tente novamente.'],
  ])('explains a %i', async (status, message) => {
    saveToken('jwt', false)
    vi.mocked(createPost).mockRejectedValue(httpError(status))
    render()

    await send()

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.getByRole('button', { name: 'Publicar' })).toBeEnabled()
  })

  it('ends an expired session', async () => {
    saveToken('old', false)
    vi.mocked(createPost).mockRejectedValue(httpError(401))
    render()

    await send()

    expect(await screen.findByText('rota /login')).toBeInTheDocument()
    expect(getToken()).toBeNull()
  })

  it('goes back to the feed on discard', async () => {
    saveToken('jwt', false)
    render()

    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }))

    expect(screen.getByText('rota /')).toBeInTheDocument()
  })

  it('keeps the draft when the session expires, and asks to come back', async () => {
    saveToken('old', false)
    vi.mocked(createPost).mockRejectedValue(httpError(401))
    const first = render()

    await userEvent.type(screen.getByRole('textbox', { name: 'Código (opcional)' }), 'const a = 1')
    await userEvent.type(screen.getByRole('textbox', { name: 'Tags' }), 'React{Enter}')
    await send()

    expect(await screen.findByText('volta para /publicar')).toBeInTheDocument()
    first.unmount()
    saveToken('new', false)
    render()

    expect(screen.getByRole('textbox', { name: 'Nome do projeto' })).toHaveValue('Meu projeto')
    expect(screen.getByRole('textbox', { name: 'Descrição' })).toHaveValue('Um resumo')
    expect(screen.getByRole('textbox', { name: 'Código (opcional)' })).toHaveValue('const a = 1')
    expect(screen.getByRole('button', { name: 'Remover React' })).toBeInTheDocument()
    expect(sessionStorage.getItem('code-connect.draft')).toBeNull()
  })
})
