import { useState } from 'react'
import { useNavigate } from 'react-router'
import { logIn, signUp } from '../api/auth'
import { errorMessage } from '../api/errorMessage'
import { saveToken } from '../api/session'
import { LoginIcon } from '../components/atoms/icons/LoginIcon'
import { AuthRedirect } from '../components/organisms/AuthRedirect'
import { SignupForm, type SignupData } from '../components/organisms/SignupForm'
import { SocialLogin } from '../components/organisms/SocialLogin'
import { AuthTemplate } from '../components/templates/AuthTemplate'
import { socialProviders } from './socialProviders'

const bannerSources = [
  { media: '(max-width: 767px)', srcSet: '/banner-cadastro-mobile.webp', width: 296, height: 360 },
  { media: '(max-width: 1023px)', srcSet: '/banner-cadastro-tablet.webp', width: 481, height: 415 },
]

function handleSocialLogin(providerId: string) {
  console.info('Login social', providerId)
}

export function SignupPage() {
  const navigate = useNavigate()
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState(false)

  async function handleSignup({ name, email, password, remember }: SignupData) {
    setError(undefined)
    setPending(true)
    try {
      await signUp({ name, email, password })
    } catch (failure) {
      setError(
        errorMessage(failure, {
          400: 'Confira os dados informados.',
          409: 'Este email já está cadastrado.',
        }),
      )
      setPending(false)
      return
    }

    try {
      saveToken(await logIn({ email, password }), remember)
      navigate('/')
    } catch {
      // A conta já existe: repetir o cadastro daria 409.
      navigate('/login')
    }
  }

  return (
    <>
      <title>Cadastro | Code Connect</title>
      <AuthTemplate
        bannerSrc="/banner-cadastro.webp"
        bannerSize={{ width: 407, height: 683 }}
        bannerSources={bannerSources}
        bannerAlt="Pessoa usando um notebook, com o logo Code Connect"
        title="Cadastro"
        subtitle="Olá! Preencha seus dados."
        footer={
          <>
            <SocialLogin providers={socialProviders} onSelect={handleSocialLogin} />
            <AuthRedirect
              layout="inline"
              prompt="Já tem conta?"
              linkLabel="Faça seu login!"
              to="/login"
              icon={<LoginIcon />}
            />
          </>
        }
      >
        <SignupForm onSubmit={handleSignup} error={error} pending={pending} />
      </AuthTemplate>
    </>
  )
}
