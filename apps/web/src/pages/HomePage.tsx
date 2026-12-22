import { isAxiosError } from 'axios'
import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { getCurrentUser, type User } from '../api/auth'
import { errorMessage } from '../api/errorMessage'
import { clearToken, getToken } from '../api/session'
import { Button } from '../components/atoms/Button'
import { Heading } from '../components/atoms/Heading'
import { Text } from '../components/atoms/Text'

export function HomePage() {
  const navigate = useNavigate()
  const token = getToken()
  const [user, setUser] = useState<User>()
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (!token) return
    let active = true

    getCurrentUser()
      .then((current) => {
        if (active) setUser(current)
      })
      .catch((failure: unknown) => {
        if (!active) return
        if (isAxiosError(failure) && failure.response?.status === 401) {
          clearToken()
          navigate('/login', { replace: true })
          return
        }
        setError(errorMessage(failure))
      })

    return () => {
      active = false
    }
  }, [token, navigate])

  if (!token) return <Navigate to="/login" replace />

  function handleLogout() {
    clearToken()
    navigate('/login')
  }

  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <div className="flex w-full max-w-102 flex-col items-center gap-6 rounded-2xl bg-surface px-4 py-8 text-center">
        {user && (
          <>
            <Heading>Olá, {user.name}!</Heading>
            <Text size="lg">{user.email}</Text>
          </>
        )}
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        {!user && !error && <Text>Carregando…</Text>}
        <Button onClick={handleLogout}>Sair</Button>
      </div>
    </main>
  )
}
