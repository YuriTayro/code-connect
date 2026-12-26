import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Logo } from './Logo'

describe('Logo', () => {
  it('is named after the product', () => {
    render(<Logo />)

    expect(screen.getByRole('img', { name: 'Code Connect' })).toHaveAttribute('src', '/logo.svg')
  })
})
