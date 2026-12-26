import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SearchBar } from './SearchBar'

describe('SearchBar', () => {
  it('searches on Enter, not while typing', async () => {
    const onSearch = vi.fn()
    render(<SearchBar initialValue="re" onSearch={onSearch} />)
    const field = screen.getByRole('searchbox', { name: 'Buscar posts' })

    await userEvent.type(field, 'act ')
    expect(onSearch).not.toHaveBeenCalled()
    await userEvent.type(field, '{Enter}')

    expect(onSearch).toHaveBeenCalledWith('react')
  })
})
