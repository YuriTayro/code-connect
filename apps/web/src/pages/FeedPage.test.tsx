import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useLocation } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { listPosts, listTags, setLike, type Paginated, type PostSummary } from '../api/posts'
import { clearToken, getToken, saveToken } from '../api/session'
import { httpError } from '../test/httpError'
import { aPost } from '../test/post'
import { renderRoute } from '../test/renderRoute'
import { FeedPage } from './FeedPage'

vi.mock('../api/posts', async (original) => ({
  ...(await original<typeof import('../api/posts')>()),
  listPosts: vi.fn(),
  listTags: vi.fn(),
  setLike: vi.fn(),
}))

function pageOf(data: PostSummary[], page = 1, totalPages = 1): Paginated<PostSummary> {
  return { data, meta: { page, limit: 6, total: data.length, totalPages } }
}

const deferred = <T,>() => {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((ok, fail) => {
    resolve = ok
    reject = fail
  })
  return { promise, resolve, reject }
}

function Where() {
  return <output aria-label="endereço">{useLocation().search}</output>
}

const render = (entry = '/') =>
  renderRoute(
    '/',
    <>
      <FeedPage />
      <Where />
    </>,
    entry,
  )

const address = () => screen.getByLabelText('endereço').textContent
const like = () => screen.findByRole('button', { name: /^Curtir/ })

describe('FeedPage', () => {
  beforeEach(() => {
    vi.mocked(listPosts).mockResolvedValue(pageOf([aPost()]))
    vi.mocked(listTags).mockResolvedValue([
      { name: 'React', count: 2 },
      { name: 'CSS', count: 1 },
    ])
    vi.mocked(setLike).mockResolvedValue()
  })

  afterEach(() => {
    vi.resetAllMocks()
    clearToken()
  })

  it('shows the loading state and then the posts', async () => {
    render()

    expect(screen.getByText('Carregando…')).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Formulário acessível' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Feed' })).toBeInTheDocument()
    expect(listPosts).toHaveBeenCalledWith({ q: '', tags: [], sort: 'recent', page: 1 })
  })

  it('says when nothing was found', async () => {
    vi.mocked(listPosts).mockResolvedValue(pageOf([]))
    render()

    expect(await screen.findByText('Nenhum post encontrado.')).toBeInTheDocument()
  })

  it('reports a server failure', async () => {
    vi.mocked(listPosts).mockRejectedValue(httpError(500))
    render()

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível falar')
  })

  it('searches through the address', async () => {
    render()

    await userEvent.type(screen.getByRole('searchbox'), 'login{Enter}')

    expect(address()).toBe('?q=login')
    await waitFor(() => expect(listPosts).toHaveBeenLastCalledWith({ q: 'login', tags: [], sort: 'recent', page: 1 }))
  })

  it('restores search, tags and tab from the address, and clears them', async () => {
    render('/?q=x&tag=React&sort=popular')

    expect(screen.getByRole('searchbox')).toHaveValue('x')
    expect(screen.getByRole('button', { name: 'Remover React' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Populares' })).toHaveAttribute('aria-pressed', 'true')
    expect(listPosts).toHaveBeenCalledWith({ q: 'x', tags: ['React'], sort: 'popular', page: 1 })

    await userEvent.click(screen.getByRole('button', { name: 'Limpar tudo' }))

    expect(address()).toBe('')
    expect(screen.getByRole('searchbox')).toHaveValue('')
  })

  it('filters by a tag chip and removes it', async () => {
    render()

    await userEvent.click(await screen.findByRole('button', { name: 'CSS' }))
    expect(address()).toBe('?tag=CSS')

    await userEvent.click(screen.getByRole('button', { name: 'Remover CSS' }))
    expect(address()).toBe('')
  })

  it('loads more until the last page', async () => {
    vi.mocked(listPosts)
      .mockResolvedValueOnce(pageOf([aPost()], 1, 2))
      .mockResolvedValueOnce(pageOf([aPost(), aPost({ id: '2', title: 'Segundo' })], 2, 2))
    render()

    await userEvent.click(await screen.findByRole('button', { name: 'Carregar mais' }))

    expect(await screen.findByRole('link', { name: 'Segundo' })).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(2)
    expect(screen.queryByRole('button', { name: 'Carregar mais' })).not.toBeInTheDocument()
  })

  it('tries the same page again after "Carregar mais" fails', async () => {
    vi.mocked(listPosts)
      .mockResolvedValueOnce(pageOf([aPost()], 1, 2))
      .mockRejectedValueOnce(httpError(500))
      .mockResolvedValueOnce(pageOf([aPost({ id: '2', title: 'Segundo' })], 2, 2))
    render()

    await userEvent.click(await screen.findByRole('button', { name: 'Carregar mais' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível falar')
    await userEvent.click(screen.getByRole('button', { name: 'Carregar mais' }))

    expect(await screen.findByRole('link', { name: 'Segundo' })).toBeInTheDocument()
    expect(listPosts).toHaveBeenLastCalledWith({ q: '', tags: [], sort: 'recent', page: 2 })
  })

  it('ignores an old answer that arrives late', async () => {
    const old = deferred<Paginated<PostSummary>>()
    vi.mocked(listPosts)
      .mockReturnValueOnce(old.promise)
      .mockResolvedValueOnce(pageOf([aPost({ title: 'Novo' })]))
    render()

    await userEvent.type(screen.getByRole('searchbox'), 'novo{Enter}')
    await screen.findByRole('link', { name: 'Novo' })
    await act(async () => old.resolve(pageOf([aPost({ title: 'Antigo' })])))

    expect(screen.queryByRole('link', { name: 'Antigo' })).not.toBeInTheDocument()
  })

  it('sends a visitor who likes to the login page', async () => {
    render()

    await userEvent.click(await like())

    expect(screen.getByText('rota /login')).toBeInTheDocument()
    expect(setLike).not.toHaveBeenCalled()
  })

  it('counts a like at once and sends it once', async () => {
    saveToken('jwt', false)
    const pending = deferred<void>()
    vi.mocked(setLike).mockReturnValue(pending.promise)
    render()

    await userEvent.click(await like())
    await userEvent.click(await like())

    expect(setLike).toHaveBeenCalledOnce()
    expect(setLike).toHaveBeenCalledWith('1', true)
    expect(await like()).toHaveAccessibleName('Curtir 4')
    await act(async () => pending.resolve())
  })

  it('undoes a like that fails', async () => {
    saveToken('jwt', false)
    vi.mocked(setLike).mockRejectedValue(httpError(500))
    render()

    await userEvent.click(await like())

    expect(await screen.findByText('Não foi possível curtir. Tente novamente.')).toBeInTheDocument()
    expect(await like()).toHaveAccessibleName('Curtir 3')
    expect(await like()).toHaveAttribute('aria-pressed', 'false')
  })

  it('ends an expired session when liking', async () => {
    saveToken('old', false)
    vi.mocked(setLike).mockRejectedValue(httpError(401))
    render()

    await userEvent.click(await like())

    expect(await screen.findByText('rota /login')).toBeInTheDocument()
    expect(getToken()).toBeNull()
  })

  it('copies the link of a shared post', async () => {
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText')
    render()

    await user.click(await screen.findByRole('button', { name: 'Compartilhar' }))

    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/posts/1`)
    expect(await screen.findByText('Link copiado!')).toBeInTheDocument()
  })

  it('stops showing my likes when I leave', async () => {
    saveToken('jwt', false)
    vi.mocked(listPosts).mockResolvedValue(pageOf([aPost({ likedByMe: true })]))
    render()
    expect(await like()).toHaveAttribute('aria-pressed', 'true')

    act(() => clearToken())

    expect(await like()).toHaveAttribute('aria-pressed', 'false')
  })
})
