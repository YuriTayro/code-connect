import { isAxiosError } from 'axios'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { setLike, type PostSummary } from '../api/posts'
import { clearToken, getToken } from '../api/session'

/** Curtir e compartilhar, iguais no feed e na página do post. */
export function usePostInteractions() {
  const navigate = useNavigate()
  const pending = useRef(new Set<string>())
  const [message, setMessage] = useState<string>()

  async function toggleLike<Post extends PostSummary>(post: Post, apply: (next: Post) => void) {
    if (!getToken()) {
      navigate('/login')
      return
    }
    // Um segundo clique antes da resposta desencontraria a contagem.
    if (pending.current.has(post.id)) return
    pending.current.add(post.id)
    setMessage(undefined)
    const liked = !post.likedByMe
    apply({ ...post, likedByMe: liked, likesCount: post.likesCount + (liked ? 1 : -1) })
    try {
      await setLike(post.id, liked)
    } catch (failure) {
      apply(post)
      if (isAxiosError(failure) && failure.response?.status === 401) {
        clearToken()
        navigate('/login')
      } else {
        setMessage('Não foi possível curtir. Tente novamente.')
      }
    } finally {
      pending.current.delete(post.id)
    }
  }

  async function share(post: PostSummary) {
    const url = new URL(`/posts/${post.id}`, window.location.origin).href
    try {
      await navigator.clipboard.writeText(url)
      setMessage('Link copiado!')
    } catch {
      // Sem HTTPS o navegador não dá acesso à área de transferência.
      setMessage(`Copie o link: ${url}`)
    }
  }

  return { toggleLike, share, message }
}
