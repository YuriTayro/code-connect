import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios'
import { afterEach, describe, expect, it } from 'vitest'
import { getCurrentUser, logIn, signUp } from './auth'
import { client } from './client'
import { clearToken, saveToken } from './session'

const realAdapter = client.defaults.adapter

/** Responde no lugar da rede e guarda o que o axios enviaria. */
function fakeServer(data: unknown) {
  const requests: InternalAxiosRequestConfig[] = []
  const adapter: AxiosAdapter = async (config) => {
    requests.push(config)
    return { data, status: 200, statusText: 'OK', headers: {}, config }
  }
  client.defaults.adapter = adapter
  return requests
}

describe('auth api', () => {
  afterEach(() => {
    client.defaults.adapter = realAdapter
    clearToken()
  })

  it('signs up with only the fields the API accepts', async () => {
    const requests = fakeServer({})
    const form = { name: 'Ana', email: 'ana@x.com', password: 'segredo123', remember: true }

    await signUp(form)

    expect(requests[0]).toMatchObject({ method: 'post', baseURL: '/api', url: '/users' })
    expect(JSON.parse(requests[0].data)).toEqual({
      name: 'Ana',
      email: 'ana@x.com',
      password: 'segredo123',
    })
  })

  it('logs in and returns the access token', async () => {
    const requests = fakeServer({ accessToken: 'jwt' })

    const token = await logIn({ email: 'ana@x.com', password: 'segredo123' })

    expect(token).toBe('jwt')
    expect(requests[0]).toMatchObject({ method: 'post', url: '/auth/tokens' })
  })

  it('sends the saved token when asking for the current user', async () => {
    const requests = fakeServer({ name: 'Ana' })
    saveToken('jwt', false)

    const user = await getCurrentUser()

    expect(user.name).toBe('Ana')
    expect(requests[0]).toMatchObject({ method: 'get', url: '/users/me' })
    expect(requests[0].headers.Authorization).toBe('Bearer jwt')
  })
})
