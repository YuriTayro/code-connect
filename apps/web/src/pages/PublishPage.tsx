import { isAxiosError } from 'axios'
import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { errorMessage } from '../api/errorMessage'
import { createPost, type NewPost } from '../api/posts'
import { clearToken } from '../api/session'
import { useIsLoggedIn } from '../api/useIsLoggedIn'
import { PublishForm } from '../components/organisms/PublishForm'

export function PublishPage() {
  const navigate = useNavigate()
  const isLoggedIn = useIsLoggedIn()
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState(false)
  // Quem saiu da tela durante o envio não é puxado de volta.
  const active = useRef(true)

  useEffect(() => {
    active.current = true
    return () => {
      active.current = false
    }
  }, [])

  if (!isLoggedIn) return <Navigate to="/login" replace />

  async function publish(input: NewPost) {
    setPending(true)
    setError(undefined)
    try {
      const { id } = await createPost(input)
      if (active.current) navigate(`/posts/${id}`)
    } catch (failure) {
      // Sem token, a própria tela leva ao login.
      if (isAxiosError(failure) && failure.response?.status === 401) return clearToken()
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
      <PublishForm onSubmit={publish} onDiscard={() => navigate('/')} error={error} pending={pending} />
    </>
  )
}
