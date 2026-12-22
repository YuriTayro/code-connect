import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SignupForm } from './SignupForm'

async function submit() {
  await userEvent.click(screen.getByRole('button', { name: 'Cadastrar' }))
}

describe('SignupForm', () => {
  it('shows errors and focuses the first field when everything is empty', async () => {
    const onSubmit = vi.fn()
    render(<SignupForm onSubmit={onSubmit} />)

    await submit()

    expect(screen.getByText('Informe seu nome.')).toBeInTheDocument()
    expect(screen.getByText('Informe seu email.')).toBeInTheDocument()
    expect(screen.getByText('Informe sua senha.')).toBeInTheDocument()
    expect(screen.getByLabelText('Nome')).toHaveFocus()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('rejects a name with only spaces', async () => {
    render(<SignupForm onSubmit={vi.fn()} />)

    await userEvent.type(screen.getByLabelText('Nome'), '   ')
    await submit()

    expect(screen.getByText('Informe seu nome.')).toBeInTheDocument()
  })

  it.each(['ana', 'ana@', 'ana@x'])('rejects the invalid email %s', async (email) => {
    const onSubmit = vi.fn()
    render(<SignupForm onSubmit={onSubmit} />)

    await userEvent.type(screen.getByLabelText('Email'), email)
    await submit()

    expect(screen.getByText('Informe um email válido.')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('rejects a password shorter than 8 characters', async () => {
    const onSubmit = vi.fn()
    render(<SignupForm onSubmit={onSubmit} />)

    await userEvent.type(screen.getByLabelText('Senha'), '1234567')
    await submit()

    expect(screen.getByText('A senha precisa de pelo menos 8 caracteres.')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows the server error and blocks a second submit while pending', () => {
    render(<SignupForm onSubmit={vi.fn()} error="Falhou." pending />)

    expect(screen.getByRole('alert')).toHaveTextContent('Falhou.')
    expect(screen.getByRole('button', { name: 'Cadastrar' })).toBeDisabled()
  })

  it('submits the typed data without surrounding spaces', async () => {
    const onSubmit = vi.fn()
    render(<SignupForm onSubmit={onSubmit} />)

    await userEvent.type(screen.getByLabelText('Nome'), ' Ana ')
    await userEvent.type(screen.getByLabelText('Email'), '  ana@x.com  ')
    await userEvent.type(screen.getByLabelText('Senha'), 'segredo123')
    await userEvent.click(screen.getByRole('checkbox', { name: 'Lembrar-me' }))
    await submit()

    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Ana',
      email: 'ana@x.com',
      password: 'segredo123',
      remember: true,
    })
  })
})
