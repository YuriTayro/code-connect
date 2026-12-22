import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Tag } from './Tag'

describe('Tag', () => {
  it('is plain text without handlers', () => {
    render(<Tag>React</Tag>)

    expect(screen.getByText('React')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('can be clicked', async () => {
    const onClick = vi.fn()
    render(<Tag onClick={onClick}>React</Tag>)

    await userEvent.click(screen.getByRole('button', { name: 'React' }))

    expect(onClick).toHaveBeenCalledOnce()
  })

  it('can be removed', async () => {
    const onRemove = vi.fn()
    render(<Tag onRemove={onRemove}>React</Tag>)

    await userEvent.click(screen.getByRole('button', { name: 'Remover React' }))

    expect(onRemove).toHaveBeenCalledOnce()
  })
})
