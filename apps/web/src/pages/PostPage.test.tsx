import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addComment, getPost, listComments, type Comment, type Paginated } from '../api/posts'
import { clearToken, getToken, saveToken } from '../api/session'
import { httpError } from '../test/httpError'
import { aPost } from '../test/post'
import { renderRoute } from '../test/renderRoute'
import { PostPage } from './PostPage'

vi.mock('../api/posts', async (original) => ({
  ...(await original<typeof import('../api/posts')>()),
  getPost: vi.fn(),
  listComments: vi.fn(),
  addComment: vi.fn(),
}))

const comment = (id: string, body: string): Comment => ({
  id,
  body,
  createdAt: '2026-12-22T00:00:00.000Z',
  author: { name: 'Márcia', handle: 'marcia' },
  replies: [],
})
const pageOf = (data: Comment[], page = 1, totalPages = 1): Paginated<Comment> => ({
  data,
  meta: { page, limit: 10, total: data.length, totalPages },
})
const render = () => renderRoute('/posts/:id', <PostPage />, '/posts/1')
const count = () => screen.getByRole('link', { name: /^Comentários/ })

describe('PostPage', () => {
  beforeEach(() => {
    vi.mocked(getPost).mockResolvedValue(aPost({ code: 'const a = 1', commentsCount: 1 }))
    vi.mocked(listComments).mockResolvedValue(pageOf([comment('10', 'muito bom')]))
    vi.mocked(addComment).mockResolvedValue(comment('11', 'novo'))
  })

  afterEach(() => {
    vi.resetAllMocks()
    clearToken()
  })

  it('shows the post, its code and its comments', async () => {
    render()

    expect(await screen.findByRole('heading', { level: 1, name: 'Formulário acessível' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Código' })).toHaveTextContent('const a = 1')
    expect(await screen.findByText('muito bom')).toBeInTheDocument()
    expect(getPost).toHaveBeenCalledWith('1')
  })

  it('leaves the code out when there is none', async () => {
    vi.mocked(getPost).mockResolvedValue(aPost())
    render()

    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByText('Código:')).not.toBeInTheDocument()
  })

  it('asks a visitor to log in to comment', async () => {
    render()

    expect(await screen.findByRole('link', { name: 'Faça login para comentar' })).toHaveAttribute('href', '/login')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Responder' })).not.toBeInTheDocument()
  })

  it('adds a comment and counts it', async () => {
    saveToken('jwt', false)
    render()

    await userEvent.type(await screen.findByRole('textbox', { name: 'Adicionar comentário' }), 'novo')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }))

    expect(addComment).toHaveBeenCalledWith('1', 'novo', undefined)
    expect(await screen.findByText('novo')).toBeInTheDocument()
    expect(count()).toHaveAccessibleName('Comentários 2')
  })

  it('puts a reply under its comment', async () => {
    saveToken('jwt', false)
    render()

    await userEvent.click(await screen.findByRole('button', { name: 'Responder' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Responder @marcia' }), 'novo')
    await userEvent.click(screen.getAllByRole('button', { name: 'Enviar' })[1])

    expect(addComment).toHaveBeenCalledWith('1', 'novo', '10')
    expect(await screen.findByText('novo')).toBeInTheDocument()
    expect(count()).toHaveAccessibleName('Comentários 2')
  })

  it('ends an expired session when commenting', async () => {
    saveToken('old', false)
    vi.mocked(addComment).mockRejectedValue(httpError(401))
    render()

    await userEvent.type(await screen.findByRole('textbox'), 'novo')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }))

    expect(await screen.findByText('rota /login')).toBeInTheDocument()
    expect(getToken()).toBeNull()
  })

  it('loads more comments', async () => {
    vi.mocked(listComments)
      .mockResolvedValueOnce(pageOf([comment('10', 'um')], 1, 2))
      .mockResolvedValueOnce(pageOf([comment('12', 'dois')], 2, 2))
    render()

    await userEvent.click(await screen.findByRole('button', { name: 'Carregar mais comentários' }))

    expect(await screen.findByText('dois')).toBeInTheDocument()
    expect(screen.getByText('um')).toBeInTheDocument()
    expect(listComments).toHaveBeenLastCalledWith('1', 2)
    expect(screen.queryByRole('button', { name: 'Carregar mais comentários' })).not.toBeInTheDocument()
  })

  it('says when the post does not exist', async () => {
    vi.mocked(getPost).mockRejectedValue(httpError(404))
    vi.mocked(listComments).mockRejectedValue(httpError(404))
    render()

    expect(await screen.findByRole('heading', { level: 1, name: 'Post não encontrado.' })).toBeInTheDocument()
  })

  it('stops showing my like when I leave', async () => {
    saveToken('jwt', false)
    vi.mocked(getPost).mockResolvedValue(aPost({ likedByMe: true }))
    render()
    const like = await screen.findByRole('button', { name: /^Curtir/ })
    expect(like).toHaveAttribute('aria-pressed', 'true')

    act(() => clearToken())

    expect(like).toHaveAttribute('aria-pressed', 'false')
  })
})
