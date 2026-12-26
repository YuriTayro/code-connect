import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BackgroundSymbols } from './BackgroundSymbols'

describe('BackgroundSymbols', () => {
  it('renders two decorative symbols', () => {
    const { container } = render(<BackgroundSymbols />)
    const images = container.querySelectorAll('img')

    expect(images).toHaveLength(2)
    images.forEach((image) => expect(image).toHaveAttribute('alt', ''))
  })
})
