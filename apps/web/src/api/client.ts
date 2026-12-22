import axios from 'axios'
import { getToken } from './session'

// `/api` é repassado para o back end pelo proxy do Vite (vite.config.ts).
export const client = axios.create({ baseURL: '/api', timeout: 10_000 })

client.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})
