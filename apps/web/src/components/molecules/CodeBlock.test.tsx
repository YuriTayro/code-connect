import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CodeBlock } from './CodeBlock'

describe('CodeBlock', () => {
  it('shows code as text in a keyboard-scrollable region', () => {
    const { container } = render(<CodeBlock code={'<img onerror=x>\n  a()'} />)

    const region = screen.getByRole('region', { name: 'Código' })
    expect(region).toHaveTextContent('<img onerror=x>')
    expect(region).toHaveAttribute('tabindex', '0')
    expect(container.querySelector('img')).toBeNull()
  })
})
