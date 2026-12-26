import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { FormField } from './FormField'

describe('FormField', () => {
  it('labels its input', async () => {
    render(<FormField label="Senha" type="password" />)

    await userEvent.type(screen.getByLabelText('Senha'), 'abc')

    expect(screen.getByLabelText('Senha')).toHaveValue('abc')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('can be a multiline field', () => {
    render(<FormField label="Descrição" multiline error="Informe a descrição" />)

    const field = screen.getByLabelText('Descrição')
    expect(field.tagName).toBe('TEXTAREA')
    expect(field).toBeInvalid()
  })

  it('announces its error and ties it to the input', () => {
    render(<FormField label="Email" error="Informe o email" />)

    expect(screen.getByRole('alert')).toHaveTextContent('Informe o email')
    expect(screen.getByLabelText('Email')).toBeInvalid()
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Informe o email')
  })
})
