import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Text } from './Text'

describe('Text', () => {
  it('renders its content', () => {
    render(<Text>Boas-vindas!</Text>)

    expect(screen.getByText('Boas-vindas!')).toBeInTheDocument()
  })
})
