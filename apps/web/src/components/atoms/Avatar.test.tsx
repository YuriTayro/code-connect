import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Avatar } from './Avatar'

describe('Avatar', () => {
  it('shows the initial, hidden from assistive technology', () => {
    const { container } = render(<Avatar name="  márcia" />)

    expect(container).toHaveTextContent('m')
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
  })
})
