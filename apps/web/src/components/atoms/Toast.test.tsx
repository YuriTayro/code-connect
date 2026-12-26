import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Toast } from './Toast'

describe('Toast', () => {
  it('keeps the live region in place and fills it', () => {
    const { rerender } = render(<Toast />)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()

    rerender(<Toast message="Link copiado!" />)

    expect(screen.getByRole('status')).toHaveTextContent('Link copiado!')
  })
})
