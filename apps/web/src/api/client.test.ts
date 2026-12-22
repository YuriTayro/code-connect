import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { client } from './client'
import { clearToken, getToken, saveToken, subscribeSession } from './session'

const realAdapter = client.defaults.adapter

/** Recusa com 401 tudo o que chegar com token; aceita o resto. */
function rejectTokens(alsoAnonymous = false) {
  const sent: (string | undefined)[] = []
  const adapter: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
    const authorization = config.headers.Authorization as string | undefined
    sent.push(authorization)
    const response = { data: 'ok', status: 200, statusText: 'OK', headers: {}, config }
    if (authorization || alsoAnonymous) {
      throw new AxiosError('401', undefined, config, undefined, { ...response, status: 401 })
    }
    return response
  }
  client.defaults.adapter = adapter
  return sent
}

describe('client', () => {
  afterEach(() => {
    client.defaults.adapter = realAdapter
    clearToken()
  })

  it('drops an expired token and repeats a read as a visitor', async () => {
    const sent = rejectTokens()
    saveToken('old', false)

    const { data } = await client.get('/posts')

    expect(data).toBe('ok')
    expect(sent).toEqual(['Bearer old', undefined])
    expect(getToken()).toBeNull()
  })

  it('repeats a read only once', async () => {
    const sent = rejectTokens(true)
    saveToken('old', false)

    await expect(client.get('/users/me')).rejects.toMatchObject({ response: { status: 401 } })
    expect(sent).toHaveLength(2)
  })

  it('never repeats a write', async () => {
    const sent = rejectTokens()
    saveToken('old', false)

    await expect(client.put('/posts/1/likes/me')).rejects.toMatchObject({ response: { status: 401 } })
    expect(sent).toHaveLength(1)
  })

  it('tells subscribers when the session changes', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeSession(listener)

    saveToken('jwt', true)
    clearToken()
    unsubscribe()
    saveToken('jwt', true)

    expect(listener).toHaveBeenCalledTimes(3)
  })
})
