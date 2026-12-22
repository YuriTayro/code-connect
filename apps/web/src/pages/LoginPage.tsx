import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { logIn } from '../api/auth'
import { errorMessage } from '../api/errorMessage'
import { saveToken } from '../api/session'
import { ClipboardIcon } from '../components/atoms/icons/ClipboardIcon'
import { AuthRedirect } from '../components/organisms/AuthRedirect'
import { LoginForm, type LoginCredentials } from '../components/organisms/LoginForm'
import { SocialLogin } from '../components/organisms/SocialLogin'
import { AuthTemplate } from '../components/templates/AuthTemplate'
import { socialProviders } from './socialProviders'

const bannerSources = [
  { media: '(max-width: 767px)', srcSet: '/banner-login-mobile.webp', width: 296, height: 360 },
  { media: '(max-width: 1023px)', srcSet: '/banner-login-tablet.webp', width: 528, height: 415 },
]

function handleSocialLogin(providerId: string) {
  console.info('Login social', providerId)
}

export function LoginPage() {
  const navigate = useNavigate()
  // Quem foi mandado para cá volta para onde estava.
  const from: string = useLocation().state?.from ?? '/'
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState(false)

  async function handleLogin({ email, password, remember }: LoginCredentials) {
    setError(undefined)
    setPending(true)
    try {
      saveToken(await logIn({ email, password }), remember)
      navigate(from)
    } catch (failure) {
      setError(errorMessage(failure, { 401: 'Email ou senha incorretos.' }))
      setPending(false)
    }
  }

  return (
    <>
      <title>Login | Code Connect</title>
      <AuthTemplate
        bannerSrc="/banner-login.webp"
        bannerSize={{ width: 407, height: 636 }}
        bannerSources={bannerSources}
        narrowForm
        bannerAlt="Pessoa programando em um computador, com o logo Code Connect"
        title="Login"
        subtitle="Boas-vindas! Faça seu login."
        footer={
          <>
            <SocialLogin providers={socialProviders} onSelect={handleSocialLogin} />
            <AuthRedirect
              prompt="Ainda não tem conta?"
              linkLabel="Crie seu cadastro!"
              to="/cadastro"
              icon={<ClipboardIcon />}
            />
          </>
        }
      >
        <LoginForm onSubmit={handleLogin} error={error} pending={pending} />
      </AuthTemplate>
    </>
  )
}
