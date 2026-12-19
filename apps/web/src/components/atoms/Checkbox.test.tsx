import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Checkbox } from './Checkbox'

describe('Checkbox', () => {
  it('toggles when clicked', async () => {
    render(<Checkbox aria-label="Aceito" />)

    await userEvent.click(screen.getByRole('checkbox', { name: 'Aceito' }))

    expect(screen.getByRole('checkbox', { name: 'Aceito' })).toBeChecked()
  })
})
