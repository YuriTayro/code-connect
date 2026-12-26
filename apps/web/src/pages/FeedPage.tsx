import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { errorMessage } from '../api/errorMessage'
import { listPosts, listTags, type PostSummary, type Sort, type TagCount } from '../api/posts'
import { useIsLoggedIn } from '../api/useIsLoggedIn'
import { Button } from '../components/atoms/Button'
import { Tag } from '../components/atoms/Tag'
import { Toast } from '../components/atoms/Toast'
import { SearchBar } from '../components/molecules/SearchBar'
import { Tabs } from '../components/molecules/Tabs'
import { PostCard } from '../components/organisms/PostCard'
import { usePostInteractions } from './usePostInteractions'

const sorts: { value: Sort; label: string }[] = [
  { value: 'recent', label: 'Recentes' },
  { value: 'popular', label: 'Populares' },
]

type Filters = { q: string; tags: string[]; sort: Sort }

/** A busca, as tags e a aba ficam no endereço: dá para voltar e compartilhar. */
export function FeedPage() {
  const [params, setParams] = useSearchParams()
  const filters: Filters = {
    q: params.get('q') ?? '',
    tags: params.getAll('tag'),
    sort: params.get('sort') === 'popular' ? 'popular' : 'recent',
  }
  const [popularTags, setPopularTags] = useState<TagCount[]>([])

  useEffect(() => {
    let active = true
    // Sem as sugestões o feed continua funcionando.
    listTags()
      .then((tags) => {
        if (active) setPopularTags(tags)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  function apply(next: Partial<Filters>) {
    const { q, tags, sort } = { ...filters, ...next }
    const search = new URLSearchParams()
    if (q) search.set('q', q)
    for (const tag of tags) search.append('tag', tag)
    if (sort !== 'recent') search.set('sort', sort)
    setParams(search)
  }

  const suggestions = popularTags.filter(({ name }) => !filters.tags.includes(name))

  return (
    <div className="flex flex-col gap-14">
      <title>Feed | Code Connect</title>
      <h1 className="sr-only">Feed</h1>
      <div className="flex flex-col gap-4">
        <SearchBar key={filters.q} initialValue={filters.q} onSearch={(q) => apply({ q })} />
        <div className="flex flex-wrap items-center gap-3 md:gap-6">
          {filters.tags.map((tag) => (
            <Tag key={tag} selected onRemove={() => apply({ tags: filters.tags.filter((other) => other !== tag) })}>
              {tag}
            </Tag>
          ))}
          {suggestions.map(({ name }) => (
            <Tag key={name} onClick={() => apply({ tags: [...filters.tags, name] })}>
              {name}
            </Tag>
          ))}
          <button
            type="button"
            onClick={() => setParams({})}
            className="ml-auto cursor-pointer rounded text-base text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-primary"
          >
            Limpar tudo
          </button>
        </div>
      </div>
      <div className="flex flex-col gap-8">
        <Tabs label="Ordenar posts" options={sorts} value={filters.sort} onChange={(sort) => apply({ sort })} />
        {/* Filtros novos remontam a lista: respostas antigas se perdem com ela. */}
        <Results key={params.toString()} {...filters} />
      </div>
    </div>
  )
}

function Results({ q, tags, sort }: Filters) {
  const { toggleLike, share, message } = usePostInteractions()
  const isLoggedIn = useIsLoggedIn()
  const [posts, setPosts] = useState<PostSummary[]>()
  // Cada pedido é um objeto novo: repetir a mesma página depois de uma falha também dispara.
  const [request, setRequest] = useState({ page: 1 })
  const [loaded, setLoaded] = useState({ page: 0, totalPages: 0 })
  const [error, setError] = useState<string>()
  const [loading, setLoading] = useState(true)
  // Os filtros não mudam enquanto este componente vive.
  const [query] = useState({ q, tags, sort })

  useEffect(() => {
    let active = true
    listPosts({ ...query, page: request.page })
      .then(({ data, meta }) => {
        if (!active) return
        setPosts((shown = []) => {
          const ids = new Set(shown.map((post) => post.id))
          return [...shown, ...data.filter((post) => !ids.has(post.id))]
        })
        setLoaded({ page: meta.page, totalPages: meta.totalPages })
        setLoading(false)
      })
      .catch((failure: unknown) => {
        if (!active) return
        setError(errorMessage(failure))
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [query, request])

  const replace = (next: PostSummary) =>
    setPosts((shown) => shown?.map((post) => (post.id === next.id ? next : post)))

  function loadMore() {
    setLoading(true)
    setError(undefined)
    setRequest({ page: loaded.page + 1 })
  }

  return (
    <>
      {posts && posts.length > 0 && (
        <ul className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {posts.map((post) => (
            <li key={post.id} className="min-w-0">
              <PostCard
                // Quem saiu não continua vendo as próprias curtidas.
                post={{ ...post, likedByMe: isLoggedIn && post.likedByMe }}
                onLike={() => toggleLike(post, replace)} onShare={() => share(post)} />
            </li>
          ))}
        </ul>
      )}
      {posts?.length === 0 && <p className="text-center">Nenhum post encontrado.</p>}
      {loading && <p className="text-center">Carregando…</p>}
      {error && (
        <p role="alert" className="text-center text-sm text-danger">
          {error}
        </p>
      )}
      {!loading && loaded.page < loaded.totalPages && (
        <div className="mx-auto w-full max-w-60">
          <Button variant="outline" onClick={loadMore}>
            Carregar mais
          </Button>
        </div>
      )}
      <Toast message={message} />
    </>
  )
}
