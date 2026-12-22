import axios, { isAxiosError, type InternalAxiosRequestConfig } from 'axios'
import { clearToken, getToken } from './session'

// `/api` é repassado para o back end pelo proxy do Vite (vite.config.ts).
export const client = axios.create({
  baseURL: '/api',
  timeout: 10_000,
  // `tags=a&tags=b`, sem colchetes, como a API espera.
  paramsSerializer: { indexes: null },
})

client.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Uma leitura recusada por token vencido é repetida como visitante.
client.interceptors.response.use(undefined, (error: unknown) => {
  const config = isAxiosError(error)
    ? (error.config as (InternalAxiosRequestConfig & { retried?: boolean }) | undefined)
    : undefined
  const sent = config?.headers.Authorization
  if (!isAxiosError(error) || error.response?.status !== 401 || !config || !sent) throw error
  if (config.method !== 'get' || config.retried) throw error

  // Um login feito enquanto a requisição voava não é apagado.
  if (sent === `Bearer ${getToken()}`) clearToken()
  delete config.headers.Authorization
  config.retried = true
  return client.request(config)
})
