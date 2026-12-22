import { isAxiosError } from 'axios'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { errorMessage } from '../api/errorMessage'
import { addComment, getPost, listComments, type Comment, type PostDetail } from '../api/posts'
import { clearToken } from '../api/session'
import { useIsLoggedIn } from '../api/useIsLoggedIn'
import { Button } from '../components/atoms/Button'
import { Heading } from '../components/atoms/Heading'
import { TextLink } from '../components/atoms/TextLink'
import { Toast } from '../components/atoms/Toast'
import { CodeBlock } from '../components/molecules/CodeBlock'
import { CommentForm } from '../components/molecules/CommentForm'
import { CommentThread } from '../components/organisms/CommentThread'
import { PostCard } from '../components/organisms/PostCard'
import { usePostInteractions } from './usePostInteractions'

export function PostPage() {
  const { id = '' } = useParams()
  // Outro post começa do zero.
  return <PostView key={id} id={id} />
}

function PostView({ id }: { id: string }) {
  const navigate = useNavigate()
  const { hash } = useLocation()
  const isLoggedIn = useIsLoggedIn()
  const { toggleLike, share, message } = usePostInteractions()
  const [post, setPost] = useState<PostDetail>()
  const [error, setError] = useState<string>()
  const [comments, setComments] = useState<Comment[]>([])
  const [commentsError, setCommentsError] = useState<string>()
  const [request, setRequest] = useState({ page: 1 })
  const [loaded, setLoaded] = useState({ page: 0, totalPages: 0 })

  useEffect(() => {
    let active = true
    getPost(id)
      .then((found) => {
        if (active) setPost(found)
      })
      .catch((failure: unknown) => {
        if (active) setError(errorMessage(failure, { 404: 'Post não encontrado.' }))
      })
    return () => {
      active = false
    }
  }, [id])

  useEffect(() => {
    let active = true
    listComments(id, request.page)
      .then(({ data, meta }) => {
        if (!active) return
        // Um comentário recém-enviado volta em uma página seguinte: não repete.
        setComments((shown) => {
          const ids = new Set(shown.map((comment) => comment.id))
          return [...shown, ...data.filter((comment) => !ids.has(comment.id))]
        })
        setLoaded({ page: meta.page, totalPages: meta.totalPages })
      })
      .catch((failure: unknown) => {
        if (active) setCommentsError(errorMessage(failure))
      })
    return () => {
      active = false
    }
  }, [id, request])

  const found = post !== undefined
  useEffect(() => {
    if (found && hash === '#comentarios') document.getElementById('comentarios')?.scrollIntoView?.()
  }, [found, hash])

  async function comment(body: string, parentId?: string) {
    try {
      const created = await addComment(id, body, parentId)
      setComments((shown) =>
        parentId
          ? shown.map((root) => (root.id === parentId ? { ...root, replies: [...root.replies, created] } : root))
          : [...shown, created],
      )
      setPost((current) => current && { ...current, commentsCount: current.commentsCount + 1 })
      return true
    } catch (failure) {
      if (isAxiosError(failure) && failure.response?.status === 401) {
        clearToken()
        navigate('/login', { state: { from: `/posts/${id}` } })
      }
      return false
    }
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-6 text-center">
        <title>Post | Code Connect</title>
        <Heading>{error}</Heading>
        <TextLink to="/">Voltar ao feed</TextLink>
      </div>
    )
  }
  if (!post) return <p className="text-center">Carregando…</p>

  return (
    <div className="flex flex-col gap-10">
      <title>{`${post.title} | Code Connect`}</title>
      <PostCard
        // Quem saiu não continua vendo as próprias curtidas.
        post={{ ...post, likedByMe: isLoggedIn && post.likedByMe }}
        size="full"
        onLike={() => toggleLike(post, (next) => setPost((current) => current && { ...current, ...next, commentsCount: current.commentsCount }))}
        onShare={() => share(post)}
      />
      {post.code && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold text-muted">Código:</h2>
          <CodeBlock code={post.code} />
        </section>
      )}
      <section id="comentarios" className="flex flex-col gap-4 rounded-lg bg-field px-4 py-8 text-surface">
        <h2 className="text-xl font-semibold">Comentários</h2>
        {isLoggedIn ? (
          <CommentForm label="Adicionar comentário" onSubmit={(body) => comment(body)} />
        ) : (
          <p className="rounded-lg bg-surface p-4 text-ink">
            <TextLink to="/login">Faça login para comentar</TextLink>
          </p>
        )}
        <CommentThread comments={comments} canReply={isLoggedIn} onReply={(parentId, body) => comment(body, parentId)} />
        {loaded.page > 0 && comments.length === 0 && <p>Ninguém comentou ainda.</p>}
        {commentsError && (
          <p role="alert" className="rounded bg-surface p-2 text-sm text-danger">
            {commentsError}
          </p>
        )}
        {loaded.page < loaded.totalPages && (
          <Button variant="ghost" onClick={() => setRequest({ page: loaded.page + 1 })}>
            Carregar mais comentários
          </Button>
        )}
      </section>
      <Toast message={message} />
    </div>
  )
}
