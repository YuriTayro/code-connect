import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Input } from './Input'

describe('Input', () => {
  it('accepts typed text', async () => {
    render(<Input aria-label="Nome" />)

    await userEvent.type(screen.getByRole('textbox', { name: 'Nome' }), 'ana')

    expect(screen.getByRole('textbox', { name: 'Nome' })).toHaveValue('ana')
  })
})
