import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SocialLogin } from './SocialLogin'

const providers = [
  { id: 'github', name: 'Github', iconSrc: '/Github.png', iconWidth: 33, iconHeight: 32 },
  { id: 'google', name: 'Gmail', iconSrc: '/Google.png', iconWidth: 28, iconHeight: 28 },
]

describe('SocialLogin', () => {
  it('lists the providers and reports the chosen one', async () => {
    const onSelect = vi.fn()
    render(<SocialLogin providers={providers} onSelect={onSelect} />)

    expect(screen.getByText('ou entre com outras contas')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Github' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Gmail' }))

    expect(onSelect).toHaveBeenCalledWith('google')
  })
})
