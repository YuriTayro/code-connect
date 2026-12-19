import { useState, type SubmitEvent } from 'react'
import { Button } from '../atoms/Button'
import { ArrowRightIcon } from '../atoms/icons/ArrowRightIcon'
import { CheckboxField } from '../molecules/CheckboxField'
import { FormField } from '../molecules/FormField'

export type SignupData = {
  name: string
  email: string
  password: string
  remember: boolean
}

type TextField = 'name' | 'email' | 'password'
type Errors = Partial<Record<TextField, string>>

type SignupFormProps = {
  onSubmit: (data: SignupData) => void
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function SignupForm({ onSubmit }: SignupFormProps) {
  const [values, setValues] = useState<SignupData>({
    name: '',
    email: '',
    password: '',
    remember: false,
  })
  const [errors, setErrors] = useState<Errors>({})

  function setField(field: TextField, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    const data = { ...values, name: values.name.trim(), email: values.email.trim() }
    const nextErrors: Errors = {}
    if (!data.name) nextErrors.name = 'Informe seu nome.'
    if (!data.email) nextErrors.email = 'Informe seu email.'
    else if (!emailPattern.test(data.email)) nextErrors.email = 'Informe um email válido.'
    if (!data.password) nextErrors.password = 'Informe sua senha.'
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
          label="Nome"
          name="name"
          autoComplete="name"
          placeholder="Nome completo"
          value={values.name}
          error={errors.name}
          onChange={(event) => setField('name', event.target.value)}
        />
        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="Digite seu email"
          value={values.email}
          error={errors.email}
          onChange={(event) => setField('email', event.target.value)}
        />
        <FormField
          label="Senha"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="******"
          value={values.password}
          error={errors.password}
          onChange={(event) => setField('password', event.target.value)}
        />
      </div>

      <div className="mt-2">
        <CheckboxField
          label="Lembrar-me"
          name="remember"
          checked={values.remember}
          onChange={(event) => {
            const { checked } = event.target
            setValues((current) => ({ ...current, remember: checked }))
          }}
        />
      </div>

      <div className="mt-8">
        <Button type="submit" icon={<ArrowRightIcon />}>
          Cadastrar
        </Button>
      </div>
    </form>
  )
}
