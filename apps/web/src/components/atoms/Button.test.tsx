import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'

describe('Button', () => {
  it('renders its label and handles clicks', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Login</Button>)

    await userEvent.click(screen.getByRole('button', { name: 'Login' }))

    expect(onClick).toHaveBeenCalledOnce()
  })

  it('has an outline variant with an icon', () => {
    render(
      <Button variant="outline" icon={<span data-testid="icon" />}>
        Descartar
      </Button>,
    )

    expect(screen.getByRole('button', { name: 'Descartar' })).toContainElement(screen.getByTestId('icon'))
  })
})
