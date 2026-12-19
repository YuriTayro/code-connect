import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ArrowRightIcon } from './ArrowRightIcon'
import { ClipboardIcon } from './ClipboardIcon'
import { LoginIcon } from './LoginIcon'

describe('icons', () => {
  it.each([ArrowRightIcon, ClipboardIcon, LoginIcon])('%o is hidden from assistive technology', (Icon) => {
    const { container } = render(<Icon />)

    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
  })
})
