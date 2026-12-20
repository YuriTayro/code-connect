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

// Provisório: a API ainda não tem autenticação.
function handleSignup({ name, email, remember }: SignupData) {
  console.info('Cadastro enviado', { name, email, remember })
}

function handleSocialLogin(providerId: string) {
  console.info('Login social', providerId)
}

export function SignupPage() {
  return (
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
      <SignupForm onSubmit={handleSignup} />
    </AuthTemplate>
  )
}
