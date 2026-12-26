import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { clearToken, saveToken } from './session'
import { useIsLoggedIn } from './useIsLoggedIn'

describe('useIsLoggedIn', () => {
  afterEach(clearToken)

  it('follows the session', () => {
    const { result } = renderHook(useIsLoggedIn)
    expect(result.current).toBe(false)

    act(() => saveToken('jwt', false))

    expect(result.current).toBe(true)
  })
})
