import { useState, type SubmitEvent } from 'react'
import { Button } from '../atoms/Button'
import { ArrowRightIcon } from '../atoms/icons/ArrowRightIcon'
import { TextLink } from '../atoms/TextLink'
import { CheckboxField } from '../molecules/CheckboxField'
import { FormField } from '../molecules/FormField'
import { emailPattern } from './emailPattern'

export type LoginCredentials = {
  email: string
  password: string
  remember: boolean
}

type Errors = Partial<Record<'email' | 'password', string>>

type LoginFormProps = {
  onSubmit: (credentials: LoginCredentials) => void
  error?: string
  pending?: boolean
}

export function LoginForm({ onSubmit, error, pending }: LoginFormProps) {
  const [values, setValues] = useState<LoginCredentials>({
    email: '',
    password: '',
    remember: false,
  })
  const [errors, setErrors] = useState<Errors>({})

  function setField(field: 'email' | 'password', value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    const data = { ...values, email: values.email.trim() }
    const nextErrors: Errors = {}
    if (!data.email) nextErrors.email = 'Informe seu email.'
    else if (!emailPattern.test(data.email)) nextErrors.email = 'Informe um email válido.'
    if (!values.password) nextErrors.password = 'Informe sua senha.'
    setErrors(nextErrors)

    const [firstInvalid] = Object.keys(nextErrors)
    if (firstInvalid) {
      event.currentTarget.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }

    onSubmit(data)
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col">
      <div className="flex flex-col gap-4">
        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="username"
          placeholder="Digite seu email"
          value={values.email}
          error={errors.email}
          onChange={(event) => setField('email', event.target.value)}
        />
        <FormField
          label="Senha"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="******"
          value={values.password}
          error={errors.password}
          onChange={(event) => setField('password', event.target.value)}
        />
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <CheckboxField
          label="Lembrar-me"
          name="remember"
          checked={values.remember}
          onChange={(event) => {
            const { checked } = event.target
            setValues((current) => ({ ...current, remember: checked }))
          }}
        />
        <TextLink to="/recuperar-senha">Esqueci a senha</TextLink>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-8">
        <Button type="submit" disabled={pending} icon={<ArrowRightIcon />}>
          Login
        </Button>
      </div>
    </form>
  )
}
