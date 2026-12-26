import { client } from './client'

export type User = {
  id: string
  name: string
  email: string
  createdAt: string
}

type Credentials = { email: string; password: string }

// Os corpos são montados campo a campo: a API rejeita campos desconhecidos.
export async function signUp({ name, email, password }: Credentials & { name: string }) {
  await client.post('/users', { name, email, password })
}

export async function logIn({ email, password }: Credentials) {
  const { data } = await client.post<{ accessToken: string }>('/auth/tokens', { email, password })
  return data.accessToken
}

export async function getCurrentUser() {
  const { data } = await client.get<User>('/users/me')
  return data
}
