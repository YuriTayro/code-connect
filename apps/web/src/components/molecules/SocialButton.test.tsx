import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SocialButton } from './SocialButton'

describe('SocialButton', () => {
  it('shows the provider name and handles clicks', async () => {
    const onClick = vi.fn()
    const { container } = render(
      <SocialButton
        name="Github"
        iconSrc="/Github.png"
        iconWidth={33}
        iconHeight={32}
        onClick={onClick}
      />,
    )

    const icon = container.querySelector('img')
    expect(icon).toHaveAttribute('width', '33')
    expect(icon).toHaveAttribute('height', '32')
    await userEvent.click(screen.getByRole('button', { name: 'Github' }))

    expect(onClick).toHaveBeenCalledOnce()
  })
})
