import { isAxiosError } from 'axios'
import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { errorMessage } from '../api/errorMessage'
import { createPost, type NewPost } from '../api/posts'
import { clearToken } from '../api/session'
import { useIsLoggedIn } from '../api/useIsLoggedIn'
import { PublishForm } from '../components/organisms/PublishForm'

// O token dura 15 minutos: o texto não pode se perder junto com a sessão.
const DRAFT = 'code-connect.draft'

function readDraft(): Omit<NewPost, 'thumbnail'> | undefined {
  const saved = sessionStorage.getItem(DRAFT)
  return saved ? JSON.parse(saved) : undefined
}

export function PublishPage() {
  const navigate = useNavigate()
  const isLoggedIn = useIsLoggedIn()
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState(false)
  const [draft] = useState(readDraft)
  // Quem saiu da tela durante o envio não é puxado de volta.
  const active = useRef(true)

  useEffect(() => {
    active.current = true
    return () => {
      active.current = false
    }
  }, [])

  // Só depois de entrar de novo o rascunho foi para a tela e pode sair do navegador.
  useEffect(() => {
    if (isLoggedIn) sessionStorage.removeItem(DRAFT)
  }, [isLoggedIn])

  if (!isLoggedIn) return <Navigate to="/login" replace state={{ from: '/publicar' }} />

  async function publish(input: NewPost) {
    setPending(true)
    setError(undefined)
    try {
      const { id } = await createPost(input)
      if (active.current) navigate(`/posts/${id}`)
    } catch (failure) {
      // Sem token, a própria tela leva ao login.
      if (isAxiosError(failure) && failure.response?.status === 401) {
        // A imagem não cabe no rascunho; é escolhida de novo.
        sessionStorage.setItem(DRAFT, JSON.stringify({ ...input, thumbnail: undefined }))
        return clearToken()
      }
      setError(
        errorMessage(failure, {
          400: 'Confira os campos e tente novamente.',
          413: 'A imagem deve ter no máximo 2 MB.',
          415: 'Envie uma imagem PNG, JPG ou WebP.',
        }),
      )
      setPending(false)
    }
  }

  return (
    <>
      <title>Publicar | Code Connect</title>
      <PublishForm initial={draft} onSubmit={publish} onDiscard={() => navigate('/')} error={error} pending={pending} />
    </>
  )
}
