import { afterEach, describe, expect, it } from 'vitest'
import { clearToken, getToken, saveToken } from './session'

describe('session', () => {
  afterEach(clearToken)

  it('keeps a remembered token in localStorage', () => {
    saveToken('abc', true)

    expect(getToken()).toBe('abc')
    expect(Object.values(localStorage)).toContain('abc')
  })

  it('keeps a token that is not remembered only for the browser session', () => {
    saveToken('old', true)
    saveToken('abc', false)

    expect(getToken()).toBe('abc')
    expect(Object.values(sessionStorage)).toContain('abc')
    expect(localStorage.length).toBe(0)
  })

  it('forgets the token', () => {
    saveToken('abc', true)

    clearToken()

    expect(getToken()).toBeNull()
  })
})
