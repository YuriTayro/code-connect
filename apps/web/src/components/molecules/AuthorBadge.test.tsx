import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AuthorBadge } from './AuthorBadge'

describe('AuthorBadge', () => {
  it('shows the handle', () => {
    render(<AuthorBadge author={{ name: 'Ana Souza', handle: 'ana.souza' }} />)

    expect(screen.getByText('@ana.souza')).toBeInTheDocument()
  })
})
