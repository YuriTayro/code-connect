import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Label } from './Label'

describe('Label', () => {
  it('names the control it points to', () => {
    render(
      <>
        <Label htmlFor="senha">Senha</Label>
        <input id="senha" />
      </>,
    )

    expect(screen.getByRole('textbox', { name: 'Senha' })).toBeInTheDocument()
  })
})
