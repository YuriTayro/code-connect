import { useState, type SubmitEvent } from 'react'
import { Button } from '../atoms/Button'
import { ArrowRightIcon } from '../atoms/icons/ArrowRightIcon'
import { TextLink } from '../atoms/TextLink'
import { CheckboxField } from '../molecules/CheckboxField'
import { FormField } from '../molecules/FormField'

export type LoginCredentials = {
  identifier: string
  password: string
  remember: boolean
}

type Errors = Partial<Record<'identifier' | 'password', string>>

type LoginFormProps = {
  onSubmit: (credentials: LoginCredentials) => void
}

export function LoginForm({ onSubmit }: LoginFormProps) {
  const [values, setValues] = useState<LoginCredentials>({
    identifier: '',
    password: '',
    remember: false,
  })
  const [errors, setErrors] = useState<Errors>({})

  function setField(field: 'identifier' | 'password', value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors: Errors = {}
    if (!values.identifier.trim()) nextErrors.identifier = 'Informe seu email ou usuário.'
    if (!values.password) nextErrors.password = 'Informe sua senha.'
    setErrors(nextErrors)

    const [firstInvalid] = Object.keys(nextErrors)
    if (firstInvalid) {
      event.currentTarget.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }

    onSubmit(values)
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col">
      <div className="flex flex-col gap-4">
        <FormField
          label="Email ou usuário"
          name="identifier"
          autoComplete="username"
          placeholder="usuario123"
          value={values.identifier}
          error={errors.identifier}
          onChange={(event) => setField('identifier', event.target.value)}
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

      <div className="mt-2 flex items-center justify-between gap-2">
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

      <div className="mt-8">
        <Button type="submit" icon={<ArrowRightIcon />}>
          Login
        </Button>
      </div>
    </form>
  )
}
