import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Tabs } from './Tabs'

describe('Tabs', () => {
  it('marks the active tab and switches', async () => {
    const onChange = vi.fn()
    render(
      <Tabs
        label="Ordem"
        options={[
          { value: 'recent', label: 'Recentes' },
          { value: 'popular', label: 'Populares' },
        ]}
        value="recent"
        onChange={onChange}
      />,
    )

    expect(screen.getByRole('button', { name: 'Recentes' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Populares' }))

    expect(onChange).toHaveBeenCalledWith('popular')
  })
})
