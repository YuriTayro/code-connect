import { ClipboardIcon } from '../components/atoms/icons/ClipboardIcon'
import { AuthRedirect } from '../components/organisms/AuthRedirect'
import { LoginForm, type LoginCredentials } from '../components/organisms/LoginForm'
import { SocialLogin } from '../components/organisms/SocialLogin'
import { AuthTemplate } from '../components/templates/AuthTemplate'

const providers = [
  { id: 'github', name: 'Github', iconSrc: '/Github.png' },
  { id: 'google', name: 'Gmail', iconSrc: '/Google.png' },
]

const bannerSources = [
  { media: '(max-width: 767px)', srcSet: '/banner-login-mobile.png' },
  { media: '(max-width: 1023px)', srcSet: '/banner-login-tablet.png' },
]

// Provisório: a API ainda não tem autenticação.
function handleLogin({ identifier, remember }: LoginCredentials) {
  console.info('Login enviado', { identifier, remember })
}

function handleSocialLogin(providerId: string) {
  console.info('Login social', providerId)
}

export function LoginPage() {
  return (
    <AuthTemplate
      bannerSrc="/banner-login.png"
      bannerSources={bannerSources}
      narrowForm
      bannerAlt="Pessoa programando em um computador, com o logo Code Connect"
      title="Login"
      subtitle="Boas-vindas! Faça seu login."
      footer={
        <>
          <SocialLogin providers={providers} onSelect={handleSocialLogin} />
          <AuthRedirect
            prompt="Ainda não tem conta?"
            linkLabel="Crie seu cadastro!"
            to="/cadastro"
            icon={<ClipboardIcon />}
          />
        </>
      }
    >
      <LoginForm onSubmit={handleLogin} />
    </AuthTemplate>
  )
}
